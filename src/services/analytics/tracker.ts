import { AnalyticsEvent } from '../../types/portfolio';
import { supabase, isSupabaseConfigured } from '../supabase/client';

const CONSENT_KEY = 'gk_analytics_consent';
const LOCAL_EVENTS_KEY = 'gk_analytics_events_v1';

export type ConsentState = 'accepted' | 'declined' | 'unset';

export function getConsentState(): ConsentState {
  try {
    const val = localStorage.getItem(CONSENT_KEY);
    if (val === 'accepted' || val === 'declined') return val;
    return 'unset';
  } catch {
    return 'unset';
  }
}

export function applyGoogleConsent(state: 'accepted' | 'declined'): void {
  if (typeof window === 'undefined') return;
  const w = window as unknown as {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  };
  const granted = state === 'accepted' ? 'granted' : 'denied';
  if (typeof w.gtag === 'function') {
    w.gtag('consent', 'update', {
      analytics_storage: granted,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({
    event: 'consent_preference_updated',
    analytics_consent: granted,
  });
}

export function setConsentState(state: 'accepted' | 'declined'): void {
  try {
    localStorage.setItem(CONSENT_KEY, state);
  } catch {
    // ignore storage errors
  }
  applyGoogleConsent(state);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gk-consent-changed', { detail: state }));
  }
}

export async function trackEvent(
  event_type: AnalyticsEvent['event_type'],
  target?: string,
  metadata?: Record<string, string | number | boolean>
): Promise<void> {
  const evt: AnalyticsEvent = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    event_type,
    target,
    metadata,
    created_at: new Date().toISOString(),
  };

  // 1. Push to GTM dataLayer only when visitor consented
  if (getConsentState() === 'accepted' && typeof window !== 'undefined') {
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({
      event: `portfolio_${event_type}`,
      event_target: target || '',
      env_mode: import.meta.env.PROD ? 'production' : 'development',
      ...metadata,
    });
  }

  // 2. Store aggregate event in localStorage for local/offline admin preview
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    const list: AnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    list.push(evt);
    if (list.length > 500) list.splice(0, list.length - 500);
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }

  // 3. Persist to Supabase if configured
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('analytics_events').insert({
        event_type: evt.event_type,
        target: evt.target || null,
        metadata: evt.metadata || {},
      });
    } catch {
      // Non-blocking
    }
  }
}

export async function fetchAnalyticsEvents(days = 30): Promise<AnalyticsEvent[]> {
  const since = new Date(Date.now() - days * 86400_000).toISOString();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('analytics_events')
        .select('*')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(2000);
      if (!error && data) {
        return data as AnalyticsEvent[];
      }
    } catch {
      // fallback to local
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    const list: AnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    return list.filter((e) => e.created_at >= since);
  } catch {
    return [];
  }
}
