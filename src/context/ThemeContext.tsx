import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppearanceSettings, BackgroundMode, ThemeId } from '../types/portfolio';
import { trackEvent } from '../services/analytics/tracker';

const STORAGE_KEY = 'gk_appearance_v1';

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'dark',
  background: 'minimal',
  effectsEnabled: true,
  animationsEnabled: true,
  threeDEnabled: true,
};

interface ThemeContextValue {
  appearance: AppearanceSettings;
  setTheme: (theme: ThemeId) => void;
  setBackground: (bg: BackgroundMode) => void;
  setEffectsEnabled: (enabled: boolean) => void;
  setAnimationsEnabled: (enabled: boolean) => void;
  setThreeDEnabled: (enabled: boolean) => void;
  resetAppearance: () => void;
  applyAppearanceDefaults: (defaults: Partial<AppearanceSettings>) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadStoredAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    return { ...DEFAULT_APPEARANCE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appearance, setAppearance] = useState<AppearanceSettings>(loadStoredAppearance);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', appearance.theme);
    root.setAttribute('data-background', appearance.background);
    root.setAttribute('data-effects', appearance.effectsEnabled ? 'on' : 'off');
    root.setAttribute('data-animations', appearance.animationsEnabled ? 'on' : 'off');

    if (appearance.accentColor) {
      root.style.setProperty('--accent-primary', appearance.accentColor);
    } else {
      root.style.removeProperty('--accent-primary');
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      // ignore
    }
  }, [appearance]);

  const setTheme = useCallback((theme: ThemeId) => {
    setAppearance((prev) => ({ ...prev, theme }));
    void trackEvent('theme_change', theme);
  }, []);

  const setBackground = useCallback((background: BackgroundMode) => {
    setAppearance((prev) => ({ ...prev, background }));
  }, []);

  const setEffectsEnabled = useCallback((effectsEnabled: boolean) => {
    setAppearance((prev) => ({ ...prev, effectsEnabled }));
  }, []);

  const setAnimationsEnabled = useCallback((animationsEnabled: boolean) => {
    setAppearance((prev) => ({ ...prev, animationsEnabled }));
  }, []);

  const setThreeDEnabled = useCallback((threeDEnabled: boolean) => {
    setAppearance((prev) => ({ ...prev, threeDEnabled }));
  }, []);

  const resetAppearance = useCallback(() => {
    setAppearance(DEFAULT_APPEARANCE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const applyAppearanceDefaults = useCallback((defaults: Partial<AppearanceSettings>) => {
    setAppearance((prev) => ({ ...prev, ...defaults }));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        appearance,
        setTheme,
        setBackground,
        setEffectsEnabled,
        setAnimationsEnabled,
        setThreeDEnabled,
        resetAppearance,
        applyAppearanceDefaults,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
