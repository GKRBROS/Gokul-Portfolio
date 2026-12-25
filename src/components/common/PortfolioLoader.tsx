import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './PortfolioLoader.css';

const LOADER_SESSION_KEY = 'gk_loader_editorial_v1';

export const PortfolioLoader: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return false;
      return !sessionStorage.getItem(LOADER_SESSION_KEY);
    } catch {
      return false;
    }
  });

  const [readyProgress, setReadyProgress] = useState(0.35);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;

    const finish = () => {
      if (cancelled) return;
      setReadyProgress(1);
      setTimeout(() => {
        if (cancelled) return;
        try {
          sessionStorage.setItem(LOADER_SESSION_KEY, '1');
        } catch {
          // ignore
        }
        setVisible(false);
      }, 220);
    };

    const minDelay = new Promise<void>((res) => setTimeout(res, 850));
    const maxTimeout = setTimeout(finish, 1450);

    const fontsTask =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready.then(() => {
            if (!cancelled) setReadyProgress(0.8);
          })
        : Promise.resolve();

    Promise.all([minDelay, fontsTask]).then(finish);

    return () => {
      cancelled = true;
      clearTimeout(maxTimeout);
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="editorial-loader"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.62, ease: [0.76, 0, 0.24, 1] }}
          aria-label="Loading portfolio"
          role="status"
        >
          <div className="editorial-loader__center">
            {/* Custom GK Monogram Line-Drawing */}
            <svg
              width="76"
              height="76"
              viewBox="0 0 76 76"
              fill="none"
              className="editorial-loader__svg"
              aria-hidden="true"
            >
              <motion.path
                d="M34 18C22 18 13 26.8 13 38C13 49.2 22 58 34 58H38.5V39H28.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="square"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M47 18V58M47 38L62 19M51 33.5L63.5 58"
                stroke="var(--accent-primary)"
                strokeWidth="2.4"
                strokeLinecap="square"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>

            {/* Masked Typographic Identity Reveal */}
            <div className="editorial-loader__mask">
              <motion.span
                className="editorial-loader__wordmark"
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                GOKUL KIRAN
              </motion.span>
            </div>

            {/* Real Readiness Hairline Indicator */}
            <div className="editorial-loader__track">
              <motion.div
                className="editorial-loader__fill"
                initial={{ scaleX: 0.1 }}
                animate={{ scaleX: readyProgress }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
