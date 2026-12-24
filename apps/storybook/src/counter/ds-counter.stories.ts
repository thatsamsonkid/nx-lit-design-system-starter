import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsCounter } from '@acme-ds/ui/counter';

interface CounterArgs {
  value: number;
  min: number;
  max: number;
  step: number;
  size: 'sm' | 'md';
  disabled: boolean;
  readonly: boolean;
}

const meta = {
  title: 'Components/Counter',
  component: 'ds-counter',
  render: (args) => html`
    <ds-counter
      label="Quantity"
      value=${args.value ?? 0}
      min=${args.min ?? 0}
      max=${args.max ?? 10}
      step=${args.step ?? 1}
      size=${args.size ?? 'md'}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
    ></ds-counter>
  `,
  args: {
    value: 2,
    min: 0,
    max: 10,
    step: 1,
    size: 'md',
    disabled: false,
    readonly: false,
  },
} satisfies Meta<CounterArgs>;

export default meta;
type Story = StoryObj<CounterArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-counter') as DsCounter | null;
    if (!host) {
      throw new Error('ds-counter did not render');
    }
    const increment = host.shadowRoot?.querySelector('[part="increment"]');
    if (!(increment instanceof HTMLButtonElement)) {
      throw new Error('increment button missing');
    }
    await userEvent.click(increment);
    await expect(host.value).toBe(3);
  },
};

export const Small: Story = {
  args: { size: 'sm' },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Readonly: Story = {
  args: { readonly: true },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};
