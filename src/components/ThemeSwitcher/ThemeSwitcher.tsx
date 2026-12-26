import React, { useEffect } from 'react';
import { Palette, RotateCcw, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { BackgroundMode, ThemeId } from '../../types/portfolio';
import './ThemeSwitcher.css';

interface ThemeSwitcherProps {
  open: boolean;
  onClose: () => void;
}

const THEMES: { id: ThemeId; label: string; bg: string; accent: string }[] = [
  { id: 'dark', label: 'Obsidian', bg: '#0c0d0e', accent: '#e04f33' },
  { id: 'light', label: 'Gallery', bg: '#f5f3ee', accent: '#d43d20' },
  { id: 'midnight', label: 'Slate', bg: '#0b0e14', accent: '#d4a359' },
  { id: 'cyber', label: 'Graphite', bg: '#090b09', accent: '#b8e640' },
  { id: 'minimal', label: 'Mono', bg: '#111111', accent: '#fafafa' },
];

const BACKGROUNDS: { id: BackgroundMode; label: string }[] = [
  { id: 'minimal', label: 'Swiss Grid' },
  { id: 'gradient', label: 'Editorial' },
  { id: 'particles', label: 'Subtle Field' },
  { id: 'neural', label: 'Connections' },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ open, onClose }) => {
  const {
    appearance,
    setTheme,
    setBackground,
    setEffectsEnabled,
    setAnimationsEnabled,
    setThreeDEnabled,
    resetAppearance,
  } = useTheme();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="theme-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Theme Customizer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="theme-modal glass-card">
        <div className="theme-modal__head">
          <div className="theme-modal__title">
            <Palette size={18} />
            <h3>Appearance &amp; Theme</h3>
          </div>
          <button onClick={onClose} aria-label="Close theme switcher">
            <X size={18} />
          </button>
        </div>

        <div className="theme-section">
          <p className="theme-label">Color Theme</p>
          <div className="theme-grid">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`theme-swatch ${appearance.theme === t.id ? 'is-active' : ''}`}
                onClick={() => setTheme(t.id)}
              >
                <span
                  className="theme-swatch__preview"
                  style={{ background: t.bg, borderColor: t.accent }}
                >
                  <span style={{ background: t.accent }} />
                </span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="theme-section">
          <p className="theme-label">Background Mode</p>
          <div className="theme-pills">
            {BACKGROUNDS.map((b) => (
              <button
                key={b.id}
                className={`theme-pill ${appearance.background === b.id ? 'is-active' : ''}`}
                onClick={() => setBackground(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className="theme-section">
          <p className="theme-label">Visual Controls</p>
          <div className="theme-toggles">
            <label className="theme-toggle">
              <span>Glass &amp; Glow Effects</span>
              <input
                type="checkbox"
                checked={appearance.effectsEnabled}
                onChange={(e) => setEffectsEnabled(e.target.checked)}
              />
            </label>
            <label className="theme-toggle">
              <span>Animations</span>
              <input
                type="checkbox"
                checked={appearance.animationsEnabled}
                onChange={(e) => setAnimationsEnabled(e.target.checked)}
              />
            </label>
            <label className="theme-toggle">
              <span>3D Neural Hero</span>
              <input
                type="checkbox"
                checked={appearance.threeDEnabled}
                onChange={(e) => setThreeDEnabled(e.target.checked)}
              />
            </label>
          </div>
        </div>

        <div className="theme-modal__foot">
          <button className="btn btn-secondary" onClick={resetAppearance}>
            <RotateCcw size={14} /> Reset to Default
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
