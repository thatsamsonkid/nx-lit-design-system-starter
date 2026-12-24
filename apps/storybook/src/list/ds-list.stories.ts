import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ListArgs {
  variant: 'plain' | 'divided' | 'bordered';
  density: 'compact' | 'comfortable';
  ordered: boolean;
}

const meta = {
  title: 'Components/List',
  component: 'ds-list',
  render: (args) => html`
    <ds-list
      variant=${args.variant ?? 'plain'}
      density=${args.density ?? 'comfortable'}
      ?ordered=${Boolean(args.ordered)}
      style="min-width: 20rem;"
    >
      <ds-list-item>
        <span slot="leading">●</span>
        Inbox
        <span slot="description">Primary mailbox</span>
        <span slot="trailing">12</span>
      </ds-list-item>
      <ds-list-item href="#sent">Sent</ds-list-item>
      <ds-list-item interactive>Archive</ds-list-item>
    </ds-list>
  `,
  args: {
    variant: 'divided',
    density: 'comfortable',
    ordered: false,
  },
} satisfies Meta<ListArgs>;

export default meta;
type Story = StoryObj<ListArgs>;

export const Divided: Story = {};

export const Bordered: Story = {
  args: { variant: 'bordered' },
};

export const Ordered: Story = {
  args: { ordered: true, variant: 'plain' },
};

export const Compact: Story = {
  args: { density: 'compact' },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
