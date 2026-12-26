import React, { useMemo } from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { CORE_NAV_ID_SET, toHomepageSectionId } from '../../config/navigation';
import { scrollToSection } from '../../services/navigation/sectionNavigation';
import { Reveal, StaggerContainer, StaggerItem } from '../common/MotionPrimitives';
import './Footer.css';

interface FooterProps {
  onOpenCmd: () => void;
  onOpenConsent: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenCmd, onOpenConsent }) => {
  const { profile } = usePortfolio();
  const location = useLocation();
  const navigate = useNavigate();

  const cfg = profile.footerConfig ?? {
    headline: "Have an interesting idea? Let's build something intelligent.",
    description:
      "I'm always interested in meaningful conversations, challenging projects and opportunities to build useful technology.",
    ctaLabel: "LET'S TALK",
    ctaUrl: '#contact',
    availabilityText: 'Available for interesting collaborations',
    showAvailability: true,
    showNavigation: true,
    showCopyright: true,
    surfaceStyle: 'default' as const,
    creditText: '',
  };

  const exploreItems = useMemo(() => {
    const hidden = new Set(profile.hiddenSections || []);
    return profile.navItems.filter((item) => {
      if (!item.visible || !CORE_NAV_ID_SET.has(item.id)) return false;
      return !hidden.has(toHomepageSectionId(item.id));
    });
  }, [profile.navItems, profile.hiddenSections]);

  const currentYear = new Date().getFullYear();

  const handleInternalLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (!href.startsWith('#')) return;
    e.preventDefault();
    const id = href.slice(1);
    if (location.pathname !== '/') {
      navigate(`/#${id}`);
      return;
    }
    scrollToSection(id, { updateHistory: true });
  };

  const handleBackToTop = () => {
    if (location.pathname !== '/') {
      navigate('/#home');
      return;
    }
    scrollToSection('home', { updateHistory: true });
  };

  const ctaHref = cfg.ctaUrl || `mailto:${profile.email}`;
  const isCtaInternal = ctaHref.startsWith('#');
  const isCtaExternal = ctaHref.startsWith('http');

  const headlineParts = cfg.headline.split('something intelligent.');
  const hasHighlightSplit = headlineParts.length === 2;

  return (
    <footer className={`editorial-footer editorial-footer--${cfg.surfaceStyle || 'default'}`}>
      <div className="container">
        {/* 1. Closing Statement */}
        <Reveal className="footer-closing" y={16}>
          {cfg.showAvailability && cfg.availabilityText && (
            <div className="footer-availability">
              <span className="footer-availability__dot" aria-hidden="true" />
              <span>{cfg.availabilityText}</span>
            </div>
          )}

          <h2 className="footer-closing__headline">
            {hasHighlightSplit ? (
              <>
                {headlineParts[0]}
                <span className="editorial-serif footer-closing__serif">something intelligent.</span>
                {headlineParts[1]}
              </>
            ) : (
              cfg.headline
            )}
          </h2>

          <div className="footer-closing__subrow">
            <p className="footer-closing__desc">{cfg.description}</p>

            <a
              href={isCtaInternal ? `/#${ctaHref.slice(1)}` : ctaHref}
              className="footer-cta-btn"
              onClick={isCtaInternal ? (e) => handleInternalLink(e, ctaHref) : undefined}
              target={isCtaExternal ? '_blank' : undefined}
              rel={isCtaExternal ? 'noopener noreferrer' : undefined}
            >
              <span>{cfg.ctaLabel || "LET'S TALK"}</span>
              <ArrowUpRight size={17} className="footer-cta-btn__arrow" aria-hidden="true" />
            </a>
          </div>
        </Reveal>

        {/* 2. Branding + Explore & Connect */}
        <div className="footer-main-grid">
          <Reveal className="footer-brand-col" delay={0.05}>
            <div className="footer-brand-mark">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M11 5.5C7.4 5.5 4.5 8.4 4.5 12C4.5 15.6 7.4 18.5 11 18.5H12.5V12.5H9.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="square"
                />
                <path
                  d="M15.5 5.5V18.5M15.5 12L20 6M16.8 10.6L20.5 18.5"
                  stroke="var(--accent-primary)"
                  strokeWidth="1.6"
                  strokeLinecap="square"
                />
              </svg>
              <span className="footer-brand-mark__code">{profile.logoText || 'GK'}</span>
            </div>

            <p className="footer-brand-name">{profile.fullName}</p>
            <p className="footer-brand-roles">
              AI/ML Developer · AI Product Developer · Data Science Student
            </p>
            <p className="footer-brand-location">{profile.location}</p>
          </Reveal>

          {cfg.showNavigation && (
            <StaggerContainer className="footer-nav-columns" stagger={0.04}>
              <StaggerItem className="footer-nav-col">
                <h3 className="footer-nav-col__title">Explore</h3>
                <ul className="footer-nav-list">
                  {exploreItems.map((item) => {
                    const id = item.href.replace(/^#/, '');
                    return (
                      <li key={item.id}>
                        <a
                          href={`/#${id}`}
                          className="footer-nav-link"
                          onClick={(e) => handleInternalLink(e, item.href)}
                        >
                          <span>{item.label}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </StaggerItem>

              <StaggerItem className="footer-nav-col">
                <h3 className="footer-nav-col__title">Connect</h3>
                <ul className="footer-nav-list">
                  {profile.githubUrl && (
                    <li>
                      <a
                        href={profile.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-nav-link footer-nav-link--ext"
                      >
                        <span>GitHub</span>
                        <ArrowUpRight size={14} className="footer-link-arrow" aria-hidden="true" />
                      </a>
                    </li>
                  )}
                  {profile.linkedinUrl && (
                    <li>
                      <a
                        href={profile.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-nav-link footer-nav-link--ext"
                      >
                        <span>LinkedIn</span>
                        <ArrowUpRight size={14} className="footer-link-arrow" aria-hidden="true" />
                      </a>
                    </li>
                  )}
                  {profile.email && (
                    <li>
                      <a
                        href={`mailto:${profile.email}`}
                        className="footer-nav-link footer-nav-link--ext"
                      >
                        <span>Email</span>
                        <ArrowUpRight size={14} className="footer-link-arrow" aria-hidden="true" />
                      </a>
                    </li>
                  )}
                  {profile.socialLinks.map((s) => (
                    <li key={s.id}>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-nav-link footer-nav-link--ext"
                      >
                        <span>{s.label}</span>
                        <ArrowUpRight size={14} className="footer-link-arrow" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </StaggerItem>
            </StaggerContainer>
          )}
        </div>

        {/* 3. Bottom Copyright Bar */}
        <div className="footer-bottom-bar">
          <div className="footer-bottom-bar__left">
            {cfg.showCopyright && (
              <p className="footer-copyright">
                © {currentYear} Gokul Kiran Radhakrishnan. All rights reserved.
              </p>
            )}
            {cfg.creditText && <span className="footer-credit">{cfg.creditText}</span>}
          </div>

          <div className="footer-bottom-bar__actions">
            <button type="button" className="footer-util-btn" onClick={onOpenConsent}>
              Privacy Policy
            </button>
            <button type="button" className="footer-util-btn" onClick={onOpenCmd}>
              CMD Palette
            </button>
            <button
              type="button"
              className="footer-back-top"
              onClick={handleBackToTop}
              aria-label="Back to top"
            >
              <span>Back to top</span>
              <ArrowUp size={14} className="footer-back-top__icon" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
