import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface CardArgs {
  variant: 'outlined' | 'elevated' | 'subtle';
  padding: 'none' | 'sm' | 'md' | 'lg';
  interactive: boolean;
}

const meta = {
  title: 'Components/Card',
  component: 'ds-card',
  render: (args) => html`
    <ds-card
      variant=${args.variant ?? 'outlined'}
      padding=${args.padding ?? 'md'}
      ?interactive=${Boolean(args.interactive)}
      style="max-width: 24rem;"
    >
      <h2 slot="header">Account</h2>
      Manage your profile and notification settings.
      <ds-button slot="footer">Edit profile</ds-button>
    </ds-card>
  `,
  args: {
    variant: 'outlined',
    padding: 'md',
    interactive: false,
  },
} satisfies Meta<CardArgs>;

export default meta;
type Story = StoryObj<CardArgs>;

export const Outlined: Story = {};

export const Elevated: Story = {
  args: { variant: 'elevated' },
};

export const Subtle: Story = {
  args: { variant: 'subtle' },
};

export const Interactive: Story = {
  args: { interactive: true },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
