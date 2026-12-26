import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { DsCalendar, DsCalendarDayContext } from '@acme-ds/ui/calendar';

interface CalendarArgs {
  value: string;
  mode: 'single' | 'range';
  startValue: string;
  endValue: string;
  months: number;
  minDays: number | undefined;
  maxDays: number | undefined;
  captionLayout: 'label' | 'dropdown';
  disabled: boolean;
  readonly: boolean;
}

const meta = {
  title: 'Components/Calendar',
  component: 'ds-calendar',
  render: (args) => html`
    <ds-calendar
      mode=${args.mode ?? 'single'}
      value=${args.value ?? ''}
      start-value=${args.startValue ?? ''}
      end-value=${args.endValue ?? ''}
      months=${args.months ?? 1}
      min-days=${args.minDays ?? ''}
      max-days=${args.maxDays ?? ''}
      caption-layout=${args.captionLayout ?? 'label'}
      label="Stay dates"
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
    ></ds-calendar>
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
    disabled: false,
    readonly: false,
  },
  parameters: {
    a11y: {
      test: 'error',
    },
    docs: {
      description: {
        component:
          'Inline calendar for single dates and ranges. `min-days` / `max-days` are inclusive civil-day counts. Blackout dates cannot be range endpoints; ranges may span them by default. `caption-layout="dropdown"` adds localized month and year selectors.',
      },
    },
  },
} satisfies Meta<CalendarArgs>;

export default meta;
type Story = StoryObj<CalendarArgs>;

export const Single: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-calendar') as DsCalendar | null;
    if (!host) {
      throw new Error('ds-calendar did not render');
    }
    const day = host.shadowRoot?.querySelector('[part="day"][data-iso="2024-03-20"]');
    if (!(day instanceof HTMLElement)) {
      throw new Error('day missing');
    }
    await userEvent.click(day);
    await expect(host.value).toBe('2024-03-20');
  },
};

export const Range: Story = {
  args: {
    mode: 'range',
    value: '',
    startValue: '2024-03-10',
    endValue: '2024-03-14',
  },
};

export const MultiMonth: Story = {
  args: {
    months: 2,
    value: '2024-03-15',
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
};

export const BlackoutDatesSpannedByRange: Story = {
  args: {
    mode: 'range',
    value: '',
    startValue: '2024-03-10',
    endValue: '2024-03-16',
  },
  render: (args) => html`
    <ds-calendar
      mode="range"
      start-value=${args.startValue ?? '2024-03-10'}
      end-value=${args.endValue ?? '2024-03-16'}
      label="Booking window"
      .disabledDates=${['2024-03-12', '2024-03-13']}
    ></ds-calendar>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-calendar') as DsCalendar | null;
    if (!host) {
      throw new Error('ds-calendar did not render');
    }
    const blackout = host.shadowRoot?.querySelector('[part="day"][data-iso="2024-03-12"]');
    await expect(blackout?.getAttribute('aria-disabled')).toBe('true');
    await expect(blackout?.classList.contains('is-in-range')).toBe(true);
  },
};

export const NamedDaySlots: Story = {
  render: () => html`
    <ds-calendar value="2024-03-15" label="Stay dates">
      <span slot="day-2024-03-15">★ 15</span>
      <span slot="day-2024-03-20">Hold</span>
    </ds-calendar>
  `,
};

export const RenderDayCallback: Story = {
  render: () => html`
    <ds-calendar
      value="2024-03-15"
      label="Nightly rates"
      .renderDay=${(ctx: DsCalendarDayContext) => html`
        <span>${ctx.day}</span>
        <span>$${80 + ctx.day}</span>
      `}
    ></ds-calendar>
  `,
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Readonly: Story = {
  args: { readonly: true },
};

export const DropdownCaption: Story = {
  args: {
    value: '2024-03-15',
    captionLayout: 'dropdown',
  },
  play: async ({ canvasElement, userEvent }) => {
    const host = canvasElement.querySelector('ds-calendar') as DsCalendar | null;
    if (!host) {
      throw new Error('ds-calendar did not render');
    }
    const month = host.shadowRoot?.querySelector('[part="month-select"]');
    if (!(month instanceof HTMLSelectElement)) {
      throw new Error('month dropdown missing');
    }
    await userEvent.selectOptions(month, '4');
    await expect(host.displayMonth).toBe('2024-04');
  },
};

export const DarkTheme: Story = {
  args: { value: '2024-03-15', months: 2 },
  globals: { theme: 'dark' },
};
