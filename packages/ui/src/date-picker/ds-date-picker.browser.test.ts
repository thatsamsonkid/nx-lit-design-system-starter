import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsCalendar, DsCalendarDayContext } from '../calendar/ds-calendar.js';
import type { DsDatePicker, DsDatePickerChangeEventDetail } from './ds-date-picker.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-date-picker');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-date-picker did not render');
  }
  await (element as DsDatePicker).updateComplete;
  const calendar = (element as DsDatePicker).shadowRoot?.querySelector('ds-calendar');
  if (calendar instanceof HTMLElement) {
    await (calendar as DsCalendar).updateComplete;
  }
  return element as DsDatePicker;
}

function calendarOf(picker: DsDatePicker): DsCalendar {
  const calendar = picker.shadowRoot?.querySelector('ds-calendar');
  if (!(calendar instanceof HTMLElement)) {
    throw new Error('inner ds-calendar missing');
  }
  return calendar as DsCalendar;
}

function inputOf(picker: DsDatePicker): HTMLInputElement {
  const input = picker.shadowRoot?.querySelector('[part="input"]');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('date input missing');
  }
  return input;
}

function toggleOf(picker: DsDatePicker): HTMLButtonElement {
  const toggle = picker.shadowRoot?.querySelector('[part="toggle"]');
  if (!(toggle instanceof HTMLButtonElement)) {
    throw new Error('calendar toggle missing');
  }
  return toggle;
}

function dialogOf(picker: DsDatePicker): HTMLElement {
  const dialog = picker.shadowRoot?.querySelector('[part="calendar"]');
  if (!(dialog instanceof HTMLElement)) {
    throw new Error('calendar dialog missing');
  }
  return dialog;
}

function dayOf(picker: DsDatePicker, iso: string): HTMLButtonElement {
  const day = calendarOf(picker).shadowRoot?.querySelector(
    `[part="day"][data-iso="${iso}"]`,
  );
  if (!(day instanceof HTMLButtonElement)) {
    throw new Error(`day ${iso} missing`);
  }
  return day;
}

