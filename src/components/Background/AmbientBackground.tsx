import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import './AmbientBackground.css';

/**
 * Restrained architectural background surface:
 * No scattered particle dots or decorative blobs — relies on subtle studio lighting
 * and optional Swiss column hairlines.
 */
export const AmbientBackground: React.FC = () => {
  const { appearance } = useTheme();
  return (
    <div
      className={`ambient-bg ambient-bg--${appearance.background}`}
      aria-hidden="true"
    />
  );
};
