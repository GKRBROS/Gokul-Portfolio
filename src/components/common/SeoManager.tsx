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
    if (profile.seo.ogImage) {
      setMeta('meta[property="og:image"]', 'property', 'og:image', profile.seo.ogImage);
      setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', profile.seo.ogImage);
    }

    const ldId = 'gk-jsonld';
    let script = document.getElementById(ldId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = ldId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    const sameAs = [profile.linkedinUrl, profile.githubUrl].filter(Boolean);

    const graph: Record<string, unknown>[] = [
      {
        '@type': 'Person',
        name: profile.fullName,
        jobTitle: 'AI/ML Developer & Data Science Master Student',
        description: profile.subheadline,
        email: `mailto:${profile.email}`,
        sameAs,
      },
      {
        '@type': 'WebSite',
        name: finalTitle,
        url: profile.seo.canonicalUrl,
      },
      {
        '@type': 'ProfilePage',
        name: finalTitle,
        about: { '@type': 'Person', name: profile.fullName },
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
