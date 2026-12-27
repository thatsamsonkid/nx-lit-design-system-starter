import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import nitro from '@analogjs/vite-plugin-nitro';
import { JavaScriptTransformer } from '@angular/build/private';
import { needsLinking } from '@angular/compiler-cli/linker';
import { defineConfig, type Plugin } from 'vite';
import {
  resolveDocsBasePath,
  resolveDocsSiteBasePath,
} from './src/docs-base-path.ts';
import { docsPrerenderRoutes } from './src/docs-routes.ts';
import type { DocsVersionEntry } from './src/docs-version.ts';

const docsRoot = fileURLToPath(new URL('.', import.meta.url));
const workspaceRoot = resolve(docsRoot, '../..');

interface DocsVersionsManifest {
  defaultVersion: string;
  versions: DocsVersionEntry[];
}

function readDocsVersionsManifest(): DocsVersionsManifest {
  const raw = JSON.parse(
    readFileSync(resolve(workspaceRoot, 'docs-versions.json'), 'utf8'),
  ) as DocsVersionsManifest;
  if (!raw?.defaultVersion || !Array.isArray(raw.versions) || raw.versions.length === 0) {
    throw new Error('docs-versions.json must define defaultVersion and a versions array.');
  }
  return raw;
}

const docsVersionsManifest = readDocsVersionsManifest();
const docsVersion =
  process.env['DOCS_VERSION']?.trim() || docsVersionsManifest.defaultVersion;
if (!docsVersionsManifest.versions.some((version) => version.id === docsVersion)) {
  throw new Error(
    `DOCS_VERSION "${docsVersion}" is not listed in docs-versions.json.`,
  );
}

const docsBasePath = resolveDocsBasePath({
  docsBasePath: process.env['DOCS_BASE_PATH'],
  siteBasePath: process.env['DOCS_SITE_BASE_PATH'],
  version: docsVersion,
});
const docsSiteBasePath = resolveDocsSiteBasePath({
  docsBasePath,
  siteBasePath: process.env['DOCS_SITE_BASE_PATH'],
  version: docsVersion,
});

/**
 * Analog's production optimizer only links packages whose path contains
 * `fesm20`. `@acme-ds/ui-angular` ships partial ngc output under `dist/`,
 * so docs must link those declarations before the browser bundle runs.
 */
function linkUiAngularPlugin(): Plugin {
  const transformer = new JavaScriptTransformer({
    sourcemap: false,
    jit: false,
  });

  return {
    name: 'link-acme-ds-ui-angular',
    enforce: 'pre',
    async transform(code, id) {
      const cleanId = id.split('?')[0] ?? id;
      if (
        !cleanId.endsWith('.js') ||
        (!cleanId.includes('@acme-ds/ui-angular') &&
          !cleanId.includes('/packages/ui-angular/'))
      ) {
        return null;
      }
      if (!needsLinking(cleanId, code)) {
        return null;
      }
      const linked = await transformer.transformData(cleanId, code);
      return {
        code: Buffer.from(linked).toString('utf8'),
        map: null,
      };
    },
    async closeBundle() {
      await transformer.close();
    },
  };
}

/**
 * Strip unused Custom Elements Manifest metadata (methods, superclasses,
 * module paths, private members) so docs bundles only ship fields rendered
 * in the catalog and API tables.
 */
function trimCemForDocsPlugin(): Plugin {
  return {
    name: 'trim-acme-ds-cem-for-docs',
    enforce: 'pre',
    transform(code, id) {
      const cleanId = id.split('?')[0] ?? id;
      if (
        !cleanId.endsWith('/custom-elements.json') ||
        (!cleanId.includes('/packages/ui/') &&
          !cleanId.includes('@acme-ds/ui/'))
      ) {
        return null;
      }

      const raw = JSON.parse(code) as {
        modules?: Array<{
          declarations?: Array<Record<string, unknown>>;
        }>;
      };

      const declarations: Array<Record<string, unknown>> = [];
      for (const mod of raw.modules ?? []) {
        for (const decl of mod.declarations ?? []) {
          if (decl['kind'] !== 'class' || typeof decl['tagName'] !== 'string') {
            continue;
          }
          const slim: Record<string, unknown> = {
            kind: decl['kind'],
            name: decl['name'],
            tagName: decl['tagName'],
          };
          if (typeof decl['description'] === 'string') {
            slim['description'] = decl['description'];
          }
          if (Array.isArray(decl['attributes'])) {
            slim['attributes'] = decl['attributes'].map((attr) => ({
              name: attr.name,
              description: attr.description,
              type: attr.type?.text ? { text: attr.type.text } : undefined,
              default: attr.default,
            }));
          }
          if (Array.isArray(decl['members'])) {
            const fields = decl['members']
              .filter((member) => member?.kind === 'field')
              .map((member) => ({
                kind: member.kind,
                name: member.name,
                description: member.description,
                type: member.type?.text
                  ? { text: member.type.text }
                  : undefined,
                default: member.default,
                attribute: member.attribute,
              }));
            if (fields.length > 0) {
              slim['members'] = fields;
            }
          }
          if (Array.isArray(decl['events'])) {
            slim['events'] = decl['events'].map((event) => ({
              name: event.name,
              description: event.description,
              type: event.type?.text ? { text: event.type.text } : undefined,
            }));
          }
          if (Array.isArray(decl['slots'])) {
            slim['slots'] = decl['slots'].map((slot) => ({
              name: slot.name,
              description: slot.description,
            }));
          }
          if (Array.isArray(decl['cssParts'])) {
            slim['cssParts'] = decl['cssParts'].map((part) => ({
              name: part.name,
              description: part.description,
            }));
          }
          if (Array.isArray(decl['cssProperties'])) {
            slim['cssProperties'] = decl['cssProperties'].map((prop) => ({
              name: prop.name,
              description: prop.description,
            }));
          }
          declarations.push(slim);
        }
      }

      return {
        code: JSON.stringify({ modules: [{ declarations }] }),
        map: null,
      };
    },
  };
}

export default defineConfig({
  base: docsBasePath,
  define: {
    __DOCS_VERSION__: JSON.stringify(docsVersion),
    __DOCS_DEFAULT_VERSION__: JSON.stringify(docsVersionsManifest.defaultVersion),
    __DOCS_SITE_BASE_PATH__: JSON.stringify(docsSiteBasePath),
    __DOCS_VERSIONS__: JSON.stringify(docsVersionsManifest.versions),
  },
  build: {
    target: ['es2022'],
    emptyOutDir: true,
  },
  resolve: {
    mainFields: ['module'],
  },
  plugins: [
    trimCemForDocsPlugin(),
    linkUiAngularPlugin(),
    {
      name: 'docs-base-href',
      transformIndexHtml(html) {
        return html.replace(/<base href="[^"]*"\s*\/?>/, `<base href="${docsBasePath}" />`);
      },
    },
    analog({
      ssr: true,
      static: true,
      workspaceRoot: docsRoot,
      prerender: {
        routes: async () => docsPrerenderRoutes(),
      },
    }),
    angular({
      tsconfig: resolve(docsRoot, 'tsconfig.app.json'),
      workspaceRoot: docsRoot,
    }),
    nitro({
      baseURL: docsBasePath,
      routeRules: {
        '/404.html': { ssr: false },
      },
    }),
  ],
});
