import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, X, ArrowUpRight, Command, SunMoon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { downloadResumeFile } from '../../services/resume/downloadResume';
import { CORE_NAV_ID_SET, toHomepageSectionId } from '../../config/navigation';
import { scrollToSection, useActiveSection } from '../../services/navigation/sectionNavigation';
import './Navbar.css';

interface NavbarProps {
  onOpenCmd: () => void;
  onOpenTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenCmd, onOpenTheme }) => {
  const { profile } = usePortfolio();
  const location = useLocation();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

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

  // Sync live header height (including optional announcement banner) to CSS variable
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--effective-nav-height', `${h}px`);
      }
    };

    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, [profile.announcementBanner]);

  // Track scrolled state for subtle glass surface transition
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Lock background scroll & handle Escape when mobile menu is open
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        mobileToggleRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const navigateToSection = (rawHref: string) => {
    setMobileOpen(false);
    if (rawHref.startsWith('/')) {
      navigate(rawHref);
      return;
    }

    const id = rawHref.replace(/^#/, '');
    if (!isHomePage) {
      navigate(`/#${id}`);
      return;
    }

    lockActiveSection(id);
    scrollToSection(id, { updateHistory: true });
  };

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateToSection(href);
  };

  const handleResume = async () => {
    const res = await downloadResumeFile(profile.resumeUrl, profile.resumeFileName, 'navbar');
    setResumeToast(res.message);
    setTimeout(() => setResumeToast(null), 3500);
  };

  return (
    <header
      ref={headerRef}
      className={`navbar-wrapper ${scrolled ? 'is-scrolled' : ''} ${mobileOpen ? 'is-menu-open' : ''}`}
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

        {/* CENTER: Core Section Links */}
        <ul className="navbar__links">
          {visibleNavItems.map((item) => {
            const targetId = item.href.replace(/^#/, '');
            const isActive = isHomePage && activeSection === targetId;
            return (
              <li key={item.id} className="navbar__item">
                <a
                  href={`/#${targetId}`}
                  className={`navbar__link ${isActive ? 'is-active' : ''}`}
                  onClick={(e) => handleAnchorClick(e, item.href)}
                  aria-current={isActive ? 'location' : undefined}
                >
                  {item.label}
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

        {/* RIGHT: Minimal CMD, Minimal Theme, Primary Resume Action */}
        <div className="navbar__actions">
          <button
            type="button"
            className="navbar__icon-control"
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
            <SunMoon size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="navbar__resume-btn"
            onClick={handleResume}
            aria-label="Download Resume"
          >
            <span>Resume</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>

          <button
            ref={mobileToggleRef}
            type="button"
            className="navbar__mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
          >
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="navbar__mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              id="mobile-nav-menu"
              className="navbar__mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <nav className="navbar__mobile-inner" aria-label="Mobile section links">
                {visibleNavItems.map((item) => {
                  const targetId = item.href.replace(/^#/, '');
                  const isActive = isHomePage && activeSection === targetId;
                  return (
                    <a
                      key={item.id}
                      href={`/#${targetId}`}
                      className={`navbar__mobile-link ${isActive ? 'is-active' : ''}`}
                      onClick={(e) => handleAnchorClick(e, item.href)}
                      aria-current={isActive ? 'location' : undefined}
                    >
                      <span>{item.label}</span>
                      {isActive && <span className="navbar__mobile-dot" aria-hidden="true" />}
                    </a>
                  );
                })}
                <div className="navbar__mobile-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenCmd();
                    }}
                  >
                    Command Palette
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenTheme();
                    }}
                  >
                    Theme
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setMobileOpen(false);
                      void handleResume();
                    }}
                  >
                    {profile.resumeButtonText || 'Download Resume'}
                  </button>
                </div>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {resumeToast && (
        <div className="navbar__toast" role="status">
          {resumeToast}
        </div>
      )}
    </header>
  );
};
