import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface LinkArgs {
  href: string;
  target: '_self' | '_blank' | '_parent' | '_top';
  variant: 'default' | 'subtle' | 'danger';
  size: 'sm' | 'md' | 'lg';
  underline: 'always' | 'hover' | 'none';
  disabled: boolean;
  'default-slot': string;
}

const meta = {
  title: 'Components/Link',
  component: 'ds-link',
  render: (args) => html`
    <ds-link
      href=${args.href ?? '#'}
      target=${args.target ?? '_self'}
      variant=${args.variant ?? 'default'}
      size=${args.size ?? 'md'}
      underline=${args.underline ?? 'always'}
      ?disabled=${Boolean(args.disabled)}
    >
      ${args['default-slot'] ?? 'Link'}
    </ds-link>
  `,
  args: {
    href: '#',
    target: '_self',
    variant: 'default',
    size: 'md',
    underline: 'always',
    disabled: false,
    'default-slot': 'Link',
  },
} satisfies Meta<LinkArgs>;

export default meta;
type Story = StoryObj<LinkArgs>;

export const Default: Story = {
  args: {
    'default-slot': 'Read the docs',
  },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-link');
    if (!(host instanceof HTMLElement)) {
      throw new Error('ds-link did not render');
    }
    const anchor = host.shadowRoot?.querySelector('a');
    if (!(anchor instanceof HTMLAnchorElement)) {
      throw new Error('native anchor missing from shadow root');
    }
    await expect(anchor).toBeVisible();
    await expect(host.textContent?.trim()).toBe('Read the docs');
    await expect(anchor.getAttribute('href')).toBe('#');
  },
};

export const Subtle: Story = {
  args: {
    variant: 'subtle',
    'default-slot': 'Subtle link',
  },
};

export const Danger: Story = {
  args: {
    variant: 'danger',
    'default-slot': 'Danger link',
  },
};

export const Small: Story = {
  args: {
    size: 'sm',
    'default-slot': 'Small link',
  },
};

export const Large: Story = {
  args: {
    size: 'lg',
    'default-slot': 'Large link',
  },
};

export const UnderlineHover: Story = {
  args: {
    underline: 'hover',
    'default-slot': 'Underline on hover',
  },
};

export const UnderlineNone: Story = {
  args: {
    underline: 'none',
    'default-slot': 'No underline',
  },
};

export const WithIcons: Story = {
  render: () => html`
    <ds-link href="#">
      <span slot="icon-start" aria-hidden="true">★</span>
      Link with icons
      <span slot="icon-end" aria-hidden="true">→</span>
    </ds-link>
  `,
};

export const External: Story = {
  args: {
    href: 'https://example.com',
    target: '_blank',
    'default-slot': 'External documentation',
  },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-link');
    const anchor = host?.shadowRoot?.querySelector('a');
    await expect(anchor?.getAttribute('rel')).toBe('noopener noreferrer');
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    href: '#disabled',
    'default-slot': 'Disabled link',
  },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-link');
    const anchor = host?.shadowRoot?.querySelector('a');
    await expect(anchor?.hasAttribute('href')).toBe(false);
    await expect(anchor?.getAttribute('aria-disabled')).toBe('true');
  },
};

export const DarkTheme: Story = {
  args: {
    'default-slot': 'Dark theme link',
  },
  globals: {
    theme: 'dark',
  },
};

export const DarkThemeVariants: Story = {
  render: () => html`
    <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
      <ds-link href="#">Default</ds-link>
      <ds-link href="#" variant="subtle">Subtle</ds-link>
      <ds-link href="#" variant="danger">Danger</ds-link>
      <ds-link href="#" disabled>Disabled</ds-link>
    </div>
  `,
  globals: {
    theme: 'dark',
  },
};
