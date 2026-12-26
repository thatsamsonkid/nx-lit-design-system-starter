import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsSwitch } from '@acme-ds/ui/switch';

interface SwitchArgs {
  checked: boolean;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  size: 'sm' | 'md';
  labelPosition: 'start' | 'end';
  'default-slot': string;
}

const meta = {
  title: 'Components/Switch',
  component: 'ds-switch',
  render: (args) => html`
    <ds-switch
      size=${args.size ?? 'md'}
      label-position=${args.labelPosition ?? 'end'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    >
      ${args['default-slot'] ?? 'Airplane mode'}
    </ds-switch>
  `,
  args: {
    checked: false,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    size: 'md',
    labelPosition: 'end',
    'default-slot': 'Airplane mode',
  },
} satisfies Meta<SwitchArgs>;

export default meta;
type Story = StoryObj<SwitchArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-switch') as DsSwitch | null;
    if (!host) {
      throw new Error('ds-switch did not render');
    }
    const button = host.shadowRoot?.querySelector('button');
    await expect(button).toBeVisible();
    await expect(button?.getAttribute('role')).toBe('switch');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('switch button missing');
    }
    await userEvent.click(button);
    await expect(host.checked).toBe(true);
    await expect(button.getAttribute('aria-checked')).toBe('true');
  },
};

export const Checked: Story = {
  args: { checked: true, 'default-slot': 'Checked switch' },
};

export const LabelStart: Story = {
  args: { labelPosition: 'start', 'default-slot': 'Label at start' },
};

export const Small: Story = {
  args: { size: 'sm', 'default-slot': 'Small switch' },
};

export const Disabled: Story = {
  args: { disabled: true, 'default-slot': 'Disabled switch' },
};

export const Readonly: Story = {
  args: { readonly: true, checked: true, 'default-slot': 'Readonly switch' },
};

export const Invalid: Story = {
  args: { invalid: true, 'default-slot': 'Invalid switch' },
};

export const DarkTheme: Story = {
  args: { 'default-slot': 'Dark theme switch' },
  globals: { theme: 'dark' },
};
