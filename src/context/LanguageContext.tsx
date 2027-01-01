import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type PortfolioLanguage = 'en' | 'de';

const LANG_STORAGE_KEY = 'gk_portfolio_lang_v1';

const TRANSLATIONS = {
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      experience: 'Experience',
      projects: 'Projects',
      skills: 'Skills',
      education: 'Education',
      arcade: 'Arcade',
      contact: 'Contact',
      resume: 'Resume',
      hrCard: 'HR Card',
    },
    hero: {
      exploreWork: 'Explore My Work',
      downloadResume: 'Download Resume',
      openHrCard: 'HR Business Card',
      profileCue: '01 / Profile & About',
    },
    hrCard: {
      title: 'Executive Profile Card',
      subtitle: 'Digital Business Card for Recruiters & Hiring Teams',
      scanPrompt: 'Scan QR to view or save profile',
      qrModeCard: 'Card Link',
      qrModeVcard: 'vCard',
      saveVcard: 'Save Contact (.vcf)',
      downloadResumeEn: 'Resume (EN)',
      downloadResumeDe: 'Lebenslauf (DE)',
      copyLink: 'Copy Card Link',
      copied: 'Copied',
      openFullPage: 'Open Standalone Card',
    },
  },
  de: {
    nav: {
      home: 'Start',
      about: 'Über mich',
      experience: 'Erfahrung',
      projects: 'Projekte',
      skills: 'Kompetenzen',
      education: 'Ausbildung',
      arcade: 'Arcade',
      contact: 'Kontakt',
      resume: 'Lebenslauf',
      hrCard: 'HR-Karte',
    },
    hero: {
      exploreWork: 'Projekte ansehen',
      downloadResume: 'Lebenslauf (PDF)',
      openHrCard: 'HR-Visitenkarte',
      profileCue: '01 / Profil & Über mich',
    },
    hrCard: {
      title: 'Recruiter-Profilkarte',
      subtitle: 'Digitale Visitenkarte für HR & Recruiting-Teams',
      scanPrompt: 'QR-Code scannen zum Ansehen oder Speichern',
      qrModeCard: 'Karten-Link',
      qrModeVcard: 'vCard',
      saveVcard: 'Kontakt speichern (.vcf)',
      downloadResumeEn: 'Resume (EN)',
      downloadResumeDe: 'Lebenslauf (DE)',
      copyLink: 'Link kopieren',
      copied: 'Kopiert',
      openFullPage: 'Einzelansicht öffnen',
    },
  },
} as const;

interface LanguageContextValue {
  language: PortfolioLanguage;
  setLanguage: (lang: PortfolioLanguage) => void;
  toggleLanguage: () => void;
  t: (typeof TRANSLATIONS)['en'] | (typeof TRANSLATIONS)['de'];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<PortfolioLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'de' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  const setLanguage = useCallback((lang: PortfolioLanguage) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'de' : 'en'));
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t: TRANSLATIONS[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
