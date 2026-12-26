import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { Hero } from '../../components/Hero/Hero';
import { About } from '../../components/About/About';
import { Experience } from '../../components/Experience/Experience';
import { Projects } from '../../components/Projects/Projects';
import { Skills } from '../../components/Skills/Skills';
import { Education } from '../../components/Education/Education';
import { Certifications } from '../../components/Certifications/Certifications';
import { GitHubSection } from '../../components/GitHub/GitHubSection';
import { Contact } from '../../components/Contact/Contact';
import { SeoManager } from '../../components/common/SeoManager';
import { usePortfolio } from '../../context/PortfolioContext';
import { trackEvent } from '../../services/analytics/tracker';
import { scrollToSection } from '../../services/navigation/sectionNavigation';
import { HomepageSectionId } from '../../types/portfolio';

const ArcadeSection = lazy(() =>
  import('../../components/Arcade/ArcadeSection').then((m) => ({
    default: m.ArcadeSection,
  }))
);

const SECTION_MAP: Record<HomepageSectionId, React.ReactNode> = {
  hero: <Hero />,
  about: <About />,
  experience: <Experience />,
  projects: <Projects />,
  skills: <Skills />,
  education: <Education />,
  certifications: <Certifications />,
  github: <GitHubSection />,
  arcade: (
    <Suspense fallback={<section id="arcade" className="section"><div className="container">Loading GK Arcade…</div></section>}>
      <ArcadeSection />
    </Suspense>
  ),
  contact: <Contact />,
};

export const HomePage: React.FC = () => {
  const { profile, loading } = usePortfolio();
  const location = useLocation();
  const isInitialMount = useRef(true);

  useEffect(() => {
    void trackEvent('page_view', '/');
  }, []);

  // Scroll to URL hash on initial load, refresh, or route-back (e.g. /projects/:slug -> /#projects)
  useEffect(() => {
    const hash = location.hash.replace(/^#/, '');
    if (!hash) {
      isInitialMount.current = false;
      return;
    }

    const behavior: ScrollBehavior = isInitialMount.current ? 'auto' : 'smooth';
    isInitialMount.current = false;

    const raf = requestAnimationFrame(() => {
      scrollToSection(hash, { updateHistory: false, behavior });
    });

    // Re-align once delayed async content / fonts settle
    const settleTimer = window.setTimeout(() => {
      scrollToSection(hash, { updateHistory: false, behavior: 'auto' });
    }, 260);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
    };
  }, [location.hash, loading]);

  // Synchronize browser back/forward history navigation with smooth section scrolling
  useEffect(() => {
    const onPopOrHash = () => {
      if (window.location.pathname !== '/') return;
      const targetId = window.location.hash.replace(/^#/, '') || 'home';
      scrollToSection(targetId, { updateHistory: false });
    };

    window.addEventListener('popstate', onPopOrHash);
    window.addEventListener('hashchange', onPopOrHash);
    return () => {
      window.removeEventListener('popstate', onPopOrHash);
      window.removeEventListener('hashchange', onPopOrHash);
    };
  }, []);

  const order = profile.sectionOrder?.length
    ? profile.sectionOrder
    : (Object.keys(SECTION_MAP) as HomepageSectionId[]);
  const hidden = new Set(profile.hiddenSections || []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
    >
      <SeoManager />
      <main>
        {order.map((secId) =>
          hidden.has(secId) ? null : <React.Fragment key={secId}>{SECTION_MAP[secId]}</React.Fragment>
        )}
      </main>
    </motion.div>
  );
};
