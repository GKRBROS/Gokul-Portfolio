import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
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
import { HomepageSectionId } from '../../types/portfolio';

const SECTION_MAP: Record<HomepageSectionId, React.ReactNode> = {
  hero: <Hero />,
  about: <About />,
  experience: <Experience />,
  projects: <Projects />,
  skills: <Skills />,
  education: <Education />,
  certifications: <Certifications />,
  github: <GitHubSection />,
  contact: <Contact />,
};

export const HomePage: React.FC = () => {
  const { profile } = usePortfolio();

  useEffect(() => {
    void trackEvent('page_view', '/');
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
