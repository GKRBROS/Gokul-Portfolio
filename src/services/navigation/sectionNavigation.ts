import { useEffect, useRef, useState } from 'react';

export interface ScrollToSectionOptions {
  updateHistory?: boolean;
  replaceHistory?: boolean;
  behavior?: ScrollBehavior;
  onProgrammaticStart?: (targetId: string) => void;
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
 * Returns the live height of the fixed navbar wrapper (including any
 * announcement banner), falling back to `--nav-height` (68px).
 */
export function getEffectiveNavHeight(): number {
  if (typeof document === 'undefined') return 68;
  const header = document.querySelector<HTMLElement>('.navbar-wrapper');
  if (header) {
    const rect = header.getBoundingClientRect();
    if (rect.height > 0) return Math.round(rect.height);
  }
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--nav-height')
    .trim();
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 68;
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
 * Tracks the currently active section using IntersectionObserver with
 * top/bottom viewport boundary guards and programmatic-scroll locking
 * so the active navbar indicator never flickers during smooth scrolling.
 */
export function useActiveSection(sectionIds: string[], enabled: boolean) {
  const [activeSection, setActiveSection] = useState<string>(sectionIds[0] || 'home');
  const lockRef = useRef<{ targetId: string; until: number } | null>(null);
  const ratiosRef = useRef<Map<string, number>>(new Map());

  const lockActiveSection = (targetId: string, durationMs = 750) => {
    setActiveSection(targetId);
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
        setActiveSection(sectionIds[0]);
        return;
      }

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 28;
      if (nearBottom) {
        setActiveSection(sectionIds[sectionIds.length - 1]);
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

      // Fallback to geometric containment when sections are taller than viewport
      if (bestRatio <= 0) {
        for (let i = sectionIds.length - 1; i >= 0; i--) {
          const id = sectionIds[i];
          const el = document.getElementById(id);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          if (rect.top <= anchorY) {
            bestId = id;
            break;
          }
        }
      }

      setActiveSection(bestId);
    };

    const navHeight = getEffectiveNavHeight();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratiosRef.current.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        pickActive();
      },
      {
        rootMargin: `-${navHeight + 16}px 0px -42% 0px`,
        threshold: [0, 0.1, 0.25, 0.5, 0.75],
      }
    );

    ratiosRef.current.clear();
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    const onScroll = () => {
      if (window.scrollY < 48 || window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 28) {
        pickActive();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    pickActive();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled, sectionIds]);

  return { activeSection, setActiveSection, lockActiveSection };
}
