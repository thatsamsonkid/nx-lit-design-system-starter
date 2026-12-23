/**
 * Normalize a GitHub Pages / static-host base path.
 * Always returns a leading and trailing slash (`/` or `/repo-name/`).
 */
export function normalizeDocsBasePath(raw?: string | null): string {
  const value = (raw ?? '/').trim();
  if (!value || value === '/') {
    return '/';
  }

  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}
