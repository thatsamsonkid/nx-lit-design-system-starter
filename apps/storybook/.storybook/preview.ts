import type { Preview } from '@storybook/web-components-vite';

import '@acme-ds/tokens/tokens.css';
import '@acme-ds/ui/button/define';
import '@acme-ds/ui/link/define';
import '@acme-ds/ui/badge/define';
import '@acme-ds/ui/text-input/define';
import '@acme-ds/ui/textarea/define';
import '@acme-ds/ui/checkbox/define';
import '@acme-ds/ui/switch/define';
import '@acme-ds/ui/alert/define';
import '@acme-ds/ui/card/define';
import '@acme-ds/ui/radio-group/define';
import '@acme-ds/ui/progress/define';
import '@acme-ds/ui/spinner/define';
import '@acme-ds/ui/counter/define';
import '@acme-ds/ui/accordion/define';
import '@acme-ds/ui/list/define';
import '@acme-ds/ui/tabs/define';
import '@acme-ds/ui/modal/define';
import '@acme-ds/ui/drawer/define';
import '@acme-ds/ui/tooltip/define';
import '@acme-ds/ui/select/define';
import '@acme-ds/ui/date-picker/define';
import '@acme-ds/ui/calendar/define';
import '@acme-ds/ui/pagination/define';
import '@acme-ds/ui/sidebar/define';
import '@acme-ds/ui/carousel/define';
import '@acme-ds/ui/data-table/define';
import './preview.css';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    a11y: {
      test: 'error',
    },
    layout: 'centered',
  },
  globalTypes: {
    theme: {
      description: 'Color theme for design tokens',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals['theme'] === 'dark' ? 'dark' : 'light';
      const root = document.documentElement;
      root.setAttribute('data-theme', theme);
      root.style.background = 'var(--ds-color-bg)';
      root.style.color = 'var(--ds-color-fg)';
      document.body.style.background = 'var(--ds-color-bg)';
      document.body.style.color = 'var(--ds-color-fg)';
      return Story();
    },
  ],
};

export default preview;
