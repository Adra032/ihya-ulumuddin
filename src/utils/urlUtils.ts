/**
 * Resolve a root-relative public asset path (e.g. "/assets/audio/foo.mp3")
 * against Vite's configured base URL so the app works identically on:
 * - AI Studio preview ("/")
 * - Firebase Hosting ("/")
 * - GitHub Pages ("/<repo-name>/")
 */
export function withBaseUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^(?:https?:|blob:|data:)/i.test(url)) {
    return url;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return base ? `${base}${normalized}` : normalized;
}
