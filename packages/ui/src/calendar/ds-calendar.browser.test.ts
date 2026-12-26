import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type {
  DsCalendar,
  DsCalendarChangeEventDetail,
  DsCalendarDayContext,
  DsCalendarMonthChangeEventDetail,
} from './ds-calendar.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-calendar');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-calendar did not render');
  }
  await (element as DsCalendar).updateComplete;
  await (element as DsCalendar).updateComplete;
  return element as DsCalendar;
}

function dayOf(calendar: DsCalendar, iso: string): HTMLButtonElement {
  const day = calendar.shadowRoot?.querySelector(`[part="day"][data-iso="${iso}"]`);
  if (!(day instanceof HTMLButtonElement)) {
    throw new Error(`day ${iso} missing`);
  }
  return day;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-calendar', () => {
  test('renders a labelled Shadow DOM grid', async () => {
    const calendar = await mount(html`
      <ds-calendar value="2024-03-15" label="Stay dates"></ds-calendar>
    `);
    expect(calendar.shadowRoot).toBeTruthy();
    expect(calendar.shadowRoot?.querySelector('[part="header"]')).toBeTruthy();
    expect(calendar.shadowRoot?.querySelector('[part="grid"]')?.getAttribute('role')).toBe(
      'grid',
    );
    expect(calendar.shadowRoot?.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe(
      'Stay dates',
    );
    expect(dayOf(calendar, '2024-03-15').getAttribute('aria-current')).toBeNull();
    expect(dayOf(calendar, '2024-03-15').classList.contains('is-selected')).toBe(true);
    const monthCaption = calendar.shadowRoot?.querySelector('.month-caption');
    expect(monthCaption?.classList.contains('vh')).toBe(true);
    expect(calendar.shadowRoot?.querySelector('.caption')?.textContent?.trim()).toBe('March 2024');
  });

  test('selects a single date and fires ds-change', async () => {
    const calendar = await mount(html`
      <ds-calendar value="2024-03-15" label="Stay dates"></ds-calendar>
    `);
    const events: DsCalendarChangeEventDetail[] = [];
    calendar.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsCalendarChangeEventDetail>).detail);
    });

    dayOf(calendar, '2024-03-20').click();
    await calendar.updateComplete;

    expect(calendar.value).toBe('2024-03-20');
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({
      mode: 'single',
      value: '2024-03-20',
      startValue: '',
      endValue: '',
    });
  });

  test('selects a range, spanning a blackout date that cannot be an endpoint', async () => {
    const calendar = await mount(html`
      <ds-calendar
        mode="range"
        start-value="2024-03-01"
        label="Booking"
        .disabledDates=${['2024-03-12']}
      ></ds-calendar>
    `);
    calendar.startValue = '';
    await calendar.updateComplete;

    const events: DsCalendarChangeEventDetail[] = [];
    calendar.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsCalendarChangeEventDetail>).detail);
    });

    dayOf(calendar, '2024-03-10').click();
    await calendar.updateComplete;

    dayOf(calendar, '2024-03-12').click();
    await calendar.updateComplete;
    expect(calendar.endValue).toBe('');
    expect(dayOf(calendar, '2024-03-12').getAttribute('aria-disabled')).toBe('true');

    dayOf(calendar, '2024-03-14').click();
    await calendar.updateComplete;

    expect(calendar.startValue).toBe('2024-03-10');
    expect(calendar.endValue).toBe('2024-03-14');
    expect(dayOf(calendar, '2024-03-12').classList.contains('is-in-range')).toBe(true);
    expect(dayOf(calendar, '2024-03-12').getAttribute('aria-disabled')).toBe('true');
    expect(events[0]?.startValue).toBe('2024-03-10');
    expect(events[0]?.endValue).toBe('2024-03-14');
  });

  test('renders two months and pages with navigation', async () => {
    const calendar = await mount(html`
      <ds-calendar value="2024-03-15" months="2" label="Two months"></ds-calendar>
    `);
    const grids = calendar.shadowRoot?.querySelectorAll('[part="grid"]') ?? [];
    expect(grids).toHaveLength(2);
    expect(dayOf(calendar, '2024-03-15')).toBeTruthy();
    expect(dayOf(calendar, '2024-04-02')).toBeTruthy();

    const monthEvents: DsCalendarMonthChangeEventDetail[] = [];
    calendar.addEventListener('ds-month-change', (event) => {
      monthEvents.push((event as CustomEvent<DsCalendarMonthChangeEventDetail>).detail);
    });
    const next = calendar.shadowRoot?.querySelector('[aria-label="Next month"]');
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('next month button missing');
    }
    next.click();
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-04');
    expect(dayOf(calendar, '2024-05-01')).toBeTruthy();
    expect(monthEvents[0]?.visibleMonths).toEqual([
      { year: 2024, month: 4 },
      { year: 2024, month: 5 },
    ]);
    const visibleCaptions = [...(calendar.shadowRoot?.querySelectorAll('.month-caption') ?? [])].filter(
      (node) => !node.classList.contains('vh'),
    );
    expect(visibleCaptions).toHaveLength(2);
  });

  test('keeps focus on Previous and Next month buttons after activation', async () => {
    const calendar = await mount(html`
      <ds-calendar value="2024-03-15" label="Nav focus"></ds-calendar>
    `);
    const next = calendar.shadowRoot?.querySelector('[aria-label="Next month"]');
    const prev = calendar.shadowRoot?.querySelector('[aria-label="Previous month"]');
    if (!(next instanceof HTMLButtonElement) || !(prev instanceof HTMLButtonElement)) {
      throw new Error('month navigation buttons missing');
    }

    next.focus();
    next.click();
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-04');
    expect(calendar.shadowRoot?.activeElement).toBe(next);

    next.focus();
    await userEvent.keyboard('{Enter}');
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-05');
    expect(calendar.shadowRoot?.activeElement).toBe(next);

    prev.focus();
    await userEvent.keyboard(' ');
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-04');
    expect(calendar.shadowRoot?.activeElement).toBe(prev);
  });

  test('hover preview during range selection does not steal focus from a nav button', async () => {
    const calendar = await mount(html`
      <ds-calendar
        mode="range"
        start-value="2024-03-01"
        label="Range hover"
      ></ds-calendar>
    `);
    dayOf(calendar, '2024-03-10').click();
    await calendar.updateComplete;
    await calendar.updateComplete;

    const next = calendar.shadowRoot?.querySelector('[aria-label="Next month"]');
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('next month button missing');
    }
    next.focus();
    await calendar.updateComplete;
    expect(calendar.shadowRoot?.activeElement).toBe(next);

    dayOf(calendar, '2024-03-14').dispatchEvent(
      new PointerEvent('pointerenter', { bubbles: true }),
    );
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.shadowRoot?.activeElement).toBe(next);
    expect(dayOf(calendar, '2024-03-14').classList.contains('is-preview')).toBe(true);
  });

  test('disables days outside min and max', async () => {
    const calendar = await mount(html`
      <ds-calendar
        value="2024-03-15"
        min="2024-03-10"
        max="2024-03-20"
        label="Bounded"
      ></ds-calendar>
    `);
    expect(dayOf(calendar, '2024-03-09').getAttribute('aria-disabled')).toBe('true');
    expect(dayOf(calendar, '2024-03-21').getAttribute('aria-disabled')).toBe('true');
    dayOf(calendar, '2024-03-09').click();
    await calendar.updateComplete;
    expect(calendar.value).toBe('2024-03-15');
  });

  test('enforces min-days and max-days while choosing the second endpoint', async () => {
    const calendar = await mount(html`
      <ds-calendar
        mode="range"
        start-value="2024-03-01"
        end-value="2024-03-01"
        min-days="3"
        max-days="5"
        label="Stay length"
      ></ds-calendar>
    `);

    dayOf(calendar, '2024-03-10').click();
    await calendar.updateComplete;
    expect(dayOf(calendar, '2024-03-11').getAttribute('aria-disabled')).toBe('true');
    expect(dayOf(calendar, '2024-03-12').getAttribute('aria-disabled')).toBe('false');
    expect(dayOf(calendar, '2024-03-15').getAttribute('aria-disabled')).toBe('true');

    dayOf(calendar, '2024-03-11').click();
    await calendar.updateComplete;
    expect(calendar.endValue).toBe('2024-03-01');

    dayOf(calendar, '2024-03-12').click();
    await calendar.updateComplete;
    expect(calendar.startValue).toBe('2024-03-10');
    expect(calendar.endValue).toBe('2024-03-12');
  });

  test('moves focus across months and keeps the focused day after paging', async () => {
    const calendar = await mount(html`
      <ds-calendar value="2024-03-31" months="1" label="Keyboard"></ds-calendar>
    `);
    dayOf(calendar, '2024-03-31').focus();
    await calendar.updateComplete;
    await userEvent.keyboard('{ArrowRight}');
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.shadowRoot?.activeElement).toBe(dayOf(calendar, '2024-04-01'));
    expect(calendar.displayMonth).toBe('2024-04');

    await userEvent.keyboard('{Home}');
    await calendar.updateComplete;
    expect(calendar.shadowRoot?.activeElement).toBe(dayOf(calendar, '2024-03-31'));

    await userEvent.keyboard('{End}');
    await calendar.updateComplete;
    expect(calendar.shadowRoot?.activeElement).toBe(dayOf(calendar, '2024-04-06'));

    await userEvent.keyboard('{PageDown}');
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.shadowRoot?.activeElement).toBe(dayOf(calendar, '2024-05-06'));
  });

  test('Enter selects the focused day', async () => {
    const calendar = await mount(html`
      <ds-calendar value="2024-03-15" label="Keyboard select"></ds-calendar>
    `);
    dayOf(calendar, '2024-03-15').focus();
    await userEvent.keyboard('{ArrowRight}');
    await calendar.updateComplete;
    await userEvent.keyboard('{Enter}');
    await calendar.updateComplete;
    expect(calendar.value).toBe('2024-03-16');
  });

  test('projects named day slots and renderDay results', async () => {
    const calendar = await mount(html`
      <ds-calendar value="2024-03-15" label="Custom days">
        <span slot="day-2024-03-15">★</span>
      </ds-calendar>
    `);
    const slotted = dayOf(calendar, '2024-03-15').querySelector('slot');
    expect(slotted?.getAttribute('name')).toBe('day-2024-03-15');
    expect(calendar.querySelector('[slot="day-2024-03-15"]')?.textContent).toBe('★');

    calendar.renderDay = (ctx: DsCalendarDayContext) => {
      if (ctx.date === '2024-03-16') {
        return `$${ctx.day}`;
      }
      if (ctx.date === '2024-03-17') {
        const badge = document.createElement('span');
        badge.textContent = 'N';
        return badge;
      }
      if (ctx.date === '2024-03-18') {
        return html`<span class="price">P</span>`;
      }
      return null;
    };
    await calendar.updateComplete;
    expect(dayOf(calendar, '2024-03-16').textContent).toContain('$16');
    expect(dayOf(calendar, '2024-03-17').textContent).toContain('N');
    expect(dayOf(calendar, '2024-03-18').querySelector('.price')?.textContent).toBe('P');
    expect(dayOf(calendar, '2024-03-15').querySelector('slot')).toBeTruthy();
    expect(dayOf(calendar, '2024-03-16').textContent).toContain('March');
  });

  test('does not change the value or fire ds-change when disabled or readonly', async () => {
    const disabled = await mount(html`
      <ds-calendar value="2024-03-15" disabled label="Disabled"></ds-calendar>
    `);
    let changes = 0;
    disabled.addEventListener('ds-change', () => {
      changes += 1;
    });
    dayOf(disabled, '2024-03-20').click();
    await disabled.updateComplete;
    expect(disabled.value).toBe('2024-03-15');
    expect(changes).toBe(0);

    const readonly = await mount(
      html`<ds-calendar value="2024-03-15" readonly label="Readonly"></ds-calendar>`,
    );
    readonly.addEventListener('ds-change', () => {
      changes += 1;
    });
    dayOf(readonly, '2024-03-20').click();
    await readonly.updateComplete;
    expect(readonly.value).toBe('2024-03-15');
    expect(changes).toBe(0);
  });

  test('navigates with localized month and year dropdowns and emits ds-month-change', async () => {
    const calendar = await mount(html`
      <ds-calendar
        value="2024-03-15"
        caption-layout="dropdown"
        locale="de-DE"
        min="2023-01-01"
        max="2025-12-31"
        label="Dropdown calendar"
      ></ds-calendar>
    `);
    expect(calendar.captionLayout).toBe('dropdown');
    const month = calendar.shadowRoot?.querySelector('[part="month-select"]');
    const year = calendar.shadowRoot?.querySelector('[part="year-select"]');
    if (!(month instanceof HTMLSelectElement) || !(year instanceof HTMLSelectElement)) {
      throw new Error('caption dropdowns missing');
    }
    expect(month.getAttribute('aria-label')).toBe('Month');
    expect(year.getAttribute('aria-label')).toBe('Year');
    expect(month.selectedOptions[0]?.textContent?.trim()).toBe('März');
    expect([...year.options].map((option) => option.value)).toEqual(['2023', '2024', '2025']);

    const monthEvents: DsCalendarMonthChangeEventDetail[] = [];
    calendar.addEventListener('ds-month-change', (event) => {
      monthEvents.push((event as CustomEvent<DsCalendarMonthChangeEventDetail>).detail);
    });

    month.value = '6';
    month.dispatchEvent(new Event('change', { bubbles: true }));
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-06');
    expect(dayOf(calendar, '2024-06-15')).toBeTruthy();
    expect(monthEvents[0]?.month).toBe(6);

    year.value = '2025';
    year.dispatchEvent(new Event('change', { bubbles: true }));
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2025-06');
    expect(monthEvents.at(-1)?.year).toBe(2025);

    dayOf(calendar, '2025-06-15').focus();
    await userEvent.keyboard('{ArrowRight}');
    await calendar.updateComplete;
    await calendar.updateComplete;
    expect(calendar.shadowRoot?.activeElement).toBe(dayOf(calendar, '2025-06-16'));
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const calendar = await mount(html`
      <ds-calendar
        mode="range"
        start-value="2024-03-10"
        end-value="2024-03-14"
        months="2"
        label="Accessible calendar"
        .disabledDates=${['2024-03-12']}
      ></ds-calendar>
    `);

    applyTheme('light');
    expect((await axe.run(calendar)).violations).toEqual([]);

    applyTheme('dark');
    await calendar.updateComplete;
    expect((await axe.run(calendar)).violations).toEqual([]);
    applyTheme('light');
  });

  test('dropdown caption layout has no axe-core violations', async () => {
    const calendar = await mount(html`
      <ds-calendar
        value="2024-03-15"
        caption-layout="dropdown"
        locale="en-US"
        label="Accessible dropdown calendar"
      ></ds-calendar>
    `);
    expect((await axe.run(calendar)).violations).toEqual([]);
  });

  test('keeps caption dropdowns synced with prev/next navigation and handles invalid locales', async () => {
    const calendar = await mount(html`
      <ds-calendar
        value="2024-03-15"
        caption-layout="dropdown"
        locale="en_INVALID"
        months="500"
        label="Dropdown sync"
      ></ds-calendar>
    `);
    expect(calendar.months).toBe(12);

    const monthSelect = calendar.shadowRoot?.querySelector('[part="month-select"]');
    const nextButton = calendar.shadowRoot?.querySelector('[aria-label="Next month"]');
    if (!(monthSelect instanceof HTMLSelectElement) || !(nextButton instanceof HTMLButtonElement)) {
      throw new Error('caption controls missing');
    }
    monthSelect.value = '5';
    monthSelect.dispatchEvent(new Event('change', { bubbles: true }));
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-05');

    nextButton.click();
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-06');
    expect(monthSelect.value).toBe('6');
  });
});
