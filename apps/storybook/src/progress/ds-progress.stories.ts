import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsProgress } from '@acme-ds/ui/progress';

interface ProgressArgs {
  value: number | undefined;
  min: number;
  max: number;
  indeterminate: boolean;
  variant: 'bar' | 'ring';
  size: 'sm' | 'md' | 'lg';
  tone: 'accent' | 'success' | 'warning' | 'danger';
  label: string;
  showValue: boolean;
}

const meta = {
  title: 'Components/Progress',
  component: 'ds-progress',
  render: (args) => html`
    <ds-progress
      min=${args.min ?? 0}
      max=${args.max ?? 100}
      variant=${args.variant ?? 'bar'}
      size=${args.size ?? 'md'}
      tone=${args.tone ?? 'accent'}
      ?indeterminate=${Boolean(args.indeterminate)}
      ?show-value=${Boolean(args.showValue)}
      value=${args.value ?? ''}
    >
      <span slot="label">${args.label ?? 'Upload progress'}</span>
    </ds-progress>
  `,
  args: {
    value: 42,
    min: 0,
    max: 100,
    indeterminate: false,
    variant: 'bar',
    size: 'md',
    tone: 'accent',
    label: 'Upload progress',
    showValue: true,
  },
  parameters: {
    docs: {
      description: {
        component:
          'Unlabeled progress bars fail axe-core. Provide the `label` slot or the `label` property so the progressbar has an accessible name.',
      },
    },
  },
} satisfies Meta<ProgressArgs>;

export default meta;
type Story = StoryObj<ProgressArgs>;

export const Determinate: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-progress') as DsProgress | null;
    if (!host) {
      throw new Error('ds-progress did not render');
    }
    const bar = host.shadowRoot?.querySelector('[role="progressbar"]');
    await expect(bar?.getAttribute('aria-valuenow')).toBe('42');
    await expect(host.shadowRoot?.querySelector('[part="value"]')?.textContent?.trim()).toBe(
      '42%',
    );
  },
};

export const Indeterminate: Story = {
  args: { value: undefined, indeterminate: true, showValue: false, label: 'Loading' },
};

export const Ring: Story = {
  args: { variant: 'ring', value: 70, label: 'Storage used' },
};

export const Success: Story = {
  args: { tone: 'success', value: 100, label: 'Complete' },
};

export const Warning: Story = {
  args: { tone: 'warning', value: 80, label: 'Quota' },
};

export const Danger: Story = {
  args: { tone: 'danger', value: 95, label: 'Disk usage' },
};

export const WithLabelSlot: Story = {
  render: () => html`
    <ds-progress value="64" show-value>
      <span slot="label">Uploading files</span>
    </ds-progress>
  `,
};

export const DarkTheme: Story = {
  args: { value: 55, label: 'Dark theme progress' },
  globals: { theme: 'dark' },
};
