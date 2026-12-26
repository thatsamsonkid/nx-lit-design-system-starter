import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface TextareaArgs {
  label: string;
  value: string;
  placeholder: string;
  rows: number;
  resize: 'vertical' | 'none' | 'both' | 'horizontal';
  size: 'sm' | 'md' | 'lg';
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

const meta = {
  title: 'Components/Textarea',
  component: 'ds-textarea',
  render: (args) => html`
    <ds-textarea
      label=${args.label ?? 'Notes'}
      value=${args.value ?? ''}
      placeholder=${args.placeholder ?? ''}
      rows=${args.rows ?? 3}
      resize=${args.resize ?? 'vertical'}
      size=${args.size ?? 'md'}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    ></ds-textarea>
  `,
  args: {
    label: 'Notes',
    value: '',
    placeholder: 'Write a short note',
    rows: 3,
    resize: 'vertical',
    size: 'md',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
} satisfies Meta<TextareaArgs>;

export default meta;
type Story = StoryObj<TextareaArgs>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-textarea');
    if (!(host instanceof HTMLElement)) {
      throw new Error('ds-textarea did not render');
    }
    const textarea = host.shadowRoot?.querySelector('textarea');
    await expect(textarea).toBeVisible();
    await expect(host.shadowRoot?.querySelector('label')?.getAttribute('for')).toBe(
      textarea?.id,
    );
  },
};

export const WithHelp: Story = {
  render: () => html`
    <ds-textarea label="Notes" placeholder="Write a short note">
      <span slot="help">Keep it under 200 characters.</span>
    </ds-textarea>
  `,
};

export const Invalid: Story = {
  args: {
    invalid: true,
    value: '',
  },
  render: (args) => html`
    <ds-textarea
      label=${args.label ?? 'Notes'}
      value=${args.value ?? ''}
      ?invalid=${true}
      error-message="Enter a note."
    ></ds-textarea>
  `,
};

export const NoResize: Story = {
  args: { resize: 'none', label: 'Fixed size' },
};

export const Small: Story = {
  args: { size: 'sm', label: 'Small field' },
};

export const Large: Story = {
  args: { size: 'lg', label: 'Large field' },
};

export const Disabled: Story = {
  args: { disabled: true, value: 'Locked', label: 'Disabled field' },
};

export const DarkTheme: Story = {
  args: { label: 'Dark theme field' },
  globals: { theme: 'dark' },
};
