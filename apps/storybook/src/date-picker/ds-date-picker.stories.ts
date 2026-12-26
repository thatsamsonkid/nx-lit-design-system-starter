import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsDatePicker, DsDatePickerDayContext } from '@acme-ds/ui/date-picker';

interface DatePickerArgs {
  value: string;
  mode: 'single' | 'range';
  startValue: string;
  endValue: string;
  months: number;
  minDays: number | undefined;
  maxDays: number | undefined;
  captionLayout: 'label' | 'dropdown';
  clearable: boolean;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
}

function dayOf(host: DsDatePicker, iso: string): HTMLElement {
  const calendar = host.shadowRoot?.querySelector('ds-calendar');
  const day = calendar?.shadowRoot?.querySelector(`[part="day"][data-iso="${iso}"]`);
  if (!(day instanceof HTMLElement)) {
    throw new Error(`day ${iso} missing`);
  }
  return day;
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
      months=${args.months ?? 1}
      min-days=${args.minDays ?? ''}
      max-days=${args.maxDays ?? ''}
      caption-layout=${args.captionLayout ?? 'label'}
      locale="en-US"
      label="Start date"
      ?clearable=${Boolean(args.clearable)}
      ?disabled=${Boolean(args.disabled)}
      ?required=${Boolean(args.required)}
      ?invalid=${Boolean(args.invalid)}
    >
      <span slot="help">Type MM/DD/YYYY or YYYY-MM-DD.</span>
    </ds-date-picker>
  `,
  args: {
    value: '2024-03-15',
    mode: 'single',
    startValue: '',
    endValue: '',
    months: 1,
    minDays: undefined,
    maxDays: undefined,
    captionLayout: 'label',
    clearable: false,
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
    await host.updateComplete;
    const day = dayOf(host, '2024-03-20');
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

export const MultiMonthOpen: Story = {
  args: {
    mode: 'range',
    value: '',
    startValue: '2024-03-10',
    endValue: '2024-03-16',
    months: 2,
  },
  render: () => html`
    <ds-date-picker
      name="trip"
      mode="range"
      start-value="2024-03-10"
      end-value="2024-03-16"
      months="2"
      label="Trip dates"
      .disabledDates=${['2024-03-12', '2024-03-13']}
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
    const calendar = host.shadowRoot?.querySelector('ds-calendar');
    await expect(calendar?.shadowRoot?.querySelectorAll('[part="grid"]').length).toBe(2);
    const blackout = dayOf(host, '2024-03-12');
    await expect(blackout.getAttribute('aria-disabled')).toBe('true');
  },
};

export const RangeLimits: Story = {
  args: {
    mode: 'range',
    value: '',
    startValue: '2024-03-10',
    endValue: '2024-03-14',
    minDays: 3,
    maxDays: 7,
  },
  render: () => html`
    <ds-date-picker
      name="trip"
      mode="range"
      start-value="2024-03-10"
      end-value="2024-03-14"
      min-days="3"
      max-days="7"
      label="Stay length"
    ></ds-date-picker>
  `,
};

export const BlackoutDatesSpannedByRange: Story = {
  args: {
    mode: 'range',
    value: '',
    startValue: '2024-03-10',
    endValue: '2024-03-16',
  },
  render: () => html`
    <ds-date-picker
      name="trip"
      mode="range"
      start-value="2024-03-10"
      end-value="2024-03-16"
      label="Booking window"
      .disabledDates=${['2024-03-12', '2024-03-13']}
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
    const blackout = dayOf(host, '2024-03-12');
    await expect(blackout.getAttribute('aria-disabled')).toBe('true');
    await expect(blackout.classList.contains('is-in-range')).toBe(true);
  },
};

export const NamedDaySlots: Story = {
  render: () => html`
    <ds-date-picker value="2024-03-15" label="Stay dates">
      <span slot="day-2024-03-15">★ 15</span>
      <span slot="day-2024-03-20">Hold</span>
    </ds-date-picker>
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
    await host.updateComplete;
    const calendar = host.shadowRoot?.querySelector('ds-calendar');
    if (calendar instanceof HTMLElement) {
      await (calendar as HTMLElement & { updateComplete: Promise<boolean> }).updateComplete;
    }
    const slot = dayOf(host, '2024-03-15').querySelector('slot[name="day-2024-03-15"]');
    const assigned = slot instanceof HTMLSlotElement ? slot.assignedNodes({ flatten: true }) : [];
    await expect(assigned.some((node) => node.textContent?.includes('★ 15'))).toBe(true);
  },
};

export const Clearable: Story = {
  args: { clearable: true, value: '2024-03-15' },
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-date-picker') as DsDatePicker | null;
    if (!host) {
      throw new Error('ds-date-picker did not render');
    }
    const clear = host.shadowRoot?.querySelector('[part="clear"]');
    if (!(clear instanceof HTMLElement)) {
      throw new Error('clear button missing');
    }
    await userEvent.click(clear);
    await expect(host.value).toBe('');
  },
};

export const DropdownCaption: Story = {
  args: { captionLayout: 'dropdown', value: '2024-03-15' },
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
    const calendar = host.shadowRoot?.querySelector('ds-calendar');
    await expect(calendar?.getAttribute('caption-layout')).toBe('dropdown');
  },
};

export const RenderDayCallback: Story = {
  render: () => html`
    <ds-date-picker
      value="2024-03-15"
      label="Nightly rates"
      .renderDay=${(ctx: DsDatePickerDayContext) => html`
        <span>${ctx.day}</span>
        <span>$${80 + ctx.day}</span>
      `}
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
    await expect(dayOf(host, '2024-03-15').textContent).toContain('$95');
  },
};
