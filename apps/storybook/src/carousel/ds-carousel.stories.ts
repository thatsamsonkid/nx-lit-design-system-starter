import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsCarousel } from '@acme-ds/ui/carousel';

interface CarouselArgs {
  activeIndex: number;
  loop: boolean;
  label: string;
  showControls: boolean;
  showIndicators: boolean;
  showCounter: boolean;
}

const slides = html`
  <div style="min-height: 8rem; padding: 1rem; background: var(--ds-color-bg);">
    <h3 style="margin: 0;">Slide 1</h3>
    <p style="margin: 0.5rem 0 0;">First featured panel.</p>
  </div>
  <div style="min-height: 8rem; padding: 1rem; background: var(--ds-color-bg);">
    <h3 style="margin: 0;">Slide 2</h3>
    <p style="margin: 0.5rem 0 0;">Second featured panel.</p>
  </div>
  <div style="min-height: 8rem; padding: 1rem; background: var(--ds-color-bg);">
    <h3 style="margin: 0;">Slide 3</h3>
    <p style="margin: 0.5rem 0 0;">Third featured panel.</p>
  </div>
`;

const meta = {
  title: 'Components/Carousel',
  component: 'ds-carousel',
  render: (args) => html`
    <ds-carousel
      style="width: min(36rem, 100%);"
      active-index=${args.activeIndex ?? 0}
      label=${args.label ?? 'Carousel'}
      show-controls=${args.showControls === false ? 'false' : 'true'}
      show-indicators=${args.showIndicators === false ? 'false' : 'true'}
      ?loop=${Boolean(args.loop)}
      ?show-counter=${Boolean(args.showCounter)}
    >
      ${slides}
    </ds-carousel>
  `,
  args: {
    activeIndex: 0,
    loop: false,
    label: 'Carousel',
    showControls: true,
    showIndicators: true,
    showCounter: false,
  },
  parameters: {
    a11y: {
      test: 'error',
    },
    docs: {
      description: {
        component:
          'Horizontally snapped carousel with WAI-ARIA region semantics, keyboard navigation, optional indicators, and a typed `ds-slide-change` event. Manual navigation only; no autoplay.',
      },
    },
  },
} satisfies Meta<CarouselArgs>;

export default meta;
type Story = StoryObj<CarouselArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-carousel') as DsCarousel | null;
    if (!host) {
      throw new Error('ds-carousel did not render');
    }
    await expect(host.activeIndex).toBe(0);
    const next = host.shadowRoot?.querySelector('[part="next-button"]');
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('next button missing');
    }
    await userEvent.click(next);
    await expect(host.activeIndex).toBe(1);

    const prev = host.shadowRoot?.querySelector('[part="prev-button"]');
    if (!(prev instanceof HTMLButtonElement)) {
      throw new Error('previous button missing');
    }
    await userEvent.click(prev);
    await expect(host.activeIndex).toBe(0);

    const indicator = host.shadowRoot?.querySelectorAll('[part="indicator"]')[2];
    if (!(indicator instanceof HTMLButtonElement)) {
      throw new Error('indicator missing');
    }
    await userEvent.click(indicator);
    await expect(host.activeIndex).toBe(2);

    const scroller = host.shadowRoot?.querySelector('[part="track"]');
    if (!(scroller instanceof HTMLElement)) {
      throw new Error('track missing');
    }
    scroller.focus();
    await userEvent.keyboard('{Home}');
    await expect(host.activeIndex).toBe(0);
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.activeIndex).toBe(1);
  },
};

export const Loop: Story = {
  args: { loop: true, activeIndex: 2 },
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-carousel') as DsCarousel | null;
    if (!host) {
      throw new Error('ds-carousel did not render');
    }
    const next = host.shadowRoot?.querySelector('[part="next-button"]');
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('next button missing');
    }
    await userEvent.click(next);
    await expect(host.activeIndex).toBe(0);
  },
};

export const Counter: Story = {
  args: { showCounter: true, activeIndex: 1 },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-carousel') as DsCarousel | null;
    if (!host) {
      throw new Error('ds-carousel did not render');
    }
    await expect(host.shadowRoot?.querySelector('[part="counter"]')?.textContent?.trim()).toBe(
      '2 / 3',
    );
  },
};

export const Minimal: Story = {
  args: { showControls: false, showIndicators: false, showCounter: true },
};

export const HiddenControls: Story = {
  args: { showControls: false, showIndicators: false },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
