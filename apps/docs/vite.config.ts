import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import nitro from '@analogjs/vite-plugin-nitro';
import { JavaScriptTransformer } from '@angular/build/private';
import { needsLinking } from '@angular/compiler-cli/linker';
import { defineConfig, type Plugin } from 'vite';
import { normalizeDocsBasePath } from './src/docs-base-path.ts';
import { docsPrerenderRoutes } from './src/docs-routes.ts';

const docsRoot = fileURLToPath(new URL('.', import.meta.url));

const docsBasePath = normalizeDocsBasePath(process.env['DOCS_BASE_PATH']);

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

export default defineConfig({
  base: docsBasePath,
  build: {
    target: ['es2022'],
    emptyOutDir: true,
  },
  resolve: {
    mainFields: ['module'],
  },
  plugins: [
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
