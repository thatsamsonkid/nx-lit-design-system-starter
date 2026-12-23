import { defineMain } from '@storybook/web-components-vite/node';

export default defineMain({
  stories: ['../src/**/*.stories.ts'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  framework: {
    name: '@storybook/web-components-vite',
    options: {
      customElementsManifest: '../../../packages/ui/custom-elements.json',
    },
  },
});
