import React, { useEffect } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { ProjectItem } from '../../types/portfolio';

interface SeoManagerProps {
  title?: string;
  description?: string;
  project?: ProjectItem;
}

export const SeoManager: React.FC<SeoManagerProps> = ({ title, description, project }) => {
  const { profile } = usePortfolio();

  useEffect(() => {
    const finalTitle = title || profile.seo.title;
    const finalDesc = description || profile.seo.description;
    document.title = finalTitle;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', finalDesc);
    setMeta('meta[name="keywords"]', 'name', 'keywords', profile.seo.keywords || '');
    setMeta('meta[property="og:title"]', 'property', 'og:title', title || profile.seo.ogTitle || finalTitle);
    setMeta(
      'meta[property="og:description"]',
      'property',
      'og:description',
      description || profile.seo.ogDescription || finalDesc
    );

    const baseUrl = (profile.seo.canonicalUrl || 'https://gokulkiran.site/').replace(/\/+$/, '');
    const pageUrl = `${baseUrl}${window.location.pathname === '/' ? '/' : window.location.pathname}`;
    let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = pageUrl;
    setMeta('meta[property="og:url"]', 'property', 'og:url', pageUrl);

    if (profile.seo.ogImage) {
      const absImg = profile.seo.ogImage.startsWith('http')
        ? profile.seo.ogImage
        : `${baseUrl}${profile.seo.ogImage.startsWith('/') ? '' : '/'}${profile.seo.ogImage}`;
      setMeta('meta[property="og:image"]', 'property', 'og:image', absImg);
      setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absImg);
    }

    const ldId = 'gk-jsonld';
    let script = document.getElementById(ldId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = ldId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    const sameAs = [profile.linkedinUrl, profile.githubUrl || 'https://github.com/GKRBROS'].filter(Boolean);
    const personImg = profile.seo.ogImage
      ? profile.seo.ogImage.startsWith('http')
        ? profile.seo.ogImage
        : `${baseUrl}${profile.seo.ogImage.startsWith('/') ? '' : '/'}${profile.seo.ogImage}`
      : `${baseUrl}/images/gokul-profile-cutout.png`;

    const personEntity: Record<string, unknown> = {
      '@type': 'Person',
      '@id': `${baseUrl}/#person`,
      name: profile.fullName,
      url: `${baseUrl}/`,
      image: personImg,
      jobTitle: 'AI/ML Developer & Data Science Master Student',
      description: profile.subheadline,
      email: `mailto:${profile.email}`,
      sameAs,
    };

    const graph: Record<string, unknown>[] = [
      personEntity,
      {
        '@type': 'WebSite',
        name: 'Gokul Portfolio',
        alternateName: 'Gokul Kiran Portfolio',
        url: `${baseUrl}/`,
      },
      {
        '@type': 'ProfilePage',
        name: finalTitle,
        url: pageUrl,
        mainEntity: personEntity,
        about: { '@id': `${baseUrl}/#person` },
      },
    ];

    if (project) {
      graph.push({
        '@type': 'CreativeWork',
        name: project.title,
        description: project.shortDescription,
        datePublished: project.date,
        keywords: project.technologies.join(', '),
        author: { '@type': 'Person', name: profile.fullName },
      });
    }

    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    });
  }, [title, description, project, profile]);

  return null;
};
