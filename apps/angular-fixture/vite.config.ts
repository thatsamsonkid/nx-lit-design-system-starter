import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';

const fixtureRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: {
    mainFields: ['module'],
  },
  plugins: [
    angular({
      tsconfig: resolve(fixtureRoot, 'tsconfig.app.json'),
      workspaceRoot: fixtureRoot,
    }),
  ],
  build: {
    target: ['es2022'],
    emptyOutDir: true,
  },
});
