#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { normalizeDocsBasePath } from './normalize-docs-base-path.mjs';

const VERSION_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * @typedef {{ id: string, label: string, branch: string }} DocsVersion
 * @typedef {{ defaultVersion: string, versions: DocsVersion[] }} DocsVersionsManifest
 */

/**
 * @param {unknown} value
 * @param {string} label
 * @returns {string}
 */
function requireNonEmptyString(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`docs-versions.json: ${label} must be a non-empty string.`);
  }
  return value.trim();
}

/**
 * Read and validate the root docs version manifest.
 *
 * @param {string} workspaceRoot
 * @returns {DocsVersionsManifest}
 */
export function readDocsVersions(workspaceRoot) {
  const filePath = join(workspaceRoot, 'docs-versions.json');
  /** @type {unknown} */
  const raw = JSON.parse(readFileSync(filePath, 'utf8'));
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('docs-versions.json must be an object.');
  }

  const record = /** @type {Record<string, unknown>} */ (raw);
  const defaultVersion = requireNonEmptyString(record['defaultVersion'], 'defaultVersion');
  if (!Array.isArray(record['versions']) || record['versions'].length === 0) {
    throw new Error('docs-versions.json: versions must be a non-empty array.');
  }

  /** @type {DocsVersion[]} */
  const versions = [];
  const seen = new Set();
  for (const [index, entry] of record['versions'].entries()) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`docs-versions.json: versions[${index}] must be an object.`);
    }
    const item = /** @type {Record<string, unknown>} */ (entry);
    const id = requireNonEmptyString(item['id'], `versions[${index}].id`);
    const label = requireNonEmptyString(item['label'], `versions[${index}].label`);
    const branch = requireNonEmptyString(item['branch'], `versions[${index}].branch`);
    if (!VERSION_ID.test(id)) {
      throw new Error(
        `docs-versions.json: versions[${index}].id "${id}" must be a URL-safe path segment.`,
      );
    }
    if (seen.has(id)) {
      throw new Error(`docs-versions.json: duplicate version id "${id}".`);
    }
    seen.add(id);
    versions.push({ id, label, branch });
  }

  if (!seen.has(defaultVersion)) {
    throw new Error(
      `docs-versions.json: defaultVersion "${defaultVersion}" is not listed in versions.`,
    );
  }

  return { defaultVersion, versions };
}

/**
 * @param {DocsVersionsManifest} manifest
 * @param {string} versionId
 * @returns {DocsVersion}
 */
export function requireDocsVersion(manifest, versionId) {
  const match = manifest.versions.find((version) => version.id === versionId);
  if (!match) {
    throw new Error(
      `Unknown docs version "${versionId}". Configured versions: ${manifest.versions
        .map((version) => version.id)
        .join(', ')}.`,
    );
  }
  return match;
}

/**
 * @param {string} siteBasePath
 * @param {string} versionId
 * @returns {string}
 */
export function docsVersionBasePath(siteBasePath, versionId) {
  return normalizeDocsBasePath(`${normalizeDocsBasePath(siteBasePath)}${versionId}/`);
}

/**
 * Resolve the docs app base path from explicit env or site-base + version.
 *
 * @param {{
 *   docsBasePath?: string | null,
 *   siteBasePath?: string | null,
 *   version: string,
 * }} options
 * @returns {string}
 */
export function resolveDocsBasePath(options) {
  if (options.docsBasePath?.trim()) {
    return normalizeDocsBasePath(options.docsBasePath);
  }
  if (options.siteBasePath?.trim()) {
    return docsVersionBasePath(options.siteBasePath, options.version);
  }
  return '/';
}

/**
 * @param {{
 *   docsBasePath: string,
 *   siteBasePath?: string | null,
 *   version: string,
 * }} options
 * @returns {string}
 */
export function resolveDocsSiteBasePath(options) {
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
