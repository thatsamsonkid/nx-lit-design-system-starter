import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Format Storybook globals for iframe query params.
 *
 * @param {unknown} globals
 */
export function formatGlobals(globals) {
  if (!globals || typeof globals !== 'object') {
    return '';
  }
  return Object.entries(globals)
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
}

/**
 * Storybook 11's static `index.json` lists `id`, `name`, `title`, `importPath`,
 * `exportName`, `tags`, and `type`. It omits story-level `globals` by design.
 * Read those globals from the CSF module named by the index entry instead of
 * matching story titles.
 *
 * @param {string} storybookRoot
 * @param {{ importPath?: string, exportName?: string, globals?: unknown, initialGlobals?: unknown }} entry
 * @param {Map<string, string | null>} [fileCache]
 */
export function resolveStoryGlobals(storybookRoot, entry, fileCache) {
  if (entry.globals && typeof entry.globals === 'object') {
    return entry.globals;
  }
  if (entry.initialGlobals && typeof entry.initialGlobals === 'object') {
    return entry.initialGlobals;
  }
  if (!entry.importPath || !entry.exportName) {
    return undefined;
  }

  const relative = entry.importPath.replace(/^\.\//, '');
  const filePath = join(storybookRoot, relative);
  let source;
  if (fileCache?.has(filePath)) {
    source = fileCache.get(filePath);
  } else {
    try {
      source = readFileSync(filePath, 'utf8');
    } catch {
      source = null;
    }
    fileCache?.set(filePath, source);
  }
  if (typeof source !== 'string') {
    return undefined;
  }
  return extractExportedGlobals(source, entry.exportName);
}

/**
 * @param {string} source
 * @param {string} exportName
 */
export function extractExportedGlobals(source, exportName) {
  const exportPattern = new RegExp(
    String.raw`export const ${exportName}(?:\s*:[^=]+)?\s*=\s*\{`,
  );
  const match = exportPattern.exec(source);
  if (!match) {
    return undefined;
  }

  const block = sliceBalancedObject(source, match.index + match[0].length - 1);
  if (!block) {
    return undefined;
  }

  const globalsMatch = /\bglobals\s*:\s*\{/.exec(block);
  if (!globalsMatch) {
    return undefined;
  }
  const globalsBlock = sliceBalancedObject(
    block,
    globalsMatch.index + globalsMatch[0].length - 1,
  );
  if (!globalsBlock) {
    return undefined;
  }

  /** @type {Record<string, string>} */
  const globals = {};
  for (const pair of globalsBlock.matchAll(
    /([A-Za-z_][\w]*)\s*:\s*['"]([^'"]+)['"]/g,
  )) {
    globals[pair[1]] = pair[2];
  }
  return Object.keys(globals).length > 0 ? globals : undefined;
}

/**
 * @param {string} source
 * @param {number} openIndex
 */
function sliceBalancedObject(source, openIndex) {
  if (source[openIndex] !== '{') {
    return '';
  }
  let depth = 0;
  for (let i = openIndex; i < source.length; i += 1) {
    const char = source[i];
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openIndex, i + 1);
      }
    }
  }
  return '';
}
