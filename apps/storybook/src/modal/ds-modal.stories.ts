import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsModal } from '@acme-ds/ui/modal';

interface ModalArgs {
  open: boolean;
  size: 'sm' | 'md' | 'lg';
  dismissible: boolean;
  dialogRole: 'dialog' | 'alertdialog';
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
      dialog-role=${args.dialogRole ?? 'dialog'}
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
    dialogRole: 'dialog',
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

export const DismissAttempt: Story = {
  args: { dismissible: false, open: true },
  render: () => html`
    <ds-modal id="story-dismiss-modal" open dismissible="false" label="Unsaved changes">
      <h2 slot="header">Unsaved changes</h2>
      Escape and backdrop clicks stay blocked and fire
      <code>ds-dismiss-attempt</code>.
      <ds-button slot="footer">Keep editing</ds-button>
    </ds-modal>
    <pre id="story-dismiss-modal-log">No dismiss attempts yet.</pre>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('#story-dismiss-modal') as DsModal | null;
    const log = canvasElement.querySelector('#story-dismiss-modal-log');
    if (!host || !(log instanceof HTMLElement)) {
      throw new Error('dismiss-attempt modal did not render');
    }
    host.addEventListener('ds-dismiss-attempt', (event) => {
      const detail = (event as CustomEvent<{ source: string }>).detail;
      log.textContent = `ds-dismiss-attempt source=${detail.source}`;
    });
    await userEvent.keyboard('{Escape}');
    await expect(host.open).toBe(true);
    await expect(log.textContent).toContain('escape');
  },
};

export const AlertConfirmation: Story = {
  args: {
    open: true,
    dismissible: false,
    dialogRole: 'alertdialog',
    label: 'Delete item',
  },
  render: (args) => html`
    <ds-modal
      ?open=${Boolean(args.open)}
      size=${args.size ?? 'md'}
      dismissible="false"
      dialog-role="alertdialog"
      label=${args.label ?? 'Delete item'}
    >
      <h2 slot="header">Delete item</h2>
      This action cannot be undone.
      <ds-button slot="footer" variant="secondary">Cancel</ds-button>
      <ds-button slot="footer">Delete</ds-button>
    </ds-modal>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-modal') as DsModal | null;
    if (!host) {
      throw new Error('ds-modal did not render');
    }
    await expect(host.open).toBe(true);
    await expect(host.dialogRole).toBe('alertdialog');
    await expect(host.dismissible).toBe(false);

    const dialog = host.shadowRoot?.querySelector('dialog');
    if (!(dialog instanceof HTMLDialogElement)) {
      throw new Error('native dialog missing');
    }
    await expect(dialog.open).toBe(true);
    await expect(dialog.getAttribute('role')).toBe('alertdialog');
    const body = host.shadowRoot?.querySelector('[part="body"]');
    await expect(dialog.getAttribute('aria-describedby')).toBe(body?.id);

    const closeButton = host.shadowRoot?.querySelector('[part="close-button"]');
    await expect(closeButton?.hasAttribute('hidden')).toBe(true);

    await userEvent.keyboard('{Escape}');
    await expect(host.open).toBe(true);

    host.close('deleted');
    await expect(host.open).toBe(false);
    host.open = true;
    await expect(host.open).toBe(true);
  },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
