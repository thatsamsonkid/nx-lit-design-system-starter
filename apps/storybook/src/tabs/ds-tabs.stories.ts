import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsTabs } from '@acme-ds/ui/tabs';

interface TabsArgs {
  activeTab: string;
  orientation: 'horizontal' | 'vertical';
  activation: 'automatic' | 'manual';
  label: string;
}

const meta = {
  title: 'Components/Tabs',
  component: 'ds-tabs',
  render: (args) => html`
    <ds-tabs
      active-tab=${args.activeTab ?? ''}
      orientation=${args.orientation ?? 'horizontal'}
      activation=${args.activation ?? 'automatic'}
      label=${args.label ?? 'Account'}
      style="min-width: 24rem;"
    >
      <ds-tab slot="tab" name="profile">Profile</ds-tab>
      <ds-tab slot="tab" name="billing">Billing</ds-tab>
      <ds-tab slot="tab" name="team">Team</ds-tab>
      <ds-tab-panel name="profile">Profile details for the signed-in user.</ds-tab-panel>
      <ds-tab-panel name="billing">Billing history and payment methods.</ds-tab-panel>
      <ds-tab-panel name="team">People who can access this workspace.</ds-tab-panel>
    </ds-tabs>
  `,
  args: {
    activeTab: 'profile',
    orientation: 'horizontal',
    activation: 'automatic',
    label: 'Account',
  },
} satisfies Meta<TabsArgs>;

export default meta;
type Story = StoryObj<TabsArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-tabs') as DsTabs | null;
    if (!host) {
      throw new Error('ds-tabs did not render');
    }
    const billing = host.querySelector('ds-tab[name="billing"]');
    if (!(billing instanceof HTMLElement)) {
      throw new Error('billing tab missing');
    }
    await userEvent.click(billing);
    await expect(host.activeTab).toBe('billing');
  },
};

export const Vertical: Story = {
  args: { orientation: 'vertical', activeTab: 'billing' },
};

export const Manual: Story = {
  args: { activation: 'manual' },
};

export const Overflow: Story = {
  render: () => html`
    <ds-tabs label="Overflow" style="width: 16rem; max-width: 16rem;">
      <ds-tab slot="tab" name="profile">Profile details</ds-tab>
      <ds-tab slot="tab" name="billing">Billing history</ds-tab>
      <ds-tab slot="tab" name="team">Team members</ds-tab>
      <ds-tab slot="tab" name="security">Security settings</ds-tab>
      <ds-tab slot="tab" name="notifications">Notification preferences</ds-tab>
      <ds-tab-panel name="profile">Profile details for the signed-in user.</ds-tab-panel>
      <ds-tab-panel name="billing">Billing history and payment methods.</ds-tab-panel>
      <ds-tab-panel name="team">People who can access this workspace.</ds-tab-panel>
      <ds-tab-panel name="security">Password and session controls.</ds-tab-panel>
      <ds-tab-panel name="notifications">Email and push preferences.</ds-tab-panel>
    </ds-tabs>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-tabs') as DsTabs | null;
    if (!host) {
      throw new Error('ds-tabs did not render');
    }
    await host.updateComplete;
    const next = host.shadowRoot?.querySelector('button[aria-label="Next tabs"]');
    await expect(next instanceof HTMLButtonElement && !next.hidden).toBe(true);
  },
};

export const HiddenUntilFound: Story = {
  render: () => html`
    <ds-tabs hidden-until-found label="Account" style="min-width: 24rem;">
      <ds-tab slot="tab" name="profile">Profile</ds-tab>
      <ds-tab slot="tab" name="billing">Billing</ds-tab>
      <ds-tab-panel name="profile">Profile details for the signed-in user.</ds-tab-panel>
      <ds-tab-panel name="billing">Billing history and payment methods.</ds-tab-panel>
    </ds-tabs>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-tabs') as DsTabs | null;
    const billingPanel = canvasElement.querySelector('ds-tab-panel[name="billing"]');
    if (!host || !(billingPanel instanceof HTMLElement)) {
      throw new Error('hidden-until-found tabs did not render');
    }
    await expect(billingPanel.getAttribute('hidden')).toBe('until-found');
    billingPanel.dispatchEvent(new Event('beforematch', { cancelable: true }));
    await host.updateComplete;
    await expect(host.activeTab).toBe('billing');
  },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
