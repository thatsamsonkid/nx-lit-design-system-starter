import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsSelect } from '@acme-ds/ui/select';

interface SelectArgs {
  value: string;
  placeholder: string;
  size: 'sm' | 'md' | 'lg';
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

const meta = {
  title: 'Components/Select',
  component: 'ds-select',
  render: (args) => html`
    <ds-select
      name="fruit"
      value=${args.value ?? ''}
      placeholder=${args.placeholder ?? 'Choose a fruit'}
      size=${args.size ?? 'md'}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    >
      <span slot="label">Fruit</span>
      <ds-option value="apple">Apple</ds-option>
      <ds-option value="pear">Pear</ds-option>
      <ds-option value="plum">Plum</ds-option>
    </ds-select>
  `,
  args: {
    value: 'apple',
    placeholder: 'Choose a fruit',
    size: 'md',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
} satisfies Meta<SelectArgs>;

export default meta;
type Story = StoryObj<SelectArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-select') as DsSelect | null;
    if (!host) {
      throw new Error('ds-select did not render');
    }
    const trigger = host.shadowRoot?.querySelector('[part="trigger"]');
    if (!(trigger instanceof HTMLElement)) {
      throw new Error('combobox trigger missing');
    }
    await userEvent.click(trigger);
    await expect(host.open).toBe(true);
    const pear = host.querySelector('ds-option[value="pear"]');
    if (!(pear instanceof HTMLElement)) {
      throw new Error('pear option missing');
    }
    await userEvent.click(pear);
    await expect(host.value).toBe('pear');
    await expect(host.open).toBe(false);
  },
};

export const Placeholder: Story = {
  args: { value: '' },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Readonly: Story = {
  args: { readonly: true, value: 'apple' },
};

export const Required: Story = {
  args: { required: true, value: '' },
};

export const Invalid: Story = {
  args: { invalid: true, value: '' },
  render: (args) => html`
    <ds-select
      name="fruit"
      value=${args.value ?? ''}
      placeholder="Choose a fruit"
      ?invalid=${Boolean(args.invalid)}
    >
      <span slot="label">Fruit</span>
      <span slot="error">Select a fruit to continue.</span>
      <ds-option value="apple">Apple</ds-option>
      <ds-option value="pear">Pear</ds-option>
    </ds-select>
  `,
};

export const DarkTheme: Story = {
  args: { value: 'plum' },
  globals: { theme: 'dark' },
};
