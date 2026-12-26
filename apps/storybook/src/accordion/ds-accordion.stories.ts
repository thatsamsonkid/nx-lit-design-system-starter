import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsAccordionItem } from '@acme-ds/ui/accordion';

interface AccordionArgs {
  multiple: boolean;
  headingLevel: 2 | 3 | 4 | 5 | 6;
}

const meta = {
  title: 'Components/Accordion',
  component: 'ds-accordion',
  render: (args) => html`
    <ds-accordion
      ?multiple=${Boolean(args.multiple)}
      heading-level=${args.headingLevel ?? 3}
      style="min-width: 20rem;"
    >
      <ds-accordion-item heading="Shipping" open>
        Ships in 2–3 business days.
      </ds-accordion-item>
      <ds-accordion-item heading="Returns">
        Returns accepted within 30 days.
      </ds-accordion-item>
      <ds-accordion-item heading="Support">
        Contact support from the help center.
      </ds-accordion-item>
    </ds-accordion>
  `,
  args: {
    multiple: false,
    headingLevel: 3,
  },
} satisfies Meta<AccordionArgs>;

export default meta;
type Story = StoryObj<AccordionArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const items = canvasElement.querySelectorAll('ds-accordion-item');
    const second = items[1] as DsAccordionItem | undefined;
    if (!second) {
      throw new Error('second accordion item missing');
    }
    const trigger = second.shadowRoot?.querySelector('[part="trigger"]');
    if (!(trigger instanceof HTMLButtonElement)) {
      throw new Error('accordion trigger missing');
    }
    await userEvent.click(trigger);
    await expect(second.open).toBe(true);
    await expect((items[0] as DsAccordionItem).open).toBe(false);
  },
};

export const Multiple: Story = {
  args: { multiple: true },
};

export const HiddenUntilFound: Story = {
  render: () => html`
    <ds-accordion hidden-until-found style="min-width: 20rem;">
      <ds-accordion-item heading="Shipping" open>
        Ships in 2–3 business days.
      </ds-accordion-item>
      <ds-accordion-item heading="Returns">
        Returns accepted within 30 days. Search for “return window”.
      </ds-accordion-item>
    </ds-accordion>
  `,
  play: async ({ canvasElement }) => {
    const items = canvasElement.querySelectorAll('ds-accordion-item');
    const second = items[1] as DsAccordionItem | undefined;
    if (!second) {
      throw new Error('second accordion item missing');
    }
    const region = second.shadowRoot?.querySelector('[part="panel"]');
    if (!(region instanceof HTMLElement)) {
      throw new Error('accordion panel missing');
    }
    await expect(region.getAttribute('hidden')).toBe('until-found');
    region.dispatchEvent(new Event('beforematch', { cancelable: true }));
    await second.updateComplete;
    await expect(second.open).toBe(true);
  },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
