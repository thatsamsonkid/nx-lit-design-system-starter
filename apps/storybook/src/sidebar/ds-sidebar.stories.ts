import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsSidebar } from '@acme-ds/ui/sidebar';

interface SidebarArgs {
  mode: 'rail' | 'drawer';
  side: 'start' | 'end';
  open: boolean;
  collapsible: boolean;
  collapsed: boolean;
  dismissible: boolean;
  label: string;
}

const navItems = html`
  <strong slot="header">Acme</strong>
  <a href="#overview">Overview</a>
  <a href="#tokens">Tokens</a>
  <a href="#components">Components</a>
  <button slot="footer" type="button">Sign out</button>
`;

const meta = {
  title: 'Components/Sidebar',
  component: 'ds-sidebar',
  render: (args) => html`
    <div style="min-height: 100vh; display: flex; background: var(--ds-color-bg);">
      <ds-sidebar
        mode=${args.mode ?? 'rail'}
        side=${args.side ?? 'start'}
        label=${args.label ?? 'Sidebar navigation'}
        dismissible=${args.dismissible === false ? 'false' : 'true'}
        ?open=${Boolean(args.open)}
        ?collapsible=${Boolean(args.collapsible)}
        ?collapsed=${Boolean(args.collapsed)}
      >
        ${navItems}
      </ds-sidebar>
    </div>
  `,
  args: {
    mode: 'rail',
    side: 'start',
    open: false,
    collapsible: true,
    collapsed: false,
    dismissible: true,
    label: 'Sidebar navigation',
  },
  parameters: {
    layout: 'fullscreen',
    a11y: {
      test: 'error',
    },
    docs: {
      description: {
        component:
          'Navigation landmark with a persistent collapsible rail and a modal drawer. Hosts own breakpoint switching. `ds-open-change` and `ds-collapse-change` report state.',
      },
    },
  },
} satisfies Meta<SidebarArgs>;

export default meta;
type Story = StoryObj<SidebarArgs>;

export const Rail: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-sidebar') as DsSidebar | null;
    if (!host) {
      throw new Error('ds-sidebar did not render');
    }
    await expect(host.mode).toBe('rail');
    await expect(host.shadowRoot?.querySelector('nav')?.getAttribute('aria-label')).toBe(
      'Sidebar navigation',
    );
  },
};

export const CollapsedRail: Story = {
  args: { collapsed: true, collapsible: true },
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-sidebar') as DsSidebar | null;
    if (!host) {
      throw new Error('ds-sidebar did not render');
    }
    await expect(host.collapsed).toBe(true);
    const toggle = host.shadowRoot?.querySelector('[part="toggle-button"]');
    if (!(toggle instanceof HTMLButtonElement)) {
      throw new Error('toggle button missing');
    }
    await expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(toggle);
    await expect(host.collapsed).toBe(false);
  },
};

export const EndSide: Story = {
  args: { side: 'end' },
};

export const Drawer: Story = {
  args: { mode: 'drawer', open: true, collapsible: false },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-sidebar') as DsSidebar | null;
    if (!host) {
      throw new Error('ds-sidebar did not render');
    }
    await expect(host.mode).toBe('drawer');
    await expect(host.open).toBe(true);
    const dialog = host.shadowRoot?.querySelector('dialog');
    await expect(dialog instanceof HTMLDialogElement && dialog.open).toBe(true);
  },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
