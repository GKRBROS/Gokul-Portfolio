import React, { useEffect, useState } from 'react';
import { Menu, X, ArrowUpRight, Command, SunMoon } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { downloadResumeFile } from '../../services/resume/downloadResume';
import './Navbar.css';

interface NavbarProps {
  onOpenCmd: () => void;
  onOpenTheme: () => void;
}

const CORE_NAV_IDS = new Set([
  'home',
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'contact',
]);

export const Navbar: React.FC<NavbarProps> = ({ onOpenCmd, onOpenTheme }) => {
  const { profile } = usePortfolio();
  const visibleNavItems = profile.navItems.filter(
    (item) => item.visible && CORE_NAV_IDS.has(item.id)
  );

  const [activeSection, setActiveSection] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resumeToast, setResumeToast] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      if (location.pathname !== '/') return;
      const scrollY = window.scrollY + 140;
      for (let i = visibleNavItems.length - 1; i >= 0; i--) {
        const id = visibleNavItems[i].href.replace(/^#/, '');
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) {
          setActiveSection(id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname, visibleNavItems]);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    if (href.startsWith('/')) {
      navigate(href);
      return;
    }
    const id = href.replace(/^#/, '');
    if (location.pathname !== '/') {
      navigate(`/#${id}`);
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResume = async () => {
    const res = await downloadResumeFile(profile.resumeUrl, profile.resumeFileName, 'navbar');
    setResumeToast(res.message);
    setTimeout(() => setResumeToast(null), 3500);
  };

  return (
    <header className={`navbar-wrapper ${scrolled ? 'is-scrolled' : ''}`}>
      {profile.announcementBanner && (
        <div className="announcement-bar">{profile.announcementBanner}</div>
      )}
      <nav className="navbar container" aria-label="Main navigation">
        {/* LEFT: Monogram + Brand Name */}
        <button
          className="navbar__brand"
          onClick={() => handleNavClick('#home')}
          aria-label="Go to top"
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
        </button>

        {/* CENTER: Core Section Links */}
        <ul className="navbar__links">
          {visibleNavItems.map((item) => {
            const targetId = item.href.replace(/^#/, '');
            const isActive = location.pathname === '/' && activeSection === targetId;
            return (
              <li key={item.id} className="navbar__item">
                <button
                  className={`navbar__link ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleNavClick(item.href)}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="navUnderline"
                      className="navbar__underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {/* RIGHT: Minimal CMD, Minimal Theme, Primary Resume Action */}
        <div className="navbar__actions">
          <button
            className="navbar__icon-control"
            onClick={onOpenCmd}
            title="Command Palette (Ctrl+K / Cmd+K)"
            aria-label="Open Command Palette"
          >
            <Command size={14} />
            <span>K</span>
          </button>

          <button
            className="navbar__icon-control"
            onClick={onOpenTheme}
            title="Change Theme"
            aria-label="Change Theme"
          >
            <SunMoon size={15} />
          </button>

          <button
            className="navbar__resume-btn"
            onClick={handleResume}
            aria-label="Download Resume"
          >
            <span>Resume</span>
            <ArrowUpRight size={14} />
          </button>

          <button
            className="navbar__mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="navbar__mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="navbar__mobile-inner">
              {visibleNavItems.map((item) => {
                const targetId = item.href.replace(/^#/, '');
                return (
                  <button
                    key={item.id}
                    className={`navbar__mobile-link ${activeSection === targetId ? 'is-active' : ''}`}
                    onClick={() => handleNavClick(item.href)}
                  >
                    {item.label}
                  </button>
                );
              })}
              <div className="navbar__mobile-actions">
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenCmd();
                  }}
                >
                  Command Palette
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenTheme();
                  }}
                >
                  Theme
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleResume();
                  }}
                >
                  {profile.resumeButtonText || 'Download Resume'}
                </button>
              </div>
            </div>
          </motion.div>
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
