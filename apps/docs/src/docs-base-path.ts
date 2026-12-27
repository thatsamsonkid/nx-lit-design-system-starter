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

export function docsVersionBasePath(siteBasePath: string, versionId: string): string {
  return normalizeDocsBasePath(`${normalizeDocsBasePath(siteBasePath)}${versionId}/`);
}

/**
 * Prefer an explicit `DOCS_BASE_PATH`. Otherwise derive `/<site>/<version>/`
 * when `DOCS_SITE_BASE_PATH` is set. Local `nx dev` stays `/`.
 */
export function resolveDocsBasePath(options: {
  docsBasePath?: string | null;
  siteBasePath?: string | null;
  version: string;
}): string {
  if (options.docsBasePath?.trim()) {
    return normalizeDocsBasePath(options.docsBasePath);
  }
  if (options.siteBasePath?.trim()) {
    return docsVersionBasePath(options.siteBasePath, options.version);
  }
  return '/';
}

export function resolveDocsSiteBasePath(options: {
  docsBasePath: string;
  siteBasePath?: string | null;
  version: string;
}): string {
  if (options.siteBasePath?.trim()) {
    return normalizeDocsBasePath(options.siteBasePath);
  }

  const docsBasePath = normalizeDocsBasePath(options.docsBasePath);
  const suffix = `${options.version}/`;
  if (docsBasePath === `/${suffix}`) {
    return '/';
  }
  if (docsBasePath.endsWith(`/${suffix}`)) {
    return normalizeDocsBasePath(docsBasePath.slice(0, -suffix.length));
  }
  return docsBasePath;
}
