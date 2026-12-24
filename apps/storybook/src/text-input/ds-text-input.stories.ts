import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface TextInputArgs {
  label: string;
  value: string;
  placeholder: string;
  type: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number';
  size: 'sm' | 'md' | 'lg';
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

const meta = {
  title: 'Components/Text Input',
  component: 'ds-text-input',
  render: (args) => html`
    <ds-text-input
      label=${args.label ?? 'Email'}
      value=${args.value ?? ''}
      placeholder=${args.placeholder ?? ''}
      type=${args.type ?? 'text'}
      size=${args.size ?? 'md'}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    ></ds-text-input>
  `,
  args: {
    label: 'Email',
    value: '',
    placeholder: 'name@example.com',
    type: 'email',
    size: 'md',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
} satisfies Meta<TextInputArgs>;

export default meta;
type Story = StoryObj<TextInputArgs>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-text-input');
    if (!(host instanceof HTMLElement)) {
      throw new Error('ds-text-input did not render');
    }
    const input = host.shadowRoot?.querySelector('input');
    await expect(input).toBeVisible();
    await expect(host.shadowRoot?.querySelector('label')?.getAttribute('for')).toBe(input?.id);
  },
};

export const WithHelp: Story = {
  render: () => html`
    <ds-text-input label="Username" placeholder="ada">
      <span slot="help">Use 3–16 characters.</span>
    </ds-text-input>
  `,
};

export const Invalid: Story = {
  args: {
    invalid: true,
    value: 'not-an-email',
  },
  render: (args) => html`
    <ds-text-input
      label=${args.label ?? 'Email'}
      value=${args.value ?? ''}
      type="email"
      ?invalid=${true}
      error-message="Enter a valid email address."
    ></ds-text-input>
  `,
};

export const WithAdornments: Story = {
  render: () => html`
    <ds-text-input label="Amount" type="number" value="12">
      <span slot="prefix">$</span>
      <span slot="suffix">USD</span>
    </ds-text-input>
  `,
};

export const Small: Story = {
  args: { size: 'sm', type: 'text', label: 'Small field' },
};

export const Large: Story = {
  args: { size: 'lg', type: 'text', label: 'Large field' },
};

export const Disabled: Story = {
  args: { disabled: true, value: 'Locked', type: 'text', label: 'Disabled field' },
};

export const DarkTheme: Story = {
  args: { label: 'Dark theme field', type: 'text' },
  globals: { theme: 'dark' },
};
