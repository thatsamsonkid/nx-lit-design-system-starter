import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsTooltip } from '@acme-ds/ui/tooltip';

interface TooltipArgs {
  content: string;
  placement: 'top' | 'bottom' | 'start' | 'end';
  disabled: boolean;
}

const meta = {
  title: 'Components/Tooltip',
  component: 'ds-tooltip',
  render: (args) => html`
    <ds-tooltip
      content=${args.content ?? 'Saves the current form'}
      placement=${args.placement ?? 'top'}
      ?disabled=${Boolean(args.disabled)}
    >
      <ds-button>Save</ds-button>
    </ds-tooltip>
  `,
  args: {
    content: 'Saves the current form',
    placement: 'top',
    disabled: false,
  },
} satisfies Meta<TooltipArgs>;

export default meta;
type Story = StoryObj<TooltipArgs>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-tooltip') as DsTooltip | null;
    if (!host) {
      throw new Error('ds-tooltip did not render');
    }
    host.show();
    await expect(host.open).toBe(true);
  },
};

export const Bottom: Story = {
  args: { placement: 'bottom' },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-tooltip') as DsTooltip | null;
    host?.show();
    await expect(host?.open).toBe(true);
  },
};
