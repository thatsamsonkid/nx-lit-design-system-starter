import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsRadioGroup } from '@acme-ds/ui/radio-group';

interface RadioGroupArgs {
  value: string;
  orientation: 'vertical' | 'horizontal';
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

const meta = {
  title: 'Components/RadioGroup',
  component: 'ds-radio-group',
  render: (args) => html`
    <ds-radio-group
      name="plan"
      value=${args.value ?? ''}
      orientation=${args.orientation ?? 'vertical'}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    >
      <span slot="label">Plan</span>
      <ds-radio value="starter">Starter</ds-radio>
      <ds-radio value="pro">Pro</ds-radio>
      <ds-radio value="team">Team</ds-radio>
    </ds-radio-group>
  `,
  args: {
    value: 'starter',
    orientation: 'vertical',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
} satisfies Meta<RadioGroupArgs>;

export default meta;
type Story = StoryObj<RadioGroupArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-radio-group') as DsRadioGroup | null;
    if (!host) {
      throw new Error('ds-radio-group did not render');
    }
    const radios = host.querySelectorAll('ds-radio');
    await expect(radios.length).toBe(3);
    const pro = radios[1];
    if (!(pro instanceof HTMLElement)) {
      throw new Error('second radio missing');
    }
    await userEvent.click(pro);
    await expect(host.value).toBe('pro');
  },
};

export const Horizontal: Story = {
  args: { orientation: 'horizontal', value: 'pro' },
};

export const Disabled: Story = {
  args: { disabled: true, value: 'starter' },
};

export const Readonly: Story = {
  args: { readonly: true, value: 'starter' },
};

export const Required: Story = {
  args: { required: true, value: '' },
};

export const Invalid: Story = {
  args: { invalid: true, value: '' },
  render: (args) => html`
    <ds-radio-group
      name="plan"
      value=${args.value ?? ''}
      ?invalid=${Boolean(args.invalid)}
    >
      <span slot="label">Plan</span>
      <span slot="error">Select a plan to continue.</span>
      <ds-radio value="starter">Starter</ds-radio>
      <ds-radio value="pro">Pro</ds-radio>
    </ds-radio-group>
  `,
};

export const DarkTheme: Story = {
  args: { value: 'team' },
  globals: { theme: 'dark' },
};
