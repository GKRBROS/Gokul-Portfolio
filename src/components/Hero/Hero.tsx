import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Download } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePortfolio } from '../../context/PortfolioContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { downloadResumeFile, resolveResumeForLanguage } from '../../services/resume/downloadResume';
import { scrollToSection } from '../../services/navigation/sectionNavigation';
import { trackEvent } from '../../services/analytics/tracker';
import { MagneticButton } from '../common/MotionPrimitives';
import './Hero.css';

const EvaHero3D = lazy(() => import('./EvaHero3D'));

export const Hero: React.FC = () => {
  const { profile } = usePortfolio();
  const { appearance } = useTheme();
  const { language, t } = useLanguage();
  const [roleIndex, setRoleIndex] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    if (!appearance.animationsEnabled || profile.roles.length <= 1) return;
    const interval = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % profile.roles.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [appearance.animationsEnabled, profile.roles.length]);

  const handleResume = async () => {
    const resolved = resolveResumeForLanguage(profile, language);
    const res = await downloadResumeFile(resolved.url, resolved.fileName, `hero_${resolved.lang}`);
    setStatusMsg(res.message);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handlePrimaryCta = () => {
    const url = profile.primaryCtaUrl || '#projects';
    if (url.startsWith('#')) {
      scrollToSection(url, { updateHistory: true });
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const lines =
    profile.headlineLines && profile.headlineLines.length > 0
      ? profile.headlineLines
      : [profile.headline];

  return (
    <section id="home" className="hero-editorial">
      <div className="container hero-grid">
        {/* LEFT COLUMN (54%): Completely unobstructed typography & CTAs */}
        <div className="hero-left">
          <motion.div
            className="hero-eyebrow"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <span className="hero-eyebrow__name">{profile.fullName}</span>
            <span className="hero-eyebrow__sep" aria-hidden="true">·</span>
            <span className="hero-eyebrow__role">
              <AnimatePresence mode="wait">
                <motion.span
                  key={roleIndex}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.25 }}
                  style={{ display: 'inline-block' }}
                >
                  {profile.roles[roleIndex] || 'AI/ML Developer'}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>

          <h1 className="hero-headline" aria-label={profile.headline}>
            {lines.map((line, i) => (
              <motion.span
                key={i}
                className={`hero-headline__line ${
                  i === lines.length - 1 ? 'editorial-serif hero-headline__accent' : ''
                }`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.08 + i * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {line}
              </motion.span>
            ))}
          </h1>

          <motion.p
            className="hero-subheadline"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
          >
            {profile.subheadline}
          </motion.p>

          <motion.div
            className="hero-cta-row"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <MagneticButton className="btn btn-primary" onClick={handlePrimaryCta}>
              <span>{t.hero.exploreWork}</span>
              <ArrowRight size={15} />
            </MagneticButton>
            <button className="btn btn-secondary" onClick={handleResume}>
              <Download size={15} />
              <span>{t.hero.downloadResume}</span>
            </button>
          </motion.div>

          {statusMsg && (
            <p className="hero-status-msg" role="status">
              {statusMsg}
            </p>
          )}

          <motion.div
            className="hero-meta-footer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.38 }}
          >
            <div className="hero-links-row">
              {profile.githubUrl ? (
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-text-link"
                  onClick={() => void trackEvent('github_click', 'hero')}
                >
                  GitHub <ArrowUpRight size={14} />
                </a>
              ) : (
                <a
                  href="#github"
                  className="hero-text-link"
                  onClick={() => void trackEvent('github_click', 'hero_section')}
                >
                  GitHub <ArrowDownRight size={14} />
                </a>
              )}
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hero-text-link"
                onClick={() => void trackEvent('linkedin_click', 'hero')}
              >
                LinkedIn <ArrowUpRight size={14} />
              </a>
              <a
                href={`mailto:${profile.email}`}
                className="hero-text-link"
                onClick={() => void trackEvent('contact_click', 'hero_email')}
              >
                Email <ArrowUpRight size={14} />
              </a>
            </div>
            <span className="hero-location-note">{profile.location}</span>
          </motion.div>
        </div>

        {/* RIGHT COLUMN (46%): Dedicated Eva 3D Stage + Cohesive Portrait Identity */}
        <div className="hero-right-stage">
          <motion.div
            className="hero-eva-container"
            initial={appearance.animationsEnabled ? { opacity: 0, y: 14 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {appearance.threeDEnabled ? (
              <Suspense
                fallback={
                  <div className="hero-3d-fallback" aria-label="Loading Eva 3D model">
                    <span className="hero-3d-loading-label">Loading Eva…</span>
                  </div>
                }
              >
                <EvaHero3D
                  config={profile.heroModel}
                  animationsEnabled={appearance.animationsEnabled}
                />
              </Suspense>
            ) : (
              <div className="hero-3d-fallback">
                <span className="hero-3d-loading-label">
                  3D Viewer Disabled — Enable via Theme or /3d on
                </span>
              </div>
            )}
          </motion.div>

          {/* Secondary Personal Identity Strip (zero overlap with Eva or headline) */}
          <motion.div
            className="hero-identity-card"
            initial={appearance.animationsEnabled ? { opacity: 0, y: 12, scale: 0.96 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hero-identity-avatar">
              {!portraitFailed && (profile.avatarUrl || '/images/gokul-profile-cutout.png') ? (
                <img
                  src={profile.avatarUrl || '/images/gokul-profile-cutout.png'}
                  alt={profile.fullName}
                  style={{
                    transform: `translate(${profile.avatarOffsetX ?? 0}px, ${
                      profile.avatarOffsetY ?? 0
                    }px) scale(${profile.avatarScale ?? 1})`,
                  }}
                  onError={() => setPortraitFailed(true)}
                />
              ) : (
                <span className="hero-identity-fallback">GK</span>
              )}
            </div>
            <div className="hero-identity-meta">
              <strong>{profile.shortName || 'Gokul Kiran'}</strong>
              <span>M.Sc. Data Science · University of Trier</span>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="container">
        <a
          href="/#about"
          className="hero-scroll-cue"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('about', { updateHistory: true });
          }}
        >
          <span>01 / Profile &amp; About</span>
          <ArrowDownRight size={14} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
};
