import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsDatePicker } from '@acme-ds/ui/date-picker';

interface DatePickerArgs {
  value: string;
  mode: 'single' | 'range';
  startValue: string;
  endValue: string;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
}

const meta = {
  title: 'Components/DatePicker',
  component: 'ds-date-picker',
  render: (args) => html`
    <ds-date-picker
      name="start"
      mode=${args.mode ?? 'single'}
      value=${args.value ?? ''}
      start-value=${args.startValue ?? ''}
      end-value=${args.endValue ?? ''}
      label="Start date"
      ?disabled=${Boolean(args.disabled)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    >
      <span slot="help">Use YYYY-MM-DD.</span>
    </ds-date-picker>
  `,
  args: {
    value: '2024-03-15',
    mode: 'single',
    startValue: '',
    endValue: '',
    disabled: false,
    required: false,
    invalid: false,
  },
} satisfies Meta<DatePickerArgs>;

export default meta;
type Story = StoryObj<DatePickerArgs>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-date-picker') as DsDatePicker | null;
    if (!host) {
      throw new Error('ds-date-picker did not render');
    }
    const toggle = host.shadowRoot?.querySelector('[part="toggle"]');
    if (!(toggle instanceof HTMLElement)) {
      throw new Error('calendar toggle missing');
    }
    await userEvent.click(toggle);
    await expect(host.open).toBe(true);
    const day = host.shadowRoot?.querySelector('[part="day"][data-iso="2024-03-20"]');
    if (!(day instanceof HTMLElement)) {
      throw new Error('day missing');
    }
    await userEvent.click(day);
    await expect(host.value).toBe('2024-03-20');
    await expect(host.open).toBe(false);
  },
};

export const Range: Story = {
  args: {
    mode: 'range',
    value: '',
    startValue: '2024-04-01',
    endValue: '2024-04-05',
  },
  render: (args) => html`
    <ds-date-picker
      name="trip"
      mode="range"
      start-value=${args.startValue ?? '2024-04-01'}
      end-value=${args.endValue ?? '2024-04-05'}
      label="Trip dates"
    ></ds-date-picker>
  `,
};

export const Open: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-date-picker') as DsDatePicker | null;
    if (!host) {
      throw new Error('ds-date-picker did not render');
    }
    const toggle = host.shadowRoot?.querySelector('[part="toggle"]');
    if (!(toggle instanceof HTMLElement)) {
      throw new Error('calendar toggle missing');
    }
    await userEvent.click(toggle);
    await expect(host.open).toBe(true);
  },
};

export const RangeOpen: Story = {
  args: {
    mode: 'range',
    value: '',
    startValue: '2024-04-01',
    endValue: '2024-04-05',
  },
  render: () => html`
    <ds-date-picker
      name="trip"
      mode="range"
      start-value="2024-04-01"
      end-value="2024-04-05"
      label="Trip dates"
    ></ds-date-picker>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-date-picker') as DsDatePicker | null;
    if (!host) {
      throw new Error('ds-date-picker did not render');
    }
    const toggle = host.shadowRoot?.querySelector('[part="toggle"]');
    if (!(toggle instanceof HTMLElement)) {
      throw new Error('calendar toggle missing');
    }
    await userEvent.click(toggle);
    await expect(host.open).toBe(true);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => html`
    <ds-date-picker
      name="start"
      value=${args.value ?? '2024-03-15'}
      label="Start date"
      disabled
    ></ds-date-picker>
  `,
};

export const Required: Story = {
  args: { required: true, value: '' },
};

export const Invalid: Story = {
  args: { invalid: true, value: '' },
  render: (args) => html`
    <ds-date-picker name="start" label="Start date" ?invalid=${Boolean(args.invalid)}>
      <span slot="error">Select a date to continue.</span>
    </ds-date-picker>
  `,
};

export const DarkTheme: Story = {
  args: { value: '2024-03-15' },
  globals: { theme: 'dark' },
};

export const DarkThemeOpen: Story = {
  args: { value: '2024-03-15' },
  globals: { theme: 'dark' },
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-date-picker') as DsDatePicker | null;
    if (!host) {
      throw new Error('ds-date-picker did not render');
    }
    const toggle = host.shadowRoot?.querySelector('[part="toggle"]');
    if (!(toggle instanceof HTMLElement)) {
      throw new Error('calendar toggle missing');
    }
    await userEvent.click(toggle);
    await expect(host.open).toBe(true);
  },
};
