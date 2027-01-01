import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, X, ArrowUpRight, Command, SunMoon, QrCode } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { useLanguage } from '../../context/LanguageContext';
import { downloadResumeFile, resolveResumeForLanguage } from '../../services/resume/downloadResume';
import { CORE_NAV_ID_SET, toHomepageSectionId } from '../../config/navigation';
import {
  scrollToSection,
  setCachedNavHeight,
  useActiveSection,
} from '../../services/navigation/sectionNavigation';
import './Navbar.css';

interface NavbarProps {
  onOpenCmd: () => void;
  onOpenTheme: () => void;
  onOpenHrCard: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenCmd, onOpenTheme, onOpenHrCard }) => {
  const { profile } = usePortfolio();
  const { language, toggleLanguage, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const savedScrollYRef = useRef<number>(0);

  const visibleNavItems = useMemo(() => {
    const hidden = new Set(profile.hiddenSections || []);
    return profile.navItems.filter((item) => {
      if (!item.visible || !CORE_NAV_ID_SET.has(item.id)) return false;
      const homepageId = toHomepageSectionId(item.id);
      return !hidden.has(homepageId);
    });
  }, [profile.navItems, profile.hiddenSections]);

  const visibleSectionIds = useMemo(
    () => visibleNavItems.map((item) => item.href.replace(/^#/, '')),
    [visibleNavItems]
  );

  const isHomePage = location.pathname === '/';
  const { activeSection, lockActiveSection } = useActiveSection(visibleSectionIds, isHomePage);

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resumeToast, setResumeToast] = useState<string | null>(null);

  // Sync live header height (including optional announcement banner) without forcing layout in scroll handlers
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        setCachedNavHeight(h);
        document.documentElement.style.setProperty('--effective-nav-height', `${h}px`);
      }
    };

    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, [profile.announcementBanner]);

  // Lightweight scrolled state check
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const next = window.scrollY > 20;
        setScrolled((prev) => (prev === next ? prev : next));
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    setScrolled(window.scrollY > 20);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Lock background scroll cleanly (preserving exact scrollY) & handle Escape
  useEffect(() => {
    if (!mobileOpen) return;

    savedScrollYRef.current = window.scrollY;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPosition = body.style.position;
    const prevTop = body.style.top;
    const prevWidth = body.style.width;

    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${savedScrollYRef.current}px`;
    body.style.width = '100%';

    const focusTimer = window.setTimeout(() => {
      mobileCloseRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        mobileToggleRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      body.style.overflow = prevOverflow;
      body.style.position = prevPosition;
      body.style.top = prevTop;
      body.style.width = prevWidth;
      window.scrollTo({ top: savedScrollYRef.current, behavior: 'instant' as ScrollBehavior });
    };
  }, [mobileOpen]);

  const navigateToSection = (rawHref: string, fromMobile = false) => {
    if (fromMobile) {
      setMobileOpen(false);
    }

    if (rawHref.startsWith('/')) {
      navigate(rawHref);
      return;
    }

    const id = rawHref.replace(/^#/, '');
    if (!isHomePage) {
      navigate(`/#${id}`);
      return;
    }

    // Wait a frame if closing mobile menu so body scroll-lock restores before scrolling
    const performScroll = () => {
      lockActiveSection(id);
      scrollToSection(id, { updateHistory: true });
    };

    if (fromMobile) {
      requestAnimationFrame(() => requestAnimationFrame(performScroll));
    } else {
      performScroll();
    }
  };

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    fromMobile = false
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateToSection(href, fromMobile);
  };

  const handleResume = async () => {
    const resolved = resolveResumeForLanguage(profile, language);
    const res = await downloadResumeFile(resolved.url, resolved.fileName, `navbar_${resolved.lang}`);
    setResumeToast(res.message);
    setTimeout(() => setResumeToast(null), 3500);
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`navbar-wrapper ${scrolled ? 'is-scrolled' : ''}`}
      >
        {profile.announcementBanner && (
          <div className="announcement-bar">{profile.announcementBanner}</div>
        )}
        <nav className="navbar container" aria-label="Main navigation">
          {/* LEFT: Monogram + Brand Name */}
          <a
            href="/#home"
            className="navbar__brand"
            onClick={(e) => handleAnchorClick(e, '#home')}
            aria-label={`${profile.brandName || 'Gokul Kiran'} — Return to top`}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="navbar__monogram"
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
            <span className="navbar__brand-text">{profile.brandName || 'Gokul Kiran'}</span>
          </a>

          {/* CENTER: Core Section Links (Desktop) */}
          <ul className="navbar__links">
            {visibleNavItems.map((item) => {
              const targetId = item.href.replace(/^#/, '');
              const isActive = isHomePage && activeSection === targetId;
              const translatedLabel =
                t.nav[targetId as keyof typeof t.nav] ?? item.label;
              return (
                <li key={item.id} className="navbar__item">
                  <a
                    href={`/#${targetId}`}
                    className={`navbar__link ${isActive ? 'is-active' : ''}`}
                    onClick={(e) => handleAnchorClick(e, item.href)}
                    aria-current={isActive ? 'location' : undefined}
                  >
                    {translatedLabel}
                    {isActive && (
                      <motion.span
                        layoutId="navUnderline"
                        className="navbar__underline"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 36 }
                        }
                      />
                    )}
                  </a>
                </li>
              );
            })}
          </ul>

          {/* RIGHT: Lang, HR Card, CMD, Theme, Resume & Mobile Menu Trigger */}
          <div className="navbar__actions">
            <button
              type="button"
              className="navbar__icon-control"
              onClick={toggleLanguage}
              title="Switch Language (EN / DE)"
              aria-label={`Switch language (current: ${language.toUpperCase()})`}
            >
              <span>{language.toUpperCase()}</span>
            </button>

            <button
              type="button"
              className="navbar__icon-control navbar__hrcard-btn"
              onClick={onOpenHrCard}
              title={t.nav.hrCard}
              aria-label={t.nav.hrCard}
            >
              <QrCode size={14} aria-hidden="true" />
              <span className="navbar__hrcard-label">{t.nav.hrCard}</span>
            </button>

            <button
              type="button"
              className="navbar__icon-control navbar__cmd-btn"
              onClick={onOpenCmd}
              title="Command Palette (Ctrl+K / Cmd+K)"
              aria-label="Open Command Palette"
            >
              <Command size={14} aria-hidden="true" />
              <span>K</span>
            </button>

            <button
              type="button"
              className="navbar__icon-control"
              onClick={onOpenTheme}
              title="Change Theme"
              aria-label="Change Theme"
            >
              <SunMoon size={16} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="navbar__resume-btn"
              onClick={handleResume}
              aria-label={t.nav.resume}
            >
              <span>{t.nav.resume}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>

            <button
              ref={mobileToggleRef}
              type="button"
              className="navbar__mobile-toggle"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-overlay"
            >
              {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </nav>
      </header>

      {/* Full-Screen Fixed Mobile Navigation Overlay (outside header so backdrop-filter never clips it) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-overlay"
            className="mobile-nav-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mobile-nav-overlay__header container">
              <a
                href="/#home"
                className="navbar__brand"
                onClick={(e) => handleAnchorClick(e, '#home', true)}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="navbar__monogram"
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
                <span className="navbar__brand-text">{profile.brandName || 'Gokul Kiran'}</span>
              </a>

              <button
                ref={mobileCloseRef}
                type="button"
                className="mobile-nav-overlay__close"
                onClick={() => {
                  setMobileOpen(false);
                  mobileToggleRef.current?.focus();
                }}
                aria-label="Close navigation menu"
              >
                <X size={22} aria-hidden="true" />
              </button>
            </div>

            <nav className="mobile-nav-overlay__body container" aria-label="Mobile section links">
              <ul className="mobile-nav-overlay__list">
                {visibleNavItems.map((item, idx) => {
                  const targetId = item.href.replace(/^#/, '');
                  const isActive = isHomePage && activeSection === targetId;
                  return (
                    <li key={item.id}>
                      <a
                        href={`/#${targetId}`}
                        className={`mobile-nav-overlay__link ${isActive ? 'is-active' : ''}`}
                        onClick={(e) => handleAnchorClick(e, item.href, true)}
                        aria-current={isActive ? 'location' : undefined}
                      >
                        <span className="mobile-nav-overlay__num">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="mobile-nav-overlay__label">{item.label}</span>
                        {isActive && <span className="mobile-nav-overlay__dot" aria-hidden="true" />}
                      </a>
                    </li>
                  );
                })}
              </ul>

              <div className="mobile-nav-overlay__actions">
                <button
                  type="button"
                  className="btn btn-primary mobile-nav-overlay__resume"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleResume();
                  }}
                >
                  <span>{t.hero.downloadResume}</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </button>
                <div className="mobile-nav-overlay__utils">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenHrCard();
                    }}
                  >
                    <QrCode size={14} aria-hidden="true" />
                    <span>{t.nav.hrCard}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={toggleLanguage}
                  >
                    <span>Lang: {language.toUpperCase()}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenCmd();
                    }}
                  >
                    <Command size={14} aria-hidden="true" />
                    <span>CMD</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenTheme();
                    }}
                  >
                    <SunMoon size={15} aria-hidden="true" />
                    <span>Theme</span>
                  </button>
                </div>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {resumeToast && (
        <div className="navbar__toast" role="status">
          {resumeToast}
        </div>
      )}
    </>
  );
};
