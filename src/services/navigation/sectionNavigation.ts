import { useEffect, useRef, useState } from 'react';

export interface ScrollToSectionOptions {
  updateHistory?: boolean;
  replaceHistory?: boolean;
  behavior?: ScrollBehavior;
  onProgrammaticStart?: (targetId: string) => void;
}

let cachedNavHeight = 68;

/**
 * Updates the cached navbar height from ResizeObserver so scroll/observer
 * callbacks never trigger forced synchronous layout via getBoundingClientRect().
 */
export function setCachedNavHeight(height: number): void {
  if (Number.isFinite(height) && height > 0) {
    cachedNavHeight = Math.round(height);
  }
}

export function getEffectiveNavHeight(): number {
  return cachedNavHeight;
}

/**
 * Returns true when reduced motion is requested via OS/browser preference
 * or the portfolio's own `[data-animations="off"]` setting.
 */
export function isReducedMotionActive(): boolean {
  if (typeof window === 'undefined') return false;
  const attr = document.documentElement.getAttribute('data-animations');
  if (attr === 'off') return true;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Smoothly scrolls to a section by ID while accounting for the sticky navbar
 * height and optionally updating the URL hash without duplicate history entries.
 */
export function scrollToSection(
  rawId: string,
  options: ScrollToSectionOptions = {}
): boolean {
  const sectionId = rawId.replace(/^#/, '');
  if (!sectionId || typeof document === 'undefined') return false;

  const el = document.getElementById(sectionId);
  if (!el) return false;

  const {
    updateHistory = true,
    replaceHistory = false,
    behavior = isReducedMotionActive() ? 'auto' : 'smooth',
    onProgrammaticStart,
  } = options;

  onProgrammaticStart?.(sectionId);

  const navHeight = getEffectiveNavHeight();
  const offset = sectionId === 'home' ? 0 : navHeight + 16;
  const targetTop =
    sectionId === 'home'
      ? 0
      : Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - offset));

  window.scrollTo({ top: targetTop, behavior });

  if (updateHistory) {
    const nextHash = `#${sectionId}`;
    if (window.location.hash !== nextHash) {
      const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
      if (replaceHistory) {
        window.history.replaceState(null, '', nextUrl);
      } else {
        window.history.pushState(null, '', nextUrl);
      }
    }
  }

  return true;
}

/**
 * Tracks the currently active section using IntersectionObserver without
 * forced synchronous layout reads or excessive state updates.
 */
export function useActiveSection(sectionIds: string[], enabled: boolean) {
  const [activeSection, setActiveSection] = useState<string>(sectionIds[0] || 'home');
  const lockRef = useRef<{ targetId: string; until: number } | null>(null);
  const ratiosRef = useRef<Map<string, number>>(new Map());
  const topsRef = useRef<Map<string, number>>(new Map());
  const activeRef = useRef<string>(sectionIds[0] || 'home');

  const commitActive = (next: string) => {
    if (activeRef.current !== next) {
      activeRef.current = next;
      setActiveSection(next);
    }
  };

  const lockActiveSection = (targetId: string, durationMs = 750) => {
    commitActive(targetId);
    lockRef.current = {
      targetId,
      until: performance.now() + durationMs,
    };
  };

  useEffect(() => {
    if (!enabled || sectionIds.length === 0) return;

    const pickActive = () => {
      if (lockRef.current && performance.now() < lockRef.current.until) {
        return;
      }
      lockRef.current = null;

      if (window.scrollY < 48) {
        commitActive(sectionIds[0]);
        return;
      }

      const navHeight = getEffectiveNavHeight();
      const anchorY = navHeight + Math.min(180, window.innerHeight * 0.28);

      let bestId = sectionIds[0];
      let bestRatio = -1;

      for (const id of sectionIds) {
        const ratio = ratiosRef.current.get(id) ?? 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      }

      if (bestRatio <= 0) {
        for (let i = sectionIds.length - 1; i >= 0; i--) {
          const id = sectionIds[i];
          const top = topsRef.current.get(id);
          if (top !== undefined && top <= anchorY) {
            bestId = id;
            break;
          }
        }
      }

      commitActive(bestId);
    };

    const navHeight = getEffectiveNavHeight();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratiosRef.current.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
          topsRef.current.set(entry.target.id, entry.boundingClientRect.top);
        }
        pickActive();
      },
      {
        rootMargin: `-${navHeight + 16}px 0px -42% 0px`,
        threshold: [0, 0.12, 0.3, 0.6],
      }
    );

    ratiosRef.current.clear();
    topsRef.current.clear();
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (window.scrollY < 48) {
          commitActive(sectionIds[0]);
        } else if (
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 28
        ) {
          if (!lockRef.current || performance.now() >= lockRef.current.until) {
            commitActive(sectionIds[sectionIds.length - 1]);
          }
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    pickActive();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled, sectionIds]);

  return { activeSection, setActiveSection: commitActive, lockActiveSection };
}
