import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ProfileData,
  FooterConfig,
  ExperienceItem,
  ProjectItem,
  SkillCategory,
  LanguageSkill,
  EducationItem,
  CertificationItem,
} from '../types/portfolio';
import { defaultProfile } from '../data/profile';
import { defaultExperiences } from '../data/experience';
import { defaultProjects } from '../data/projects';
import { defaultSkillCategories, defaultLanguages } from '../data/skills';
import { defaultEducation } from '../data/education';
import { defaultCertifications } from '../data/certifications';
import { supabase, isSupabaseConfigured } from '../services/supabase/client';
import {
  certFromDb,
  eduFromDb,
  expFromDb,
  projectFromDb,
  skillFromDb,
} from '../services/supabase/cmsSync';
import { cleanupObsoleteCaches } from '../utils/cacheBuster';

const LOCAL_PUBLISHED_KEY = 'gk_portfolio_published_v4';

export interface PortfolioState {
  profile: ProfileData;
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  skillCategories: SkillCategory[];
  languages: LanguageSkill[];
  education: EducationItem[];
  certifications: CertificationItem[];
}

interface PortfolioContextValue extends PortfolioState {
  loading: boolean;
  isDatabaseConnected: boolean;
  refreshPortfolio: () => Promise<void>;
  updateLocalPublished: (next: Partial<PortfolioState>) => void;
}

const initialState: PortfolioState = {
  profile: defaultProfile,
  experiences: defaultExperiences,
  projects: defaultProjects,
  skillCategories: defaultSkillCategories,
  languages: defaultLanguages,
  education: defaultEducation,
  certifications: defaultCertifications,
};

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PortfolioState>(() => {
    cleanupObsoleteCaches();
    try {
      const raw = localStorage.getItem(LOCAL_PUBLISHED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...initialState,
          ...parsed,
          profile: {
            ...defaultProfile,
            ...(parsed.profile || {}),
            footerConfig: {
              ...(defaultProfile.footerConfig as FooterConfig),
              ...(parsed.profile?.footerConfig || {}),
            },
          },
        };
      }
    } catch {
      // ignore
    }
    return initialState;
  });
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const refreshPortfolio = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [profRes, expRes, projRes, skillRes, eduRes, certRes] = await Promise.all([
        supabase.from('portfolio_profile').select('data').eq('id', 'published').maybeSingle(),
        supabase
          .from('experiences')
          .select('*')
          .eq('published', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('projects')
          .select('*')
          .eq('published', true)
          .order('sort_order', { ascending: true }),
        supabase.from('skill_categories').select('*').order('sort_order', { ascending: true }),
        supabase
          .from('education')
          .select('*')
          .eq('published', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('certifications')
          .select('*')
          .eq('published', true)
          .order('sort_order', { ascending: true }),
      ]);

      setState((prev) => {
        const next: PortfolioState = {
          profile: profRes.data?.data
            ? {
                ...defaultProfile,
                ...(profRes.data.data as Partial<ProfileData>),
                footerConfig: {
                  ...(defaultProfile.footerConfig as FooterConfig),
                  ...((profRes.data.data as Partial<ProfileData>).footerConfig || {}),
                },
              }
            : prev.profile,
          experiences:
            expRes.data && expRes.data.length > 0
              ? expRes.data.map((r) => expFromDb(r as Record<string, unknown>))
              : prev.experiences,
          projects:
            projRes.data && projRes.data.length > 0
              ? projRes.data.map((r) => projectFromDb(r as Record<string, unknown>))
              : prev.projects,
          skillCategories:
            skillRes.data && skillRes.data.length > 0
              ? skillRes.data.map((r) => skillFromDb(r as Record<string, unknown>))
              : prev.skillCategories,
          languages: prev.languages,
          education:
            eduRes.data && eduRes.data.length > 0
              ? eduRes.data.map((r) => eduFromDb(r as Record<string, unknown>))
              : prev.education,
          certifications:
            certRes.data && certRes.data.length > 0
              ? certRes.data.map((r) => certFromDb(r as Record<string, unknown>))
              : prev.certifications,
        };
        try {
          localStorage.setItem(LOCAL_PUBLISHED_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    } catch {
      // Keep fallback seed data if Supabase tables aren't initialized yet
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortfolio();
  }, [refreshPortfolio]);

  const updateLocalPublished = useCallback((next: Partial<PortfolioState>) => {
    setState((prev) => {
      const merged = { ...prev, ...next };
      try {
        localStorage.setItem(LOCAL_PUBLISHED_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      return merged;
    });
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        ...state,
        loading,
        isDatabaseConnected: isSupabaseConfigured,
        refreshPortfolio,
        updateLocalPublished,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
