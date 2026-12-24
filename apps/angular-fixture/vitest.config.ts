import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import angular from '@analogjs/vite-plugin-angular';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const fixtureRoot = fileURLToPath(new URL('.', import.meta.url));

const angularPlugin = angular({
  tsconfig: resolve(fixtureRoot, 'tsconfig.app.json'),
  workspaceRoot: fixtureRoot,
  jit: true,
});

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [angularPlugin],
        resolve: {
          mainFields: ['module'],
        },
        optimizeDeps: {
          include: ['@angular/compiler'],
        },
        test: {
          name: 'browser',
          include: ['src/**/*.browser.test.ts'],
          setupFiles: ['src/test/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        plugins: [angularPlugin],
        resolve: {
          mainFields: ['module'],
        },
        test: {
          name: 'node',
          include: ['src/**/*.node.test.ts'],
          environment: 'node',
          setupFiles: ['src/test/setup.ts'],
        },
      },
    ],
  },
});
