#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Normalize a GitHub Pages / static-host base path.
 * Always prints a leading and trailing slash (`/` or `/repo-name/`).
 *
 * @param {string | undefined | null} raw
 * @returns {string}
 */
export function normalizeDocsBasePath(raw) {
  const value = (raw ?? '/').trim();
  if (!value || value === '/') {
    return '/';
  }

  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const entry = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';
if (entry === import.meta.url) {
  process.stdout.write(
    `${normalizeDocsBasePath(process.argv[2] ?? process.env['DOCS_BASE_PATH'])}\n`,
  );
}
