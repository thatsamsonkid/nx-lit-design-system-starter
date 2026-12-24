import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsModal } from '@acme-ds/ui/modal';

interface ModalArgs {
  open: boolean;
  size: 'sm' | 'md' | 'lg';
  dismissible: boolean;
  label: string;
}

const meta = {
  title: 'Components/Modal',
  component: 'ds-modal',
  render: (args) => html`
    <ds-modal
      ?open=${Boolean(args.open)}
      size=${args.size ?? 'md'}
      dismissible=${args.dismissible === false ? 'false' : 'true'}
      label=${args.label ?? 'Confirm changes'}
    >
      <h2 slot="header">Confirm changes</h2>
      Save the current settings?
      <ds-button slot="footer" variant="secondary">Cancel</ds-button>
      <ds-button slot="footer">Save</ds-button>
    </ds-modal>
  `,
  args: {
    open: true,
    size: 'md',
    dismissible: true,
    label: 'Confirm changes',
  },
} satisfies Meta<ModalArgs>;

export default meta;
type Story = StoryObj<ModalArgs>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-modal') as DsModal | null;
    if (!host) {
      throw new Error('ds-modal did not render');
    }
    await expect(host.open).toBe(true);
    const dialog = host.shadowRoot?.querySelector('dialog');
    await expect(dialog instanceof HTMLDialogElement && dialog.open).toBe(true);
  },
};

export const Small: Story = {
  args: { size: 'sm' },
};

export const Large: Story = {
  args: { size: 'lg' },
};

export const Required: Story = {
  args: { dismissible: false },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
