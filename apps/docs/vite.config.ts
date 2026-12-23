import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import nitro from '@analogjs/vite-plugin-nitro';
import { defineConfig } from 'vite';
import { normalizeDocsBasePath } from './src/docs-base-path.ts';

const docsRoot = fileURLToPath(new URL('.', import.meta.url));

const docsBasePath = normalizeDocsBasePath(process.env['DOCS_BASE_PATH']);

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
        routes: async () => [
          '/',
          '/tokens',
          '/components/ds-button',
          '/components/ds-link',
          '/components/ds-badge',
          '/404.html',
        ],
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
