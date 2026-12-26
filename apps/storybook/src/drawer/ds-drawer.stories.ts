import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsDrawer } from '@acme-ds/ui/drawer';

interface DrawerArgs {
  open: boolean;
  placement: 'bottom' | 'end' | 'start';
  dismissible: boolean;
  dialogRole: 'dialog' | 'alertdialog';
  label: string;
}

const meta = {
  title: 'Components/Drawer',
  component: 'ds-drawer',
  render: (args) => html`
    <ds-drawer
      ?open=${Boolean(args.open)}
      placement=${args.placement ?? 'end'}
      dismissible=${args.dismissible === false ? 'false' : 'true'}
      dialog-role=${args.dialogRole ?? 'dialog'}
      label=${args.label ?? 'Filters'}
    >
      <h2 slot="header">Filters</h2>
      Narrow the current results.
      <ds-button slot="footer" variant="secondary">Cancel</ds-button>
      <ds-button slot="footer">Apply</ds-button>
    </ds-drawer>
  `,
  args: {
    open: true,
    placement: 'end',
    dismissible: true,
    dialogRole: 'dialog',
    label: 'Filters',
  },
  parameters: {
    layout: 'fullscreen',
    a11y: {
      test: 'error',
    },
  },
} satisfies Meta<DrawerArgs>;

export default meta;
type Story = StoryObj<DrawerArgs>;

export const End: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-drawer') as DsDrawer | null;
    if (!host) {
      throw new Error('ds-drawer did not render');
    }
    await expect(host.open).toBe(true);
    await expect(host.placement).toBe('end');
    const dialog = host.shadowRoot?.querySelector('dialog');
    await expect(dialog instanceof HTMLDialogElement && dialog.open).toBe(true);
  },
};

export const Start: Story = {
  args: { placement: 'start' },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-drawer') as DsDrawer | null;
    if (!host) {
      throw new Error('ds-drawer did not render');
    }
    await expect(host.placement).toBe('start');
    const dialog = host.shadowRoot?.querySelector('dialog');
    await expect(dialog instanceof HTMLDialogElement && dialog.open).toBe(true);
  },
};

export const Bottom: Story = {
  args: { placement: 'bottom' },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-drawer') as DsDrawer | null;
    if (!host) {
      throw new Error('ds-drawer did not render');
    }
    await expect(host.placement).toBe('bottom');
    const dialog = host.shadowRoot?.querySelector('dialog');
    await expect(dialog instanceof HTMLDialogElement && dialog.open).toBe(true);
  },
};

export const Required: Story = {
  args: { dismissible: false },
};

export const DismissAttempt: Story = {
  args: { dismissible: false, open: true },
  render: () => html`
    <ds-drawer id="story-dismiss-drawer" open dismissible="false" label="Unsaved filters">
      <h2 slot="header">Unsaved filters</h2>
      Escape and backdrop clicks stay blocked and fire
      <code>ds-dismiss-attempt</code>.
      <ds-button slot="footer">Keep editing</ds-button>
    </ds-drawer>
    <pre id="story-dismiss-drawer-log">No dismiss attempts yet.</pre>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('#story-dismiss-drawer') as DsDrawer | null;
    const log = canvasElement.querySelector('#story-dismiss-drawer-log');
    if (!host || !(log instanceof HTMLElement)) {
      throw new Error('dismiss-attempt drawer did not render');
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
    <ds-drawer
      ?open=${Boolean(args.open)}
      placement=${args.placement ?? 'end'}
      dismissible="false"
      dialog-role="alertdialog"
      label=${args.label ?? 'Delete item'}
    >
      <h2 slot="header">Delete item</h2>
      This action cannot be undone.
      <ds-button slot="footer" variant="secondary">Cancel</ds-button>
      <ds-button slot="footer">Delete</ds-button>
    </ds-drawer>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-drawer') as DsDrawer | null;
    if (!host) {
      throw new Error('ds-drawer did not render');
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
