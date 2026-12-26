import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsCheckbox } from '@acme-ds/ui/checkbox';

interface CheckboxArgs {
  checked: boolean;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  size: 'sm' | 'md';
  'default-slot': string;
}

const meta = {
  title: 'Components/Checkbox',
  component: 'ds-checkbox',
  render: (args) => html`
    <ds-checkbox
      size=${args.size ?? 'md'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    >
      ${args['default-slot'] ?? 'Accept terms'}
    </ds-checkbox>
  `,
  args: {
    checked: false,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    size: 'md',
    'default-slot': 'Accept terms',
  },
} satisfies Meta<CheckboxArgs>;

export default meta;
type Story = StoryObj<CheckboxArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-checkbox') as DsCheckbox | null;
    if (!host) {
      throw new Error('ds-checkbox did not render');
    }
    const control = host.shadowRoot?.querySelector('[part="control"]');
    await expect(control).toBeVisible();
    await expect(host.textContent?.trim()).toBe('Accept terms');
    const input = host.shadowRoot?.querySelector('input');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('native checkbox missing');
    }
    await userEvent.click(input);
    await expect(host.checked).toBe(true);
  },
};

export const Checked: Story = {
  args: { checked: true, 'default-slot': 'Checked' },
};

export const Indeterminate: Story = {
  render: () => html`<ds-checkbox>Indeterminate</ds-checkbox>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-checkbox') as DsCheckbox | null;
    if (!host) {
      throw new Error('ds-checkbox did not render');
    }
    host.indeterminate = true;
    await host.updateComplete;
    const input = host.shadowRoot?.querySelector('input');
    await expect(input instanceof HTMLInputElement && input.indeterminate).toBe(true);
  },
};

export const Small: Story = {
  args: { size: 'sm', 'default-slot': 'Small checkbox' },
};

export const Disabled: Story = {
  args: { disabled: true, 'default-slot': 'Disabled checkbox' },
};

export const Readonly: Story = {
  args: { readonly: true, checked: true, 'default-slot': 'Readonly checkbox' },
};

export const Invalid: Story = {
  args: { invalid: true, 'default-slot': 'Invalid checkbox' },
};

export const DarkTheme: Story = {
  args: { 'default-slot': 'Dark theme checkbox' },
  globals: { theme: 'dark' },
};
