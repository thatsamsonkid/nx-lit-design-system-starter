import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsSpinner } from '@acme-ds/ui/spinner';

interface SpinnerArgs {
  size: 'xs' | 'sm' | 'md' | 'lg';
  tone: 'current' | 'accent' | 'muted' | 'success' | 'warning' | 'danger';
  label: string;
}

const meta = {
  title: 'Components/Spinner',
  component: 'ds-spinner',
  render: (args) => html`
    <ds-spinner
      size=${args.size ?? 'md'}
      tone=${args.tone ?? 'current'}
      label=${args.label ?? 'Loading'}
    ></ds-spinner>
  `,
  args: {
    size: 'md',
    tone: 'accent',
    label: 'Loading',
  },
  parameters: {
    a11y: {
      test: 'error',
    },
    docs: {
      description: {
        component:
          'Polite loading cue with `role="status"`. The default accessible name is `Loading`. Use `size="xs"` and `tone="current"` inside buttons or inline text.',
      },
    },
  },
} satisfies Meta<SpinnerArgs>;

export default meta;
type Story = StoryObj<SpinnerArgs>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-spinner') as DsSpinner | null;
    if (!host) {
      throw new Error('ds-spinner did not render');
    }
    const status = host.shadowRoot?.querySelector('[role="status"]');
    await expect(status?.textContent).toContain('Loading');
  },
};

export const Sizes: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 1rem;">
      <ds-spinner size="xs" tone="accent"></ds-spinner>
      <ds-spinner size="sm" tone="accent"></ds-spinner>
      <ds-spinner size="md" tone="accent"></ds-spinner>
      <ds-spinner size="lg" tone="accent"></ds-spinner>
    </div>
  `,
};

export const Tones: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 1rem;">
      <ds-spinner tone="current"></ds-spinner>
      <ds-spinner tone="accent"></ds-spinner>
      <ds-spinner tone="muted"></ds-spinner>
      <ds-spinner tone="success"></ds-spinner>
      <ds-spinner tone="warning"></ds-spinner>
      <ds-spinner tone="danger"></ds-spinner>
    </div>
  `,
};

export const InlineInButton: Story = {
  render: () => html`
    <ds-button>
      <ds-spinner size="xs" tone="current" label="Saving"></ds-spinner>
      Saving
    </ds-button>
  `,
};

export const InlineInText: Story = {
  render: () => html`
    <p style="margin: 0; font: inherit;">
      Fetching results
      <ds-spinner size="xs" tone="current" label="Fetching results"></ds-spinner>
    </p>
  `,
};

export const CustomLabel: Story = {
  args: { label: 'Saving changes', tone: 'accent' },
};

export const DarkTheme: Story = {
  args: { tone: 'accent' },
  globals: { theme: 'dark' },
};
