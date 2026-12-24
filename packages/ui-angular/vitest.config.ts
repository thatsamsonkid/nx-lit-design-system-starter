import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'node',
    include: ['src/**/*.node.test.ts'],
    environment: 'node',
    setupFiles: ['src/test/node-setup.ts'],
  },
});