function activeDay(picker: DsDatePicker): Element | null | undefined {
  return calendarOf(picker).shadowRoot?.activeElement;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

async function openPicker(picker: DsDatePicker) {
  picker.show();
  await picker.updateComplete;
  await calendarOf(picker).updateComplete;
  await picker.updateComplete;
}

describe('ds-date-picker', () => {
  test('selects a single date, fires ds-change, and closes', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" label="Start date"></ds-date-picker>
    `);
    const events: DsDatePickerChangeEventDetail[] = [];
    picker.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsDatePickerChangeEventDetail>).detail);
    });

    await openPicker(picker);
    expect(picker.open).toBe(true);
    expect(dialogOf(picker).getAttribute('role')).toBe('dialog');
    dayOf(picker, '2024-03-20').click();
    await picker.updateComplete;

    expect(picker.value).toBe('2024-03-20');
    expect(picker.getAttribute('value')).toBe('2024-03-15');
    expect(picker.open).toBe(false);
    expect(events).toHaveLength(1);
    expect(events[0]?.value).toBe('2024-03-20');
    expect(events[0]?.originalEvent).toBeInstanceOf(Event);
    expect(picker.shadowRoot?.activeElement).toBe(inputOf(picker));
  });

  test('selects a range, auto-swaps earlier end dates, and previews the span', async () => {
    const picker = await mount(html`
      <ds-date-picker mode="range" label="Trip"></ds-date-picker>
    `);
    picker.startValue = '2024-03-01';
    await picker.updateComplete;
    await openPicker(picker);

    dayOf(picker, '2024-03-20').click();
    await picker.updateComplete;
    expect(picker.open).toBe(true);
    expect(picker.endValue).toBe('');

    const preview = dayOf(picker, '2024-03-18');
    preview.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
    await picker.updateComplete;
    expect(dayOf(picker, '2024-03-18').classList.contains('is-preview')).toBe(true);
    expect(dayOf(picker, '2024-03-19').classList.contains('is-in-range')).toBe(true);

    const events: DsDatePickerChangeEventDetail[] = [];
    picker.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsDatePickerChangeEventDetail>).detail);
    });
    dayOf(picker, '2024-03-10').click();
    await picker.updateComplete;

    expect(picker.startValue).toBe('2024-03-10');
    expect(picker.endValue).toBe('2024-03-20');
    expect(picker.open).toBe(false);
    expect(events[0]?.startValue).toBe('2024-03-10');
    expect(events[0]?.endValue).toBe('2024-03-20');
  });

  test('Escape cancels a pending range edit, restores focus, and stops propagation', async () => {
    const picker = await mount(html`
      <ds-date-picker
        mode="range"
        start-value="2024-03-04"
        end-value="2024-03-08"
        label="Trip"
      ></ds-date-picker>
    `);
    let escapedToParent = 0;
    document.body.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        escapedToParent += 1;
      }
    });

    await openPicker(picker);
    dayOf(picker, '2024-03-12').click();
    await picker.updateComplete;
    expect(picker.open).toBe(true);

    await userEvent.keyboard('{Escape}');
    await picker.updateComplete;

    expect(picker.open).toBe(false);
    expect(picker.startValue).toBe('2024-03-04');
    expect(picker.endValue).toBe('2024-03-08');
    expect(picker.shadowRoot?.activeElement).toBe(inputOf(picker));
    expect(escapedToParent).toBe(0);
  });

  test('closes on outside click without stealing focus from the clicked control', async () => {
    render(html`
      <div style="display:flex; gap: 2rem; align-items: start;">
        <ds-date-picker value="2024-03-15" label="Start date"></ds-date-picker>
        <input id="after-picker" />
      </div>
    `);
    const picker = document.querySelector('ds-date-picker') as DsDatePicker;
    const input = document.querySelector('#after-picker') as HTMLInputElement;
    await picker.updateComplete;

    await openPicker(picker);
    expect(picker.open).toBe(true);

    await userEvent.click(input);
    await picker.updateComplete;
    expect(picker.open).toBe(false);
    expect(document.activeElement).toBe(input);
    expect(picker.shadowRoot?.activeElement).not.toBe(inputOf(picker));
  });

  test('moves focus with APG grid keys across days, weeks, months, and years', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" first-day-of-week="0" label="Start date"></ds-date-picker>
    `);
    await openPicker(picker);
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-15'));

    await userEvent.keyboard('{ArrowRight}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-16'));

    await userEvent.keyboard('{ArrowLeft}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-15'));

    await userEvent.keyboard('{ArrowDown}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-22'));

    await userEvent.keyboard('{ArrowUp}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-15'));

    await userEvent.keyboard('{Home}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-10'));

    await userEvent.keyboard('{End}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-16'));

    const march15 = dayOf(picker, '2024-03-15');
    march15.focus();
    await picker.updateComplete;
    expect(activeDay(picker)).toBe(march15);

    await userEvent.keyboard('{PageDown}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-04-15'));

    await userEvent.keyboard('{PageUp}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-15'));

    await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2025-03-15'));

    await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-15'));
  });

  test('ArrowRight crosses a month boundary and Enter or Space selects the focused day', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-31" label="Start date"></ds-date-picker>
    `);
    await openPicker(picker);
    await userEvent.keyboard('{ArrowRight}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-04-01'));

    await userEvent.keyboard('{Enter}');
    await picker.updateComplete;
    expect(picker.value).toBe('2024-04-01');
    expect(picker.open).toBe(false);

    await openPicker(picker);
    dayOf(picker, '2024-04-02').focus();
    await picker.updateComplete;
    await userEvent.keyboard(' ');
    await picker.updateComplete;
    expect(picker.value).toBe('2024-04-02');
    expect(picker.open).toBe(false);
  });

  test('disables days outside min and max', async () => {
    const picker = await mount(html`
      <ds-date-picker
        value="2024-03-15"
        min="2024-03-10"
        max="2024-03-20"
        label="Start date"
      ></ds-date-picker>
    `);
    await openPicker(picker);
    expect(dayOf(picker, '2024-03-09').getAttribute('aria-disabled')).toBe('true');
    expect(dayOf(picker, '2024-03-21').getAttribute('aria-disabled')).toBe('true');
    expect(dayOf(picker, '2024-03-10').getAttribute('aria-disabled')).toBe('false');

    dayOf(picker, '2024-03-09').click();
    await picker.updateComplete;
    expect(picker.value).toBe('2024-03-15');
    expect(picker.open).toBe(true);
  });

  test('submits ISO FormData values and resets to attribute defaults', async () => {
    render(html`
      <form id="date-form">
        <ds-date-picker name="start" value="2024-03-15" label="Start"></ds-date-picker>
        <ds-date-picker
          name="trip"
          mode="range"
          start-value="2024-04-01"
          end-value="2024-04-05"
          label="Trip"
        ></ds-date-picker>
      </form>
    `);
    const form = document.querySelector('#date-form') as HTMLFormElement;
    const single = form.querySelector('ds-date-picker[name="start"]') as DsDatePicker;
    const range = form.querySelector('ds-date-picker[name="trip"]') as DsDatePicker;
    await single.updateComplete;
    await range.updateComplete;

    expect(new FormData(form).get('start')).toBe('2024-03-15');
    expect(new FormData(form).get('trip')).toBe('2024-04-01/2024-04-05');

    single.value = '2024-03-18';
    range.startValue = '2024-04-02';
    range.endValue = '2024-04-06';
    await single.updateComplete;
    await range.updateComplete;
    expect(single.getAttribute('value')).toBe('2024-03-15');
    expect(new FormData(form).get('start')).toBe('2024-03-18');
    expect(new FormData(form).get('trip')).toBe('2024-04-02/2024-04-06');

    form.reset();
    await single.updateComplete;
    await range.updateComplete;
    expect(single.value).toBe('2024-03-15');
    expect(range.startValue).toBe('2024-04-01');
    expect(range.endValue).toBe('2024-04-05');
    expect(new FormData(form).get('start')).toBe('2024-03-15');
    expect(new FormData(form).get('trip')).toBe('2024-04-01/2024-04-05');
  });

  test('validates required, rangeUnderflow, rangeOverflow, and custom validity', async () => {
    const required = await mount(html`
      <ds-date-picker required label="Start date"></ds-date-picker>
    `);
    expect(required.checkValidity()).toBe(false);
    expect(required.validity.valueMissing).toBe(true);

    render(html`
      <ds-date-picker
        id="bounded"
        value="2024-03-01"
        min="2024-03-10"
        max="2024-03-20"
        label="Bounded"
      ></ds-date-picker>
    `);
    const bounded = document.querySelector('#bounded') as DsDatePicker;
    await bounded.updateComplete;
    expect(bounded.checkValidity()).toBe(false);
    expect(bounded.validity.rangeUnderflow).toBe(true);

    bounded.value = '2024-03-25';
    await bounded.updateComplete;
    expect(bounded.checkValidity()).toBe(false);
    expect(bounded.validity.rangeOverflow).toBe(true);

    bounded.value = '2024-03-15';
    bounded.setCustomValidity('Custom error');
    expect(bounded.checkValidity()).toBe(false);
    expect(bounded.validity.customError).toBe(true);
    expect(bounded.validationMessage).toBe('Custom error');

    bounded.setCustomValidity('');
    expect(bounded.checkValidity()).toBe(true);
    expect(bounded.validationMessage).toBe('');
  });

  test('seeds today after firstUpdated when mounted open with no value, start, or min', async () => {
    const picker = await mount(html`
      <ds-date-picker open label="Today picker"></ds-date-picker>
    `);
    await picker.updateComplete;

    const caption = calendarOf(picker).shadowRoot?.querySelector('.caption');
    expect(caption?.textContent ?? '').not.toContain('January 2000');
    const todayCell = calendarOf(picker).shadowRoot?.querySelector('[aria-current="date"]');
    expect(todayCell).toBeInstanceOf(HTMLButtonElement);
    expect(todayCell?.classList.contains('is-today')).toBe(true);
  });

  test('clears a committed value when the emptied input is committed with Enter', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" label="Start date"></ds-date-picker>
    `);
    const events: DsDatePickerChangeEventDetail[] = [];
    picker.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsDatePickerChangeEventDetail>).detail);
    });

    const input = inputOf(picker);
    input.focus();
    await userEvent.clear(input);
    await userEvent.keyboard('{Enter}');
    await picker.updateComplete;

    expect(picker.value).toBe('');
    expect(events).toHaveLength(1);
    expect(events[0]?.value).toBe('');
  });

  test('commits typed ISO input on blur and Enter, and ignores invalid text', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" label="Start date"></ds-date-picker>
    `);
    const input = inputOf(picker);
    input.focus();
    await userEvent.clear(input);
    await userEvent.type(input, '2024-03-22');
    input.blur();
    await picker.updateComplete;
    expect(picker.value).toBe('2024-03-22');

    input.focus();
    await userEvent.clear(input);
    await userEvent.type(input, 'not-a-date');
    await userEvent.keyboard('{Enter}');
    await picker.updateComplete;
    expect(picker.value).toBe('2024-03-22');
    expect(input.getAttribute('aria-invalid')).toBe('true');

    render(html`
      <ds-date-picker id="range-typed" mode="range" label="Trip"></ds-date-picker>
    `);
    const range = document.querySelector('#range-typed') as DsDatePicker;
    await range.updateComplete;
    const rangeInput = inputOf(range);
    rangeInput.focus();
    await userEvent.type(rangeInput, '2024-05-10/2024-05-01');
    await userEvent.keyboard('{Enter}');
    await range.updateComplete;
    expect(range.startValue).toBe('2024-05-01');
    expect(range.endValue).toBe('2024-05-10');
  });

  test('re-enables the input and toggle after disabled flips true to false', async () => {
    const picker = await mount(html`
      <form>
        <ds-date-picker value="2024-03-15" label="Start date"></ds-date-picker>
      </form>
    `);

    picker.disabled = true;
    await picker.updateComplete;
    expect(inputOf(picker).disabled).toBe(true);
    expect(toggleOf(picker).disabled).toBe(true);

    picker.disabled = false;
    await picker.updateComplete;
    expect(picker.disabled).toBe(false);
    expect(picker.hasAttribute('disabled')).toBe(false);
    expect(inputOf(picker).disabled).toBe(false);
    expect(toggleOf(picker).disabled).toBe(false);
  });

  test('keeps the input and toggle disabled when host disabled flips inside a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-date-picker name="start" value="2024-03-15" label="Start date"></ds-date-picker>
        </fieldset>
      </form>
    `);
    const picker = document.querySelector('ds-date-picker') as DsDatePicker;
    await picker.updateComplete;
    expect(inputOf(picker).disabled).toBe(true);
    expect(toggleOf(picker).disabled).toBe(true);

    picker.disabled = true;
    await picker.updateComplete;
    expect(inputOf(picker).disabled).toBe(true);
    expect(toggleOf(picker).disabled).toBe(true);

    picker.disabled = false;
    await picker.updateComplete;
    expect(picker.disabled).toBe(false);
    expect(picker.hasAttribute('disabled')).toBe(false);
    expect(inputOf(picker).disabled).toBe(true);
    expect(toggleOf(picker).disabled).toBe(true);
  });

  test('does not open or fire events when disabled', async () => {
    const picker = await mount(html`
      <ds-date-picker disabled value="2024-03-15" label="Start date"></ds-date-picker>
    `);
    let opens = 0;
    let changes = 0;
    picker.addEventListener('ds-open', () => {
      opens += 1;
    });
    picker.addEventListener('ds-change', () => {
      changes += 1;
    });
    picker.show();
    toggleOf(picker).click();
    await picker.updateComplete;
    expect(picker.open).toBe(false);
    expect(opens).toBe(0);
    expect(changes).toBe(0);
  });

  test('has no axe-core violations in light and dark themes, closed and open', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" label="Accessible date">
        <span slot="help">Use YYYY-MM-DD.</span>
      </ds-date-picker>
    `);

    applyTheme('light');
    expect((await axe.run(picker)).violations).toEqual([]);

    await openPicker(picker);
    expect((await axe.run(picker)).violations).toEqual([]);

    applyTheme('dark');
    await picker.updateComplete;
    expect((await axe.run(picker)).violations).toEqual([]);

    picker.hide();
    await picker.updateComplete;
    expect((await axe.run(picker)).violations).toEqual([]);
    applyTheme('light');
  });

  test('clearable and dropdown states have no axe-core violations', async () => {
    const picker = await mount(html`
      <ds-date-picker
        value="2024-03-15"
        clearable
        caption-layout="dropdown"
        locale="en-US"
        label="Accessible extras"
      ></ds-date-picker>
    `);
    expect((await axe.run(picker)).violations).toEqual([]);
    await openPicker(picker);
    expect((await axe.run(picker)).violations).toEqual([]);
  });

  test('renders months="2" side by side inside the popover without clipping', async () => {
    const previousViewport = { width: window.innerWidth, height: window.innerHeight };
    await page.viewport(1280, 800);
    try {
      const picker = await mount(html`
        <ds-date-picker
          mode="range"
          start-value="2024-03-10"
          end-value="2024-03-14"
          months="2"
          label="Trip dates"
        ></ds-date-picker>
      `);
      await openPicker(picker);

      const calendar = calendarOf(picker);
      const grids = calendar.shadowRoot?.querySelectorAll('[part="grid"]') ?? [];
      expect(grids).toHaveLength(2);
      expect(dayOf(picker, '2024-03-10')).toBeTruthy();
      expect(dayOf(picker, '2024-04-02')).toBeTruthy();

      const first = grids[0]?.getBoundingClientRect();
      const second = grids[1]?.getBoundingClientRect();
      const popover = picker.shadowRoot?.querySelector('[part="popover"]');
      if (!first || !second || !(popover instanceof HTMLElement)) {
        throw new Error('multi-month layout missing');
      }
      expect(second.left).toBeGreaterThanOrEqual(first.right - 1);
      const popoverBox = popover.getBoundingClientRect();
      expect(second.right).toBeLessThanOrEqual(popoverBox.right + 1);
      expect(first.left).toBeGreaterThanOrEqual(popoverBox.left - 1);
      expect(popover.scrollWidth).toBeLessThanOrEqual(popover.clientWidth + 1);
      expect(popoverBox.left).toBeGreaterThanOrEqual(0);
      expect(popoverBox.right).toBeLessThanOrEqual(window.innerWidth);
    } finally {
      await page.viewport(previousViewport.width, previousViewport.height);
    }
  });

  test('keeps an open months="2" popover inside a 375px viewport', async () => {
    const previousViewport = { width: window.innerWidth, height: window.innerHeight };
    await page.viewport(375, 720);
    try {
      const picker = await mount(html`
        <ds-date-picker
          value="2024-03-15"
          months="2"
          label="Start date"
        ></ds-date-picker>
      `);
      await openPicker(picker);

      const popover = picker.shadowRoot?.querySelector('[part="popover"]');
      const field = picker.shadowRoot?.querySelector('[part="field"]');
      if (!(popover instanceof HTMLElement) || !(field instanceof HTMLElement)) {
        throw new Error('open popover or field missing');
      }

      const popoverRect = popover.getBoundingClientRect();
      const fieldRect = field.getBoundingClientRect();
      expect(window.innerWidth).toBe(375);
      expect(popoverRect.left).toBeGreaterThanOrEqual(0);
      expect(popoverRect.right).toBeLessThanOrEqual(window.innerWidth);
      expect(popoverRect.left).toBeGreaterThanOrEqual(8 - 1);
      expect(popoverRect.right).toBeLessThanOrEqual(window.innerWidth - 8 + 1);
      expect(
        popoverRect.top >= fieldRect.bottom - 1 || popoverRect.bottom <= fieldRect.top + 1,
      ).toBe(true);

      const secondMonthDay = dayOf(picker, '2024-04-02');
      secondMonthDay.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const dayRect = secondMonthDay.getBoundingClientRect();
      expect(dayRect.left).toBeGreaterThanOrEqual(0);
      expect(dayRect.right).toBeLessThanOrEqual(window.innerWidth);
      expect(dayRect.width).toBeGreaterThan(0);
      expect(dayRect.height).toBeGreaterThan(0);

      secondMonthDay.click();
      await picker.updateComplete;
      expect(picker.value).toBe('2024-04-02');
      expect(picker.open).toBe(false);
    } finally {
      await page.viewport(previousViewport.width, previousViewport.height);
    }
  });

  test('enforces min-days and max-days through the composed calendar', async () => {
    const picker = await mount(html`
      <ds-date-picker
        mode="range"
        start-value="2024-03-01"
        end-value="2024-03-01"
        min-days="3"
        max-days="5"
        label="Stay length"
      ></ds-date-picker>
    `);
    await openPicker(picker);

    dayOf(picker, '2024-03-10').click();
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(picker.open).toBe(true);
    expect(dayOf(picker, '2024-03-11').getAttribute('aria-disabled')).toBe('true');
    expect(dayOf(picker, '2024-03-12').getAttribute('aria-disabled')).toBe('false');
    expect(dayOf(picker, '2024-03-15').getAttribute('aria-disabled')).toBe('true');

    dayOf(picker, '2024-03-11').click();
    await picker.updateComplete;
    expect(picker.endValue).toBe('2024-03-01');
    expect(picker.open).toBe(true);

    dayOf(picker, '2024-03-12').click();
    await picker.updateComplete;
    expect(picker.startValue).toBe('2024-03-10');
    expect(picker.endValue).toBe('2024-03-12');
    expect(picker.open).toBe(false);
  });

  test('blocks blackout endpoints and still spans them in a range', async () => {
    const picker = await mount(html`
      <ds-date-picker mode="range" label="Booking"></ds-date-picker>
    `);
    picker.disabledDates = ['2024-03-12'];
    picker.disabledDaysOfWeek = [0];
    picker.isDateDisabled = (iso) => iso === '2024-03-13';
    picker.startValue = '2024-03-01';
    await picker.updateComplete;
    await openPicker(picker);

    dayOf(picker, '2024-03-11').click();
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;

    expect(dayOf(picker, '2024-03-12').getAttribute('aria-disabled')).toBe('true');
    expect(dayOf(picker, '2024-03-13').getAttribute('aria-disabled')).toBe('true');
    expect(dayOf(picker, '2024-03-10').getAttribute('aria-disabled')).toBe('true');
    dayOf(picker, '2024-03-12').click();
    await picker.updateComplete;
    expect(picker.endValue).toBe('');
    expect(picker.open).toBe(true);

    dayOf(picker, '2024-03-14').click();
    await picker.updateComplete;
    expect(picker.startValue).toBe('2024-03-11');
    expect(picker.endValue).toBe('2024-03-14');
    expect(dayOf(picker, '2024-03-12').classList.contains('is-in-range')).toBe(true);
    expect(picker.open).toBe(false);
  });

  test('forwards named day slots, including dynamic add and remove', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" label="Stay dates">
        <span slot="day-2024-03-15">★</span>
      </ds-date-picker>
    `);
    await openPicker(picker);
    await picker.updateComplete;

    const slot = dayOf(picker, '2024-03-15').querySelector('slot');
    expect(slot?.getAttribute('name')).toBe('day-2024-03-15');
    const assigned = slot?.assignedNodes({ flatten: true }) ?? [];
    expect(assigned.some((node) => node.textContent?.includes('★'))).toBe(true);

    const extra = window.document.createElement('span');
    extra.setAttribute('slot', 'day-2024-03-16');
    extra.textContent = 'Hold';
    picker.append(extra);
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    const added = dayOf(picker, '2024-03-16').querySelector('slot[name="day-2024-03-16"]');
    expect(added).toBeTruthy();
    expect(
      added?.assignedNodes({ flatten: true }).some((node) => node.textContent?.includes('Hold')),
    ).toBe(true);

    extra.remove();
    await picker.updateComplete;
    await Promise.resolve();
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(picker.querySelector('[slot="day-2024-03-16"]')).toBeNull();
    expect(
      picker.shadowRoot?.querySelector('ds-calendar slot[name="day-2024-03-16"]'),
    ).toBeNull();
    const fallback = dayOf(picker, '2024-03-16').querySelector('slot[name="day-2024-03-16"]');
    expect(fallback?.assignedNodes() ?? []).toHaveLength(0);
  });

  test('forwards renderDay into the composed calendar', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" label="Nightly rates"></ds-date-picker>
    `);
    picker.renderDay = (ctx: DsCalendarDayContext) => {
      if (ctx.date === '2024-03-16') {
        return `$${ctx.day}`;
      }
      return null;
    };
    await picker.updateComplete;
    await openPicker(picker);
    expect(dayOf(picker, '2024-03-16').textContent).toContain('$16');
  });

  test('resets composed calendar values and restores focus after keyboard selection', async () => {
    render(html`
      <form id="reset-form">
        <ds-date-picker name="start" value="2024-03-15" label="Start"></ds-date-picker>
      </form>
    `);
    const form = document.querySelector('#reset-form') as HTMLFormElement;
    const picker = form.querySelector('ds-date-picker') as DsDatePicker;
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;

    await openPicker(picker);
    expect(activeDay(picker)).toBe(dayOf(picker, '2024-03-15'));
    await userEvent.keyboard('{ArrowRight}');
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    await userEvent.keyboard('{Enter}');
    await picker.updateComplete;
    expect(picker.value).toBe('2024-03-16');
    expect(picker.open).toBe(false);
    expect(picker.shadowRoot?.activeElement).toBe(inputOf(picker));

    form.reset();
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(picker.value).toBe('2024-03-15');
    expect(calendarOf(picker).value).toBe('2024-03-15');
  });

  test('shows a clear button only when clearable, valued, and editable', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" clearable label="Start date"></ds-date-picker>
    `);
    const clear = picker.shadowRoot?.querySelector('[part="clear"]');
    expect(clear).toBeInstanceOf(HTMLButtonElement);
    expect(clear?.getAttribute('aria-label')).toBe('Clear date');

    picker.clearable = false;
    await picker.updateComplete;
    expect(picker.shadowRoot?.querySelector('[part="clear"]')).toBeNull();

    picker.clearable = true;
    picker.disabled = true;
    await picker.updateComplete;
    expect(picker.shadowRoot?.querySelector('[part="clear"]')).toBeNull();

    picker.disabled = false;
    picker.readonly = true;
    await picker.updateComplete;
    expect(picker.shadowRoot?.querySelector('[part="clear"]')).toBeNull();

    picker.readonly = false;
    picker.value = '';
    await picker.updateComplete;
    expect(picker.shadowRoot?.querySelector('[part="clear"]')).toBeNull();
  });

  test('clears single and range values, restores focus, and updates FormData', async () => {
    render(html`
      <form id="clear-form">
        <ds-date-picker
          name="start"
          value="2024-03-15"
          clearable
          clear-label="Reset start"
          label="Start"
        ></ds-date-picker>
        <ds-date-picker
          name="trip"
          mode="range"
          start-value="2024-04-01"
          end-value="2024-04-05"
          clearable
          label="Trip"
        ></ds-date-picker>
      </form>
    `);
    const form = document.querySelector('#clear-form') as HTMLFormElement;
    const single = form.querySelector('ds-date-picker[name="start"]') as DsDatePicker;
    const range = form.querySelector('ds-date-picker[name="trip"]') as DsDatePicker;
    await single.updateComplete;
    await range.updateComplete;

    const events: DsDatePickerChangeEventDetail[] = [];
    single.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsDatePickerChangeEventDetail>).detail);
    });
    const clear = single.shadowRoot?.querySelector('[part="clear"]');
    if (!(clear instanceof HTMLButtonElement)) {
      throw new Error('clear button missing');
    }
    expect(clear.getAttribute('aria-label')).toBe('Reset start');
    clear.click();
    await single.updateComplete;
    expect(single.value).toBe('');
    expect(inputOf(single).value).toBe('');
    expect(single.shadowRoot?.activeElement).toBe(inputOf(single));
    expect(events[0]?.value).toBe('');
    expect(new FormData(form).get('start')).toBeNull();

    const rangeClear = range.shadowRoot?.querySelector('[part="clear"]');
    if (!(rangeClear instanceof HTMLButtonElement)) {
      throw new Error('range clear button missing');
    }
    rangeClear.click();
    await range.updateComplete;
    expect(range.startValue).toBe('');
    expect(range.endValue).toBe('');
    expect(inputOf(range).value).toBe('');
    expect(new FormData(form).get('trip')).toBeNull();
  });

  test('forwards caption dropdowns and emits month changes from the inner calendar', async () => {
    const picker = await mount(html`
      <ds-date-picker
        value="2024-03-15"
        caption-layout="dropdown"
        locale="en-US"
        min="2024-01-01"
        max="2024-12-31"
        label="Start date"
      ></ds-date-picker>
    `);
    await openPicker(picker);
    const calendar = calendarOf(picker);
    expect(calendar.captionLayout).toBe('dropdown');
    const month = calendar.shadowRoot?.querySelector('[part="month-select"]');
    const year = calendar.shadowRoot?.querySelector('[part="year-select"]');
    if (!(month instanceof HTMLSelectElement) || !(year instanceof HTMLSelectElement)) {
      throw new Error('picker caption dropdowns missing');
    }
    expect([...year.options].map((option) => option.value)).toEqual(['2024']);
    const monthEvents: Array<{ month: number; year: number }> = [];
    calendar.addEventListener('ds-month-change', (event) => {
      const detail = (event as CustomEvent<{ month: number; year: number }>).detail;
      monthEvents.push(detail);
    });
    month.value = '5';
    month.dispatchEvent(new Event('change', { bubbles: true }));
    await picker.updateComplete;
    await calendar.updateComplete;
    expect(calendar.displayMonth).toBe('2024-05');
    expect(dayOf(picker, '2024-05-15')).toBeTruthy();
    expect(monthEvents[0]?.month).toBe(5);
    expect(picker.open).toBe(true);
  });

  test('displays and parses locale dates while submitting ISO FormData', async () => {
    render(html`
      <form id="locale-form">
        <ds-date-picker
          id="en-picker"
          name="start"
          value="2024-03-15"
          locale="en-US"
          label="Start"
        ></ds-date-picker>
        <ds-date-picker
          id="de-picker"
          name="de"
          locale="de-DE"
          label="Datum"
        ></ds-date-picker>
        <ds-date-picker
          id="range-picker"
          name="trip"
          mode="range"
          locale="en-US"
          label="Trip"
        ></ds-date-picker>
      </form>
    `);
    const form = document.querySelector('#locale-form') as HTMLFormElement;
    const english = document.querySelector('#en-picker') as DsDatePicker;
    const german = document.querySelector('#de-picker') as DsDatePicker;
    const range = document.querySelector('#range-picker') as DsDatePicker;
    await english.updateComplete;
    await german.updateComplete;
    await range.updateComplete;

    expect(inputOf(english).value).toBe('03/15/2024');
    expect(new FormData(form).get('start')).toBe('2024-03-15');

    const germanInput = inputOf(german);
    germanInput.focus();
    await userEvent.type(germanInput, '15.03.2024');
    await userEvent.keyboard('{Enter}');
    await german.updateComplete;
    expect(german.value).toBe('2024-03-15');
    expect(inputOf(german).value).toBe('15.03.2024');
    expect(new FormData(form).get('de')).toBe('2024-03-15');

    germanInput.focus();
    await userEvent.clear(germanInput);
    await userEvent.type(germanInput, '2024-04-02');
    await userEvent.keyboard('{Enter}');
    await german.updateComplete;
    expect(german.value).toBe('2024-04-02');
    expect(inputOf(german).value).toBe('02.04.2024');

    germanInput.focus();
    await userEvent.clear(germanInput);
    await userEvent.type(germanInput, '30.02.2024');
    await userEvent.keyboard('{Enter}');
    await german.updateComplete;
    expect(german.value).toBe('2024-04-02');
    expect(germanInput.getAttribute('aria-invalid')).toBe('true');

    const rangeInput = inputOf(range);
    rangeInput.focus();
    await userEvent.type(rangeInput, '03/10/2024 – 03/14/2024');
    await userEvent.keyboard('{Enter}');
    await range.updateComplete;
    expect(range.startValue).toBe('2024-03-10');
    expect(range.endValue).toBe('2024-03-14');
    expect(inputOf(range).value).toBe('03/10/2024 – 03/14/2024');
    expect(new FormData(form).get('trip')).toBe('2024-03-10/2024-03-14');
  });

  test('rejects typed dates outside min and max', async () => {
    const picker = await mount(html`
      <ds-date-picker
        value="2024-03-15"
        min="2024-03-10"
        max="2024-03-20"
        locale="en-US"
        label="Bounded"
      ></ds-date-picker>
    `);
    const input = inputOf(picker);
    input.focus();
    await userEvent.clear(input);
    await userEvent.type(input, '03/01/2024');
    await userEvent.keyboard('{Enter}');
    await picker.updateComplete;
    expect(picker.value).toBe('2024-03-15');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  test('keeps Previous and Next focus inside the open popover', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" months="2" label="Start date"></ds-date-picker>
    `);
    await openPicker(picker);
    const next = calendarOf(picker).shadowRoot?.querySelector('[aria-label="Next month"]');
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('next month button missing');
    }
    next.focus();
    next.click();
    await picker.updateComplete;
    await calendarOf(picker).updateComplete;
    expect(calendarOf(picker).displayMonth).toBe('2024-04');
    expect(calendarOf(picker).shadowRoot?.activeElement).toBe(next);
    expect(picker.open).toBe(true);
  });

  test('rejects typed blackout dates in single mode', async () => {
    const single = await mount(html`
      <ds-date-picker
        value="2024-03-14"
        locale="en-US"
        label="Blackout check"
        .disabledDates=${['2024-03-15']}
      ></ds-date-picker>
    `);
    const singleInput = inputOf(single);
    singleInput.focus();
    await userEvent.clear(singleInput);
    await userEvent.type(singleInput, '03/15/2024');
    await userEvent.keyboard('{Enter}');
    await single.updateComplete;
    expect(single.value).toBe('2024-03-14');
    expect(singleInput.getAttribute('aria-invalid')).toBe('true');
  });

  test('rejects typed ranges outside min-days and max-days limits', async () => {
    const range = await mount(html`
      <ds-date-picker
        mode="range"
        start-value="2024-03-10"
        end-value="2024-03-14"
        min-days="3"
        max-days="5"
        locale="en-US"
        label="Range length check"
      ></ds-date-picker>
    `);
    const rangeInput = inputOf(range);
    rangeInput.focus();
    await userEvent.clear(rangeInput);
    await userEvent.type(rangeInput, '03/10/2024 - 03/11/2024');
    await userEvent.keyboard('{Enter}');
    await range.updateComplete;
    expect(range.startValue).toBe('2024-03-10');
    expect(range.endValue).toBe('2024-03-14');
    expect(rangeInput.getAttribute('aria-invalid')).toBe('true');
  });

  test('closes instead of immediately reopening on a real pointer click of the toggle button', async () => {
    const picker = await mount(html`
      <ds-date-picker value="2024-03-15" label="Pointer toggle"></ds-date-picker>
    `);
    const toggle = picker.shadowRoot?.querySelector('[part="toggle"]');
    if (!(toggle instanceof HTMLButtonElement)) {
      throw new Error('toggle button missing');
    }
    await userEvent.click(toggle);
    await picker.updateComplete;
    expect(picker.open).toBe(true);

    await userEvent.click(toggle);
    await picker.updateComplete;
    expect(picker.open).toBe(false);
  });
});
