import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { PortfolioProvider } from './context/PortfolioContext';
import { LanguageProvider } from './context/LanguageContext';
import { AmbientBackground } from './components/Background/AmbientBackground';
import { Navbar } from './components/Navbar/Navbar';
import { Footer } from './components/Footer/Footer';
import { CommandPalette } from './components/CommandPalette/CommandPalette';
import { ThemeSwitcher } from './components/ThemeSwitcher/ThemeSwitcher';
import { HRCardModal } from './components/HRCard/HRCardModal';
import { ResumeDownloadModal } from './components/common/ResumeDownloadModal';
import { AIChat } from './components/AIChat/AIChat';
import { ConsentBanner } from './components/common/ConsentBanner';
import { HomePage } from './pages/Home/HomePage';

const ProjectDetailsPage = lazy(() =>
  import('./pages/ProjectDetails/ProjectDetailsPage').then((m) => ({
    default: m.ProjectDetailsPage,
  }))
);
const AdminPage = lazy(() =>
  import('./pages/Admin/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const HRCardPage = lazy(() =>
  import('./pages/HRCard/HRCardPage').then((m) => ({ default: m.HRCardPage }))
);

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/projects/:slug" element={<ProjectDetailsPage />} />
        <Route path="/card" element={<HRCardPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </AnimatePresence>
  );
};

const AppShell: React.FC = () => {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [hrCardOpen, setHrCardOpen] = useState(false);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);

  useEffect(() => {
    const onOpenResumeModal = () => setResumeModalOpen(true);
    window.addEventListener('gk:open-resume-modal', onOpenResumeModal);
    return () => window.removeEventListener('gk:open-resume-modal', onOpenResumeModal);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <AmbientBackground />
      <Navbar
        onOpenCmd={() => setCmdOpen(true)}
        onOpenTheme={() => setThemeOpen(true)}
        onOpenHrCard={() => setHrCardOpen(true)}
      />

      <Suspense
        fallback={
          <div className="container" style={{ paddingTop: '7rem', paddingBottom: '4rem' }}>
            Loading...
          </div>
        }
      >
        <AnimatedRoutes />
      </Suspense>

      <Footer onOpenCmd={() => setCmdOpen(true)} onOpenConsent={() => setConsentOpen(true)} />

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <ThemeSwitcher open={themeOpen} onClose={() => setThemeOpen(false)} />
      <HRCardModal open={hrCardOpen} onClose={() => setHrCardOpen(false)} />
      <ResumeDownloadModal open={resumeModalOpen} onClose={() => setResumeModalOpen(false)} />
      <AIChat open={chatOpen} onOpen={() => setChatOpen(true)} onClose={() => setChatOpen(false)} />
      <ConsentBanner forceOpen={consentOpen} onCloseForce={() => setConsentOpen(false)} />
    </>
  );
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <ThemeProvider>
          <PortfolioProvider>
            <BrowserRouter>
              <AppShell />
            </BrowserRouter>
          </PortfolioProvider>
        </ThemeProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}

export default App;
