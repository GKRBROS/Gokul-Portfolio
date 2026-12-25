import React, { memo, useState } from 'react';
import { motion } from 'framer-motion';
import './HeroPortrait.css';

interface HeroPortraitProps {
  src: string;
  alt: string;
  scale?: number;
  offsetX?: number;
  offsetY?: number;
  animationsEnabled: boolean;
}

const HeroPortraitInner: React.FC<HeroPortraitProps> = ({
  src,
  alt,
  scale = 1,
  offsetX = 0,
  offsetY = 0,
  animationsEnabled,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="hero-portrait-fallback" role="img" aria-label={alt}>
        <span>GK</span>
      </div>
    );
  }

  return (
    <div className="hero-portrait-stage">
      {/* Separate ambient halo & orbital SVG layer behind portrait */}
      <div className="hero-portrait-backdrop" aria-hidden="true">
        <div className="hero-portrait-halo" />
        <motion.svg
          viewBox="0 0 420 420"
          fill="none"
          className="hero-portrait-orbit-svg"
          animate={animationsEnabled ? { rotate: 360 } : undefined}
          transition={
            animationsEnabled
              ? { duration: 42, repeat: Infinity, ease: 'linear' }
              : undefined
          }
        >
          <circle
            cx="210"
            cy="210"
            r="176"
            stroke="var(--border-subtle)"
            strokeWidth="1"
          />
          <circle
            cx="210"
            cy="210"
            r="198"
            stroke="var(--accent-primary)"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="10 18"
          />
          <circle
            cx="210"
            cy="12"
            r="3"
            fill="var(--accent-primary)"
            fillOpacity="0.7"
          />
        </motion.svg>
      </div>

      {/* Foreground transparent PNG portrait with entrance + subtle float */}
      <motion.div
        className="hero-portrait-frame"
        initial={animationsEnabled ? { opacity: 0, y: 24, scale: 0.94 } : false}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.78,
          delay: 0.24,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <motion.div
          className="hero-portrait-float"
          animate={animationsEnabled ? { y: [0, -6, 0] } : undefined}
          transition={
            animationsEnabled
              ? { duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }
              : undefined
          }
          style={{
            transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
          }}
        >
          <img
            src={src}
            alt={alt}
            className="hero-portrait-img"
            loading="eager"
            decoding="async"
            onError={() => setFailed(true)}
          />
        </motion.div>
      </motion.div>
    </div>
  );
};

export const HeroPortrait = memo(HeroPortraitInner);
