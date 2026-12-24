/**
 * Strip a leading slash from analyzer module paths so consumers can resolve
 * `declaration.module` relative to the package root.
 * @param {unknown} value
 */
function stripLeadingSlash(value) {
  return typeof value === 'string' && value.startsWith('/') ? value.slice(1) : value;
}

/**
 * @param {unknown} node
 */
function normalizeManifestPaths(node) {
  if (Array.isArray(node)) {
    for (const item of node) {
      normalizeManifestPaths(item);
    }
    return;
  }
  if (!node || typeof node !== 'object') {
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if ((key === 'module' || key === 'path') && typeof value === 'string') {
      node[key] = stripLeadingSlash(value);
    } else {
      normalizeManifestPaths(value);
    }
  }
}

export default {
  litelement: true,
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/test/**', 'src/internal/**'],
  outdir: '.',
  plugins: [
    {
      name: 'normalize-module-paths',
      packageLinkPhase({ customElementsManifest }) {
        normalizeManifestPaths(customElementsManifest);
        if (Array.isArray(customElementsManifest.modules)) {
          customElementsManifest.modules.sort((a, b) =>
            String(a.path ?? '').localeCompare(String(b.path ?? '')),
          );
        }
      },
    },
  ],
};
