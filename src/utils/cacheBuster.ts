const OBSOLETE_STORAGE_KEYS = [
  'gk_portfolio_published_v1',
  'gk_portfolio_published_v2',
  'gk_portfolio_published_v3',
  'gk_admin_draft_v1',
  'gk_loader_shown_v1',
];

/**
 * Removes obsolete cache keys from previous app versions without touching
 * active user preferences (theme, GDPR consent, analytics).
 */
export function cleanupObsoleteCaches(): void {
  try {
    OBSOLETE_STORAGE_KEYS.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
  } catch {
    // ignore storage access errors
  }
}

/**
 * Appends a version query parameter to unhashed public/CMS asset URLs
 * (profile cutout, GLB model, resume PDF) so replacements bypass stale caches
 * while unchanged versions remain cacheable.
 */
export function withAssetVersion(url: string | undefined, version?: string | number): string {
  if (!url) return '';
  if (!version) return url;
  const sep = url.includes('?') ? '&' : '?';
  // Strip any previous ?v= / &v= token before appending the new version
  const cleaned = url.replace(/([?&])v=[^&]+(&|$)/, (_, p1, p2) => (p2 ? p1 : ''));
  const finalSep = cleaned.includes('?') ? '&' : sep;
  return `${cleaned}${finalSep}v=${encodeURIComponent(String(version))}`;
}
