import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface BadgeArgs {
  variant: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
  size: 'sm' | 'md';
  pill: boolean;
  subtle: boolean;
  'default-slot': string;
}

const variants = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'] as const;

const meta = {
  title: 'Components/Badge',
  component: 'ds-badge',
  render: (args) => html`
    <ds-badge
      variant=${args.variant ?? 'neutral'}
      size=${args.size ?? 'md'}
      ?pill=${Boolean(args.pill)}
      subtle=${args.subtle === false ? 'false' : 'true'}
    >
      ${args['default-slot'] ?? 'Badge'}
    </ds-badge>
  `,
  args: {
    variant: 'neutral',
    size: 'md',
    pill: false,
    subtle: true,
    'default-slot': 'Badge',
  },
} satisfies Meta<BadgeArgs>;

export default meta;
type Story = StoryObj<BadgeArgs>;

export const Neutral: Story = {
  args: {
    'default-slot': 'Neutral',
  },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-badge');
    if (!(host instanceof HTMLElement)) {
      throw new Error('ds-badge did not render');
    }
    await expect(host.textContent?.trim()).toBe('Neutral');
    await expect(host.shadowRoot?.querySelector('[part="base"]')).toBeTruthy();
  },
};

export const Accent: Story = {
  args: { variant: 'accent', 'default-slot': 'Accent' },
};

export const Success: Story = {
  args: { variant: 'success', 'default-slot': 'Success' },
};

export const Warning: Story = {
  args: { variant: 'warning', 'default-slot': 'Warning' },
};

export const Danger: Story = {
  args: { variant: 'danger', 'default-slot': 'Danger' },
};

export const Info: Story = {
  args: { variant: 'info', 'default-slot': 'Info' },
};

export const Solid: Story = {
  args: { variant: 'accent', subtle: false, 'default-slot': 'Solid accent' },
};

export const Small: Story = {
  args: { size: 'sm', 'default-slot': 'Small' },
};

export const Pill: Story = {
  args: { pill: true, variant: 'success', 'default-slot': 'Pill' },
};

export const WithIcon: Story = {
  render: () => html`
    <ds-badge variant="success">
      <span slot="icon-start" aria-hidden="true">●</span>
      Ready
    </ds-badge>
  `,
};

export const AllTreatments: Story = {
  render: () => html`
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
      ${variants.map(
        (variant) => html`
          <ds-badge variant=${variant}>${variant} subtle</ds-badge>
          <ds-badge variant=${variant} subtle="false">${variant} solid</ds-badge>
        `,
      )}
    </div>
  `,
};

export const DarkTheme: Story = {
  args: {
    variant: 'warning',
    'default-slot': 'Dark theme',
  },
  globals: {
    theme: 'dark',
  },
};

export const DarkThemeAllTreatments: Story = {
  render: () => html`
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
      ${variants.map(
        (variant) => html`
          <ds-badge variant=${variant}>${variant} subtle</ds-badge>
          <ds-badge variant=${variant} subtle="false">${variant} solid</ds-badge>
        `,
      )}
    </div>
  `,
  globals: {
    theme: 'dark',
  },
};
