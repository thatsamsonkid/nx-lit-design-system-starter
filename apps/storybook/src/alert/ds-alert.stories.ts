import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface AlertArgs {
  variant: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
  dismissible: boolean;
  announce: 'auto' | 'polite' | 'assertive' | 'off';
  'default-slot': string;
}

const meta = {
  title: 'Components/Alert',
  component: 'ds-alert',
  render: (args) => html`
    <ds-alert
      variant=${args.variant ?? 'info'}
      announce=${args.announce ?? 'auto'}
      ?dismissible=${Boolean(args.dismissible)}
    >
      ${args['default-slot'] ?? 'Alert message'}
    </ds-alert>
  `,
  args: {
    variant: 'info',
    dismissible: false,
    announce: 'auto',
    'default-slot': 'Alert message',
  },
} satisfies Meta<AlertArgs>;

export default meta;
type Story = StoryObj<AlertArgs>;

export const Info: Story = {
  args: { variant: 'info', 'default-slot': 'A new version is available.' },
};

export const Success: Story = {
  args: { variant: 'success', 'default-slot': 'Profile saved.' },
};

export const Warning: Story = {
  args: { variant: 'warning', 'default-slot': 'Your session expires soon.' },
};

export const Danger: Story = {
  args: { variant: 'danger', 'default-slot': 'Payment could not be processed.' },
};

export const Neutral: Story = {
  args: { variant: 'neutral', announce: 'off', 'default-slot': 'Static page notice.' },
};

export const Dismissible: Story = {
  args: {
    dismissible: true,
    'default-slot': 'You can dismiss this alert.',
  },
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-alert');
    if (!(host instanceof HTMLElement)) {
      throw new Error('ds-alert did not render');
    }
    const button = host.shadowRoot?.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('dismiss button missing');
    }
    await userEvent.click(button);
    await expect(host.getAttribute('open')).toBe('false');
  },
};

export const DarkTheme: Story = {
  args: { variant: 'info', 'default-slot': 'Dark theme alert' },
  globals: { theme: 'dark' },
};
