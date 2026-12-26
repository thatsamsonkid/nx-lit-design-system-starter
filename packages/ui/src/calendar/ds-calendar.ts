import { LitElement, css, html, type TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createId } from '../internal/id.js';
import {
  addDays,
  addMonths,
  addYears,
  buildMonthGrid,
  civilDatesEqual,
  compareCivilDates,
  endOfWeek,
  clampDay,
  formatDayAriaLabel,
  formatIsoDate,
  formatMonthLong,
  formatMonthYear,
  formatWeekdayLong,
  formatWeekdayShort,
  normalizeFirstDayOfWeek,
  parseIsoDate,
  resolveLocale,
  seedViewDate,
  startOfWeek,
  todayCivilDate,
  weekdayOrder,
  type CivilDate,
} from '../date-picker/date-utils.js';
import type {
  DsDatePickerFirstDayOfWeek,
  DsDatePickerMode,
} from '../date-picker/ds-date-picker.js';
import {
  calendarYearRange,
  clampCaptionMonth,
  clampMonths,
  getDayDisabledReason,
  isDateInVisibleMonths,
  monthOverlapsBounds,
  normalizeDayLimit,
  normalizeDisabledDates,
  normalizeDisabledDaysOfWeek,
  visibleMonthWindows,
  type DsCalendarDisabledReason,
} from './calendar-utils.js';

export type DsCalendarMode = DsDatePickerMode;
export type DsCalendarFirstDayOfWeek = DsDatePickerFirstDayOfWeek;
export type DsCalendarCaptionLayout = 'label' | 'dropdown';

export interface DsCalendarDayContext {
  date: string;
  day: number;
  month: number;
  year: number;
  outsideMonth: boolean;
  today: boolean;
  selected: boolean;
  inRange: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  rangePreview: boolean;
  disabled: boolean;
  disabledReason?: DsCalendarDisabledReason;
}

export type DsCalendarDayRenderResult = TemplateResult | Node | string | null | undefined;

export interface DsCalendarChangeEventDetail {
  mode: DsCalendarMode;
  value: string;
  startValue: string;
  endValue: string;
}

export interface DsCalendarMonthChangeEventDetail {
  year: number;
  month: number;
  months: number;
  visibleMonths: Array<{ year: number; month: number }>;
}

interface CalendarRenderFrame {
  locale: string;
  min: CivilDate | null;
  max: CivilDate | null;
  bounds: { start: CivilDate | null; end: CivilDate | null };
  rangeFrom: CivilDate | null;
  rangeTo: CivilDate | null;
  weekdayHeaders: ReadonlyArray<{ short: string; long: string }>;
  visibleCount: number;
}

const firstDayConverter = {
  fromAttribute(value: string | null): DsCalendarFirstDayOfWeek {
    if (value === null || value === '') {
      return 0;
    }
    const parsed = Number(value);
    return normalizeFirstDayOfWeek(parsed) as DsCalendarFirstDayOfWeek;
  },
  toAttribute(value: DsCalendarFirstDayOfWeek): string {
    return String(normalizeFirstDayOfWeek(value));
  },
};

const modeConverter = {
  fromAttribute(value: string | null): DsCalendarMode {
    return value === 'range' ? 'range' : 'single';
  },
  toAttribute(value: DsCalendarMode): string {
    return value === 'range' ? 'range' : 'single';
  },
};

const monthsConverter = {
  fromAttribute(value: string | null): number {
    if (value === null || value === '') {
      return 1;
    }
    return clampMonths(Number(value));
  },
  toAttribute(value: number): string {
    return String(clampMonths(value));
  },
};

const optionalDayLimitConverter = {
  fromAttribute(value: string | null): number | undefined {
    if (value === null || value === '') {
      return undefined;
    }
    return normalizeDayLimit(Number(value));
  },
  toAttribute(value: number | undefined): string | null {
    const normalized = normalizeDayLimit(value);
    return normalized === undefined ? null : String(normalized);
  },
};

const captionLayoutConverter = {
  fromAttribute(value: string | null): DsCalendarCaptionLayout {
    return value === 'dropdown' ? 'dropdown' : 'label';
  },
  toAttribute(value: DsCalendarCaptionLayout): string {
    return value === 'dropdown' ? 'dropdown' : 'label';
  },
};

/**
 * Standalone inline calendar for single-date and range selection.
 *
 * Import `@acme-ds/ui/calendar` for the class, then
 * `@acme-ds/ui/calendar/define` to register `<ds-calendar>`.
 * Dates use timezone-safe ISO `YYYY-MM-DD` civil values.
 *
 * `mode="single"` writes `value`. `mode="range"` writes `start-value` and
 * `end-value`. `min-days` and `max-days` are inclusive civil-day counts:
 * a same-day range is 1 day and consecutive days are 2 days.
 *
 * Disabled or blackout dates (`min` / `max`, `disabledDates`,
 * `disabledDaysOfWeek`, `isDateDisabled`) are never selectable as a start
 * or end date. Ranges **can span those dates by default**, so a long
 * booking span may include blackout days that cannot be chosen as
 * endpoints. Spanned blackout days keep in-range styling plus the disabled
 * treatment.
 *
 * Custom day content uses sparse named slots `day-YYYY-MM-DD` or the
 * `renderDay` callback. Returning `null` or `undefined` from `renderDay`
 * falls back to `<slot name="day-YYYY-MM-DD">${day.day}</slot>`.
 * Each day button keeps a visually hidden full-date name so custom visible
 * content remains part of the accessible name.
 *
 * @tagname ds-calendar
 *
 * @slot day-YYYY-MM-DD - Optional custom content for one ISO day cell. Used when `renderDay` is absent or returns `null` / `undefined`.
 *
 * @csspart header - Shared previous/next navigation and caption.
 * @csspart month-select - Month dropdown shown when `caption-layout="dropdown"`.
 * @csspart year-select - Year dropdown shown when `caption-layout="dropdown"`.
 * @csspart grid - One month `role="grid"`.
 * @csspart day - Day button inside a grid cell.
 *
 * @cssprop --ds-calendar-max-width - Host max width. Defaults to `100%`.
 * @cssprop --ds-color-bg - Calendar surface.
 * @cssprop --ds-color-bg-subtle - Hover day and weekday header surface.
 * @cssprop --ds-color-fg - Caption and day text color.
 * @cssprop --ds-color-muted - Outside-month, weekday, and disabled day color.
 * @cssprop --ds-color-border - Calendar and navigation border.
 * @cssprop --ds-color-accent - Selected day fill and today marker.
 * @cssprop --ds-color-accent-subtle - In-range day surface.
 * @cssprop --ds-color-on-accent - Selected day text color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-1 - Compact day and weekday gap.
 * @cssprop --ds-space-2 - Header and month gap.
 * @cssprop --ds-space-3 - Calendar padding.
 * @cssprop --ds-space-4 - Multi-month gap.
 * @cssprop --ds-radius-sm - Day and navigation corner radius.
 * @cssprop --ds-radius-md - Calendar corner radius.
 * @cssprop --ds-radius-full - Today marker radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Weekday, day, and caption text size.
 * @cssprop --ds-font-weight-medium - Weekday weight.
 * @cssprop --ds-font-weight-semibold - Caption and selected day weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsCalendarChangeEventDetail>} ds-change - Fired when the user commits a different date or range. Not fired when `disabled` or `readonly`.
 * @fires {CustomEvent<DsCalendarMonthChangeEventDetail>} ds-month-change - Fired when the displayed months change through navigation or keyboard paging.
 */
export class DsCalendar extends LitElement {
  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = css`
    :host {
      display: inline-block;
      width: max-content;
      max-width: var(--ds-calendar-max-width, 100%);
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    :host([disabled]) .calendar {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .vh {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }

    .calendar {
      box-sizing: border-box;
      padding: var(--ds-space-3, 0.75rem);
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
    }

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ds-space-2, 0.5rem);
      margin-bottom: var(--ds-space-2, 0.5rem);
    }

    .caption {
      flex: 1 1 auto;
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-semibold, 600);
      text-align: center;
    }

    .caption-selects {
      display: flex;
      flex: 1 1 auto;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--ds-space-1, 0.25rem);
    }

    .caption-select {
      max-width: 100%;
      margin: 0;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-sm, 0.25rem);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    .caption-select:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .caption-select:disabled {
      cursor: not-allowed;
    }

    .nav {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2rem;
      height: 2rem;
      margin: 0;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-sm, 0.25rem);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      cursor: pointer;
    }

    .nav:focus-visible,
    .day:focus-visible,
    .caption-select:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .nav:disabled,
    .day[aria-disabled='true'] {
      cursor: not-allowed;
    }

    .months {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-4, 1rem);
    }

    .month {
      flex: 1 1 16rem;
      min-width: 16rem;
      max-width: 100%;
    }

    .month-caption {
      margin: 0 0 var(--ds-space-2, 0.5rem);
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-semibold, 600);
      text-align: center;
    }

    .month-caption.vh {
      margin: -1px;
    }

    .weekdays,
    .week {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: var(--ds-space-1, 0.25rem);
    }

    .weekdays {
      margin-bottom: var(--ds-space-1, 0.25rem);
    }

    .weekday {
      padding: var(--ds-space-1, 0.25rem) 0;
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
      text-align: center;
    }

    .grid {
      display: grid;
      gap: var(--ds-space-1, 0.25rem);
    }

    .day {
      position: relative;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: 100%;
      min-height: 2rem;
      margin: 0;
      border: 1px solid transparent;
      border-radius: var(--ds-radius-sm, 0.25rem);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-sm, 0.875rem);
      cursor: pointer;
    }

    .day.is-outside {
      color: var(--ds-color-muted, #4b5563);
    }

    .day.is-today {
      border-color: var(--ds-color-accent, #1d4ed8);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    .day.is-today::after {
      content: '';
      position: absolute;
      bottom: 0.15rem;
      width: 0.3rem;
      height: 0.3rem;
      border-radius: var(--ds-radius-full, 9999px);
      background: var(--ds-color-accent, #1d4ed8);
    }

    .day.is-in-range {
      background: var(--ds-color-accent-subtle, #dbeafe);
      border-radius: 0;
    }

    .day.is-preview {
      outline: 1px dashed var(--ds-color-accent, #1d4ed8);
      outline-offset: -2px;
    }

    .day.is-selected {
      background: var(--ds-color-accent, #1d4ed8);
      color: var(--ds-color-on-accent, #ffffff);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    .day.is-selected.is-today::after {
      background: var(--ds-color-on-accent, #ffffff);
    }

    .day:hover:not([aria-disabled='true']):not(.is-selected) {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .day[aria-disabled='true'] {
      color: var(--ds-color-muted, #4b5563);
      text-decoration: line-through;
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    .day.is-in-range[aria-disabled='true'] {
      background: var(--ds-color-accent-subtle, #dbeafe);
      text-decoration: line-through;
    }

    .empty {
      min-height: 2rem;
    }

    @media (forced-colors: active) {
      .nav:focus-visible,
      .day:focus-visible,
      .caption-select:focus-visible {
        outline-color: Highlight;
      }

      .day.is-selected {
        background: Highlight;
        color: HighlightText;
      }

      .day[aria-disabled='true'] {
        color: GrayText;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .day,
      .nav {
        transition: none;
      }
    }
  `;

  /** Single date or start/end range selection. */
  @property({ reflect: true, converter: modeConverter })
  mode: DsCalendarMode = 'single';

  /** Selected ISO date in `single` mode. */
  @property()
  value = '';

  /** Range start ISO date. */
  @property({ attribute: 'start-value' })
  startValue = '';

  /** Range end ISO date. */
  @property({ attribute: 'end-value' })
  endValue = '';

  /**
   * BCP 47 locale for month and weekday labels. An empty value falls back
   * deterministically to `en-US`.
   */
  @property({ reflect: true })
  locale = '';

  /** First weekday of the calendar grid. Sunday = 0. */
  @property({
    attribute: 'first-day-of-week',
    reflect: true,
    converter: firstDayConverter,
  })
  firstDayOfWeek: DsCalendarFirstDayOfWeek = 0;

  /** Number of months rendered side by side. Values below `1` clamp to `1`. */
  @property({ reflect: true, converter: monthsConverter })
  months = 1;

  /**
   * Caption presentation. `label` shows a localized month-year string.
   * `dropdown` shows native month and year `<select>` controls.
   */
  @property({
    attribute: 'caption-layout',
    reflect: true,
    converter: captionLayoutConverter,
  })
  captionLayout: DsCalendarCaptionLayout = 'label';

  /** Inclusive minimum ISO date. Days before this value are disabled. */
  @property({ reflect: true })
  min = '';

  /** Inclusive maximum ISO date. Days after this value are disabled. */
  @property({ reflect: true })
  max = '';

  /**
   * Optional minimum range length as an inclusive civil-day count.
   * A same-day range is 1 day; consecutive days are 2 days.
   */
  @property({
    attribute: 'min-days',
    reflect: true,
    converter: optionalDayLimitConverter,
  })
  minDays: number | undefined = undefined;

  /**
   * Optional maximum range length as an inclusive civil-day count.
   * A same-day range is 1 day; consecutive days are 2 days.
   */
  @property({
    attribute: 'max-days',
    reflect: true,
    converter: optionalDayLimitConverter,
  })
  maxDays: number | undefined = undefined;

  /** Disables navigation and selection and suppresses `ds-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents changing the selection while allowing keyboard navigation. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Optional accessible name for the calendar group. */
  @property()
  label = '';

  /**
   * ISO `YYYY-MM-DD` dates that cannot be chosen as a start, end, or single
   * value. Ranges may still span these dates.
   */
  @property({ attribute: false })
  disabledDates: readonly string[] | undefined = undefined;

  /**
   * Weekdays that cannot be chosen as endpoints. Sunday = 0 through
   * Saturday = 6. Ranges may still span these weekdays.
   */
  @property({ attribute: false })
  disabledDaysOfWeek: readonly number[] | undefined = undefined;

  /**
   * Predicate that marks ISO dates as blackout endpoints. Ranges may still
   * span dates for which this returns `true`.
   */
  @property({ attribute: false })
  isDateDisabled: ((isoDate: string) => boolean) | undefined = undefined;

  /**
   * Optional day-cell renderer. Return a Lit `TemplateResult`, `Node`, or
   * string. Return `null` or `undefined` to fall back to the named
   * `day-YYYY-MM-DD` slot.
   */
  @property({ attribute: false })
  renderDay: ((ctx: DsCalendarDayContext) => DsCalendarDayRenderResult) | undefined =
    undefined;

  /** ISO date that currently owns the roving tabindex. */
  @property({ attribute: false })
  focusedDate = '';

  /** ISO `YYYY-MM` of the first visible month. */
  @property({ attribute: false })
  displayMonth = '';

  /** Whether a range start is chosen and the end date is still pending. */
  get rangeSelecting(): boolean {
    return this.#rangeSelecting;
  }

  /** ISO date of the pending range start, or an empty string. */
  get pendingStartValue(): string {
    return this.#pendingStart ? formatIsoDate(this.#pendingStart) : '';
  }

  /** @internal */
  readonly #captionId = createId('ds-calendar-caption');

  /** @internal */
  #today: CivilDate | null = null;

  /** @internal */
  #viewYear = 2000;

  /** @internal */
  #viewMonth = 1;

  /** @internal */
  #focused: CivilDate = { year: 2000, month: 1, day: 1 };

  /** @internal */
  #pendingStart: CivilDate | null = null;

  /** @internal */
  #rangeSelecting = false;

  /** @internal */
  #previewDate: CivilDate | null = null;

  /** @internal */
  #viewSeeded = false;

  /** @internal */
  #restoreFocus = false;

  /** @internal */
  #disabledDateSet: ReadonlySet<string> = new Set();

  /** @internal */
  #disabledWeekdaySet: ReadonlySet<number> = new Set();

  /** @internal */
  #cachedDisabledDatesRef: readonly string[] | undefined = undefined;

  /** @internal */
  #cachedDisabledWeekdaysRef: readonly number[] | undefined = undefined;

  /** @internal */
  #cachedMinRaw = '';

  /** @internal */
  #cachedMinParsed: CivilDate | null = null;

  /** @internal */
  #cachedMaxRaw = '';

  /** @internal */
  #cachedMaxParsed: CivilDate | null = null;

  /** @internal */
  #cachedValueRaw = '';

  /** @internal */
  #cachedValueParsed: CivilDate | null = null;

  /** @internal */
  #cachedStartRaw = '';

  /** @internal */
  #cachedStartParsed: CivilDate | null = null;

  /** @internal */
  #cachedEndRaw = '';

  /** @internal */
  #cachedEndParsed: CivilDate | null = null;

  /** @internal */
  #captionSyncForced = true;

  /** @internal */
  #lastSyncedCaptionYear = -1;

  /** @internal */
  #lastSyncedCaptionMonth = -1;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#onKeyDown);
    super.disconnectedCallback();
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    this.months = clampMonths(this.months);
    this.minDays = normalizeDayLimit(this.minDays);
    this.maxDays = normalizeDayLimit(this.maxDays);
    if (this.#cachedDisabledDatesRef !== this.disabledDates) {
      this.#cachedDisabledDatesRef = this.disabledDates;
      this.#disabledDateSet = normalizeDisabledDates(this.disabledDates);
    }
    if (this.#cachedDisabledWeekdaysRef !== this.disabledDaysOfWeek) {
      this.#cachedDisabledWeekdaysRef = this.disabledDaysOfWeek;
      this.#disabledWeekdaySet = normalizeDisabledDaysOfWeek(this.disabledDaysOfWeek);
    }
    if (changed.has('captionLayout') || changed.has('min') || changed.has('max')) {
      this.#captionSyncForced = true;
    }
    if (!this.#viewSeeded) {
      this.#seedView();
    }
    this.#syncPublicViewState();
  }

  override firstUpdated(): void {
    this.#today = todayCivilDate();
    if (!this.#hasExplicitViewSeed()) {
      this.#seedView();
    }
    this.requestUpdate();
  }

  override updated(): void {
    if (
      this.captionLayout === 'dropdown' &&
      (this.#captionSyncForced ||
        this.#lastSyncedCaptionYear !== this.#viewYear ||
        this.#lastSyncedCaptionMonth !== this.#viewMonth)
    ) {
      this.#captionSyncForced = false;
      this.#lastSyncedCaptionYear = this.#viewYear;
      this.#lastSyncedCaptionMonth = this.#viewMonth;
      this.#syncCaptionSelects();
    }
    if (!this.#restoreFocus) {
      return;
    }
    this.#restoreFocus = false;
    const active = this.shadowRoot?.activeElement;
    if (
      active instanceof HTMLElement &&
      (active.classList.contains('nav') || active.classList.contains('caption-select'))
    ) {
      return;
    }
    this.#focusedDayButton()?.focus();
  }

  /** @internal */
  #syncCaptionSelects(): void {
    const monthSelect = this.shadowRoot?.querySelector('[part="month-select"]');
    if (monthSelect instanceof HTMLSelectElement) {
      const targetMonth = String(this.#viewMonth);
      if (monthSelect.value !== targetMonth) {
        monthSelect.value = targetMonth;
      }
    }
    const yearSelect = this.shadowRoot?.querySelector('[part="year-select"]');
    if (yearSelect instanceof HTMLSelectElement) {
      const targetYear = String(this.#viewYear);
      if (yearSelect.value !== targetYear) {
        yearSelect.value = targetYear;
      }
    }
  }

  /**
   * Clears an in-progress range selection without changing the committed
   * `startValue` / `endValue`. Used by composing controls such as
   * `<ds-date-picker>` when the popover closes or the form resets.
   */
  discardPendingSelection(): void {
    if (!this.#rangeSelecting && this.#pendingStart === null && this.#previewDate === null) {
      return;
    }
    this.#rangeSelecting = false;
    this.#pendingStart = null;
    this.#previewDate = null;
    this.requestUpdate();
  }

  /**
   * Moves the visible months and roving focus to the current selection,
   * `min`, or today. Used when a composing control opens the calendar.
   */
  revealSelection(): void {
    this.#seedView();
    this.requestUpdate();
  }

  override render() {
    const locale = resolveLocale(this.locale);
    const months = clampMonths(this.months);
    const visibleMonths = visibleMonthWindows(this.#viewYear, this.#viewMonth, months);
    const caption = this.#headerCaption(visibleMonths, locale);
    const groupLabel = this.label.trim() || 'Calendar';
    const min = this.#minDate();
    const max = this.#maxDate();
    const bounds = this.#selectionBounds();
    const hasOrderedRange =
      this.mode === 'range' && bounds.start !== null && bounds.end !== null;
    const rangeFrom = hasOrderedRange
      ? compareCivilDates(bounds.start!, bounds.end!) <= 0
        ? bounds.start!
        : bounds.end!
      : null;
    const rangeTo = hasOrderedRange
      ? compareCivilDates(bounds.start!, bounds.end!) <= 0
        ? bounds.end!
        : bounds.start!
      : null;
    const weekdayHeaders = weekdayOrder(this.firstDayOfWeek).map((day) => ({
      short: formatWeekdayShort(day, locale),
      long: formatWeekdayLong(day, locale),
    }));
    const frame: CalendarRenderFrame = {
      locale: locale,
      min: min,
      max: max,
      bounds: bounds,
      rangeFrom: rangeFrom,
      rangeTo: rangeTo,
      weekdayHeaders: weekdayHeaders,
      visibleCount: visibleMonths.length,
    };

    return html`
      <div
        class="calendar"
        role="group"
        aria-label=${groupLabel}
      >
        <div class="header" part="header">
          <button
            class="nav"
            type="button"
            aria-label="Previous month"
            ?disabled=${this.disabled}
            @click=${this.#onPrevMonth}
          >
            ‹
          </button>
          ${this.captionLayout === 'dropdown'
            ? this.#renderCaptionDropdowns(locale, caption, min, max)
            : html`<div class="caption" id=${this.#captionId} aria-live="polite">${caption}</div>`}
          <button
            class="nav"
            type="button"
            aria-label="Next month"
            ?disabled=${this.disabled}
            @click=${this.#onNextMonth}
          >
            ›
          </button>
        </div>
        <div class="months">
          ${visibleMonths.map((entry) =>
            this.#renderMonth(entry.year, entry.month, frame),
          )}
        </div>
      </div>
    `;
  }

  /** @internal */
  #renderCaptionDropdowns(
    locale: string,
    caption: string,
    min: CivilDate | null,
    max: CivilDate | null,
  ) {
    const years = calendarYearRange({
      viewYear: this.#viewYear,
      min,
      max,
    });
    const months = Array.from({ length: 12 }, (_, index) => index + 1);

    return html`
      <div class="caption caption-selects" id=${this.#captionId}>
        <span class="vh" aria-live="polite">${caption}</span>
        <select
          class="caption-select"
          part="month-select"
          aria-label="Month"
          ?disabled=${this.disabled}
          @change=${this.#onMonthSelect}
        >
          ${months.map((month) => {
            const enabled = monthOverlapsBounds(this.#viewYear, month, min, max);
            return html`
              <option
                value=${String(month)}
                ?selected=${month === this.#viewMonth}
                ?disabled=${!enabled}
              >
                ${formatMonthLong(month, locale)}
              </option>
            `;
          })}
        </select>
        <select
          class="caption-select"
          part="year-select"
          aria-label="Year"
          ?disabled=${this.disabled}
          @change=${this.#onYearSelect}
        >
          ${years.map(
            (year) => html`
              <option value=${String(year)} ?selected=${year === this.#viewYear}>
                ${year}
              </option>
            `,
          )}
        </select>
      </div>
    `;
  }

  /** @internal */
  #renderMonth(year: number, month: number, frame: CalendarRenderFrame) {
    const weeks = buildMonthGrid(year, month, this.firstDayOfWeek);
    const caption = formatMonthYear(year, month, frame.locale);
    const captionId = `${this.#captionId}-${year}-${month}`;
    const captionClass = frame.visibleCount === 1 ? 'month-caption vh' : 'month-caption';

    return html`
      <div class="month">
        <div class=${captionClass} id=${captionId}>${caption}</div>
        <div class="grid" part="grid" role="grid" aria-labelledby=${captionId}>
          <div class="weekdays" role="row">
            ${frame.weekdayHeaders.map(
              (weekdayHeader) => html`
                <div
                  class="weekday"
                  role="columnheader"
                  aria-label=${weekdayHeader.long}
                >
                  ${weekdayHeader.short}
                </div>
              `,
            )}
          </div>
          ${weeks.map(
            (week) => html`
              <div class="week" role="row">
                ${week.map((date) => this.#renderDayCell(date, year, month, frame))}
              </div>
            `,
          )}
        </div>
      </div>
    `;
  }

  /** @internal */
  #isDuplicateVisibleDay(date: CivilDate, year: number, month: number): boolean {
    if (date.month === month && date.year === year) {
      return false;
    }
    return isDateInVisibleMonths(date, this.#viewYear, this.#viewMonth, this.months);
  }

  /** @internal */
  #renderDayCell(
    date: CivilDate,
    year: number,
    month: number,
    frame: CalendarRenderFrame,
  ) {
    if (this.#isDuplicateVisibleDay(date, year, month)) {
      return html`<div class="empty" role="gridcell"></div>`;
    }

    const iso = formatIsoDate(date);
    const outsideMonth = date.month !== month || date.year !== year;
    const context = this.#dayContext(date, iso, outsideMonth, frame);
    const focused = civilDatesEqual(date, this.#focused);
    const classes = [
      'day',
      context.outsideMonth ? 'is-outside' : '',
      context.today ? 'is-today' : '',
      context.selected ? 'is-selected' : '',
      context.inRange && !context.selected ? 'is-in-range' : '',
      context.rangePreview && !context.selected ? 'is-preview' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return html`
      <div role="gridcell" aria-selected=${context.selected ? 'true' : 'false'}>
        <button
          class=${classes}
          part="day"
          type="button"
          data-iso=${iso}
          tabindex=${focused && !this.disabled ? 0 : -1}
          aria-disabled=${context.disabled || this.disabled ? 'true' : 'false'}
          aria-current=${ifDefined(context.today ? 'date' : undefined)}
          @click=${this.#onDayButtonClick}
          @focus=${this.#onDayButtonFocus}
          @pointerenter=${this.#onDayButtonPointerEnter}
        >
          <span class="vh">${this.#dayAriaLabel(date, frame.locale, context)}</span>
          ${this.#renderDayContent(date, iso, context)}
        </button>
      </div>
    `;
  }

  /** @internal */
  #renderDayContent(date: CivilDate, iso: string, context: DsCalendarDayContext) {
    const rendered = this.renderDay?.(context);
    if (rendered !== null && rendered !== undefined) {
      return rendered;
    }
    return html`<slot name="day-${iso}">${date.day}</slot>`;
  }

  /** @internal */
  #dayContext(
    date: CivilDate,
    iso: string,
    outsideMonth: boolean,
    frame: CalendarRenderFrame,
  ): DsCalendarDayContext {
    const reason = this.#disabledReason(date, frame.min, frame.max);
    const { bounds, rangeFrom, rangeTo } = frame;
    const selected = this.#isSelected(date, bounds);
    const inRange = Boolean(
      rangeFrom &&
        rangeTo &&
        compareCivilDates(date, rangeFrom) >= 0 &&
        compareCivilDates(date, rangeTo) <= 0,
    );
    return {
      date: iso,
      day: date.day,
      month: date.month,
      year: date.year,
      outsideMonth,
      today: this.#today !== null && civilDatesEqual(date, this.#today),
      selected,
      inRange,
      rangeStart: Boolean(bounds.start && civilDatesEqual(date, bounds.start)),
      rangeEnd: Boolean(bounds.end && civilDatesEqual(date, bounds.end) && this.mode === 'range'),
      rangePreview: Boolean(
        this.#rangeSelecting && this.#previewDate && civilDatesEqual(date, this.#previewDate),
      ),
      disabled: Boolean(reason) || this.disabled,
      disabledReason: reason,
    };
  }

  /** @internal */
  #dayAriaLabel(date: CivilDate, locale: string, context: DsCalendarDayContext): string {
    const parts = [formatDayAriaLabel(date, locale)];
    if (context.today) {
      parts.push('today');
    }
    if (context.rangeStart) {
      parts.push('range start');
    }
    if (context.rangeEnd) {
      parts.push('range end');
    }
    if (context.selected) {
      parts.push('selected');
    } else if (context.inRange) {
      parts.push('in range');
    }
    if (context.disabled) {
      parts.push('unavailable');
    }
    return parts.join(', ');
  }

  /** @internal */
  #headerCaption(
    windows: Array<{ year: number; month: number }>,
    locale: string,
  ): string {
    const first = windows[0];
    const last = windows[windows.length - 1];
    if (!first || !last) {
      return '';
    }
    if (windows.length === 1) {
      return formatMonthYear(first.year, first.month, locale);
    }
    return `${formatMonthYear(first.year, first.month, locale)} – ${formatMonthYear(last.year, last.month, locale)}`;
  }

  /** @internal */
  #minDate(): CivilDate | null {
    if (this.#cachedMinRaw !== this.min) {
      this.#cachedMinRaw = this.min;
      this.#cachedMinParsed = parseIsoDate(this.min);
    }
    return this.#cachedMinParsed;
  }

  /** @internal */
  #maxDate(): CivilDate | null {
    if (this.#cachedMaxRaw !== this.max) {
      this.#cachedMaxRaw = this.max;
      this.#cachedMaxParsed = parseIsoDate(this.max);
    }
    return this.#cachedMaxParsed;
  }

  /** @internal */
  #valueDate(): CivilDate | null {
    if (this.#cachedValueRaw !== this.value) {
      this.#cachedValueRaw = this.value;
      this.#cachedValueParsed = parseIsoDate(this.value);
    }
    return this.#cachedValueParsed;
  }

  /** @internal */
  #startValueDate(): CivilDate | null {
    if (this.#cachedStartRaw !== this.startValue) {
      this.#cachedStartRaw = this.startValue;
      this.#cachedStartParsed = parseIsoDate(this.startValue);
    }
    return this.#cachedStartParsed;
  }

  /** @internal */
  #endValueDate(): CivilDate | null {
    if (this.#cachedEndRaw !== this.endValue) {
      this.#cachedEndRaw = this.endValue;
      this.#cachedEndParsed = parseIsoDate(this.endValue);
    }
    return this.#cachedEndParsed;
  }

  /** @internal */
  #disabledReason(
    date: CivilDate,
    min = this.#minDate(),
    max = this.#maxDate(),
  ): DsCalendarDisabledReason | undefined {
    return getDayDisabledReason(date, {
      min,
      max,
      disabledDates: this.disabledDates,
      disabledDaysOfWeek: this.disabledDaysOfWeek,
      disabledDateSet: this.#disabledDateSet,
      disabledWeekdaySet: this.#disabledWeekdaySet,
      isDateDisabled: this.isDateDisabled,
      pendingStart: this.#pendingStart,
      minDays: this.minDays,
      maxDays: this.maxDays,
      rangeSelecting: this.#rangeSelecting,
    });
  }

  /** @internal */
  #hasExplicitViewSeed(): boolean {
    return Boolean(this.#valueDate() || this.#startValueDate() || this.#minDate());
  }

  /** @internal */
  #seedView(): void {
    const seed = seedViewDate({
      value: this.mode === 'single' ? this.value : '',
      startValue: this.startValue,
      min: this.min,
      today: this.#today,
    });
    this.#viewYear = seed.year;
    this.#viewMonth = seed.month;
    this.#focused = seed;
    this.#viewSeeded = true;
    this.#syncPublicViewState();
  }

  /** @internal */
  #syncPublicViewState(): void {
    this.focusedDate = formatIsoDate(this.#focused);
    this.displayMonth = `${String(this.#viewYear).padStart(4, '0')}-${String(this.#viewMonth).padStart(2, '0')}`;
  }

  /** @internal */
  #selectionBounds(): { start: CivilDate | null; end: CivilDate | null } {
    if (this.mode === 'range') {
      if (this.#rangeSelecting) {
        return { start: this.#pendingStart, end: this.#previewDate };
      }
      return {
        start: this.#startValueDate(),
        end: this.#endValueDate(),
      };
    }
    const value = this.#valueDate();
    return { start: value, end: value };
  }

  /** @internal */
  #isSelected(
    date: CivilDate,
    bounds: { start: CivilDate | null; end: CivilDate | null },
  ): boolean {
    if (this.mode === 'range') {
      if (this.#rangeSelecting && this.#pendingStart) {
        return civilDatesEqual(date, this.#pendingStart);
      }
      return Boolean(
        (bounds.start && civilDatesEqual(date, bounds.start)) ||
          (bounds.end && civilDatesEqual(date, bounds.end)),
      );
    }
    return Boolean(bounds.start && civilDatesEqual(date, bounds.start));
  }

  /** @internal */
  #focusedDayButton(): HTMLButtonElement | null {
    const iso = formatIsoDate(this.#focused);
    const button = this.shadowRoot?.querySelector(`[part="day"][data-iso="${iso}"]`);
    return button instanceof HTMLButtonElement ? button : null;
  }

  /** @internal */
  #ensureVisible(date: CivilDate): boolean {
    const months = clampMonths(this.months);
    if (isDateInVisibleMonths(date, this.#viewYear, this.#viewMonth, months)) {
      return false;
    }
    const firstIndex = this.#viewYear * 12 + (this.#viewMonth - 1);
    const dateIndex = date.year * 12 + (date.month - 1);
    if (dateIndex < firstIndex) {
      this.#viewYear = date.year;
      this.#viewMonth = date.month;
      return true;
    }
    const last = addMonths({ year: this.#viewYear, month: this.#viewMonth, day: 1 }, months - 1);
    const lastIndex = last.year * 12 + (last.month - 1);
    if (dateIndex > lastIndex) {
      const shifted = addMonths({ year: date.year, month: date.month, day: 1 }, -(months - 1));
      this.#viewYear = shifted.year;
      this.#viewMonth = shifted.month;
      return true;
    }
    return false;
  }

  /** @internal */
  #moveFocus(next: CivilDate): void {
    this.#focused = next;
    const monthsChanged = this.#ensureVisible(next);
    if (this.#rangeSelecting) {
      this.#previewDate = next;
    }
    this.#syncPublicViewState();
    this.#restoreFocus = true;
    this.requestUpdate();
    if (monthsChanged) {
      this.#dispatchMonthChange();
    }
  }

  /** @internal */
  #jumpToMonth(year: number, month: number): void {
    if (this.disabled) {
      return;
    }
    const next = clampCaptionMonth(year, month, this.#minDate(), this.#maxDate());
    if (next.year === this.#viewYear && next.month === this.#viewMonth) {
      this.requestUpdate();
      return;
    }
    this.#viewYear = next.year;
    this.#viewMonth = next.month;
    this.#focused = clampDay(next.year, next.month, this.#focused.day);
    this.#ensureVisible(this.#focused);
    this.#syncPublicViewState();
    this.#dispatchMonthChange();
    this.requestUpdate();
  }

  /** @internal */
  #shiftWindow(amount: number): void {
    if (this.disabled) {
      return;
    }
    const nextView = addMonths(
      { year: this.#viewYear, month: this.#viewMonth, day: 1 },
      amount,
    );
    this.#viewYear = nextView.year;
    this.#viewMonth = nextView.month;
    const focusedMonth = addMonths(this.#focused, amount);
    this.#focused = focusedMonth;
    this.#ensureVisible(this.#focused);
    this.#syncPublicViewState();
    this.#dispatchMonthChange();
    this.requestUpdate();
  }

  /** @internal */
  #selectDate(date: CivilDate): void {
    if (this.disabled || this.readonly || this.#disabledReason(date)) {
      return;
    }

    if (this.mode === 'range') {
      if (!this.#rangeSelecting || !this.#pendingStart) {
        this.#pendingStart = date;
        this.#rangeSelecting = true;
        this.#previewDate = date;
        this.#focused = date;
        this.#ensureVisible(date);
        this.#syncPublicViewState();
        this.#restoreFocus = true;
        this.requestUpdate();
        return;
      }

      let start = this.#pendingStart;
      let end = date;
      if (compareCivilDates(end, start) < 0) {
        const swap = start;
        start = end;
        end = swap;
      }
      const nextStart = formatIsoDate(start);
      const nextEnd = formatIsoDate(end);
      const changed = this.startValue !== nextStart || this.endValue !== nextEnd;
      this.startValue = nextStart;
      this.endValue = nextEnd;
      this.value = '';
      this.#rangeSelecting = false;
      this.#pendingStart = null;
      this.#previewDate = null;
      this.#focused = date;
      const monthsChanged = this.#ensureVisible(date);
      this.#syncPublicViewState();
      if (changed) {
        this.#dispatchChange();
      }
      if (monthsChanged) {
        this.#dispatchMonthChange();
      }
      this.#restoreFocus = true;
      this.requestUpdate();
      return;
    }

    const next = formatIsoDate(date);
    const changed = this.value !== next;
    this.value = next;
    this.startValue = '';
    this.endValue = '';
    this.#focused = date;
    const monthsChanged = this.#ensureVisible(date);
    this.#syncPublicViewState();
    if (changed) {
      this.#dispatchChange();
    }
    if (monthsChanged) {
      this.#dispatchMonthChange();
    }
    this.#restoreFocus = true;
    this.requestUpdate();
  }

  /** @internal */
  #dispatchChange(): void {
    if (this.disabled || this.readonly) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsCalendarChangeEventDetail>('ds-change', {
        bubbles: true,
        composed: true,
        detail: {
          mode: this.mode,
          value: this.value,
          startValue: this.startValue,
          endValue: this.endValue,
        },
      }),
    );
  }

  /** @internal */
  #dispatchMonthChange(): void {
    if (this.disabled) {
      return;
    }
    const months = clampMonths(this.months);
    this.dispatchEvent(
      new CustomEvent<DsCalendarMonthChangeEventDetail>('ds-month-change', {
        bubbles: true,
        composed: true,
        detail: {
          year: this.#viewYear,
          month: this.#viewMonth,
          months,
          visibleMonths: visibleMonthWindows(this.#viewYear, this.#viewMonth, months),
        },
      }),
    );
  }

  /** @internal */
  #onPrevMonth = (): void => {
    this.#shiftWindow(-1);
  };

  /** @internal */
  #onNextMonth = (): void => {
    this.#shiftWindow(1);
  };

  /** @internal */
  #onMonthSelect = (event: Event): void => {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    this.#captionSyncForced = true;
    this.#jumpToMonth(this.#viewYear, Number(select.value));
  };

  /** @internal */
  #onYearSelect = (event: Event): void => {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    this.#captionSyncForced = true;
    this.#jumpToMonth(Number(select.value), this.#viewMonth);
  };

  /** @internal */
  #dateFromButtonEvent(event: Event): CivilDate | null {
    const target = event.currentTarget;
    if (!(target instanceof HTMLButtonElement)) {
      return null;
    }
    const iso = target.dataset.iso;
    return iso ? parseIsoDate(iso) : null;
  }

  /** @internal */
  #onDayButtonClick = (event: MouseEvent): void => {
    const date = this.#dateFromButtonEvent(event);
    if (date) {
      this.#onDayClick(date, event);
    }
  };

  /** @internal */
  #onDayButtonFocus = (event: FocusEvent): void => {
    const date = this.#dateFromButtonEvent(event);
    if (date) {
      this.#onDayFocus(date);
    }
  };

  /** @internal */
  #onDayButtonPointerEnter = (event: PointerEvent): void => {
    const date = this.#dateFromButtonEvent(event);
    if (date) {
      this.#onDayPreview(date);
    }
  };

  /** @internal */
  #onDayClick(date: CivilDate, event: MouseEvent): void {
    if (this.disabled) {
      event.preventDefault();
      return;
    }
    this.#selectDate(date);
  }

  /** @internal */
  #onDayFocus(date: CivilDate): void {
    this.#focused = date;
    const monthsChanged = this.#ensureVisible(date);
    this.#syncPublicViewState();
    if (monthsChanged) {
      this.#restoreFocus = true;
      this.#dispatchMonthChange();
      this.requestUpdate();
      return;
    }
    if (this.#rangeSelecting) {
      if (this.#previewDate && civilDatesEqual(this.#previewDate, date)) {
        return;
      }
      this.#previewDate = date;
      this.requestUpdate();
    }
  }

  /** @internal */
  #onDayPreview(date: CivilDate): void {
    if (!this.#rangeSelecting) {
      return;
    }
    if (this.#previewDate && civilDatesEqual(this.#previewDate, date)) {
      return;
    }
    this.#previewDate = date;
    this.requestUpdate();
  }

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    if (this.disabled) {
      return;
    }

    const active = this.shadowRoot?.activeElement;
    if (!(active instanceof HTMLElement) || active.getAttribute('part') !== 'day') {
      return;
    }

    const key = event.key;
    if (key === 'ArrowLeft') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focused, -1));
      return;
    }
    if (key === 'ArrowRight') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focused, 1));
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focused, -7));
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focused, 7));
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      this.#moveFocus(startOfWeek(this.#focused, this.firstDayOfWeek));
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this.#moveFocus(endOfWeek(this.#focused, this.firstDayOfWeek));
      return;
    }
    if (key === 'PageUp') {
      event.preventDefault();
      this.#moveFocus(
        event.shiftKey ? addYears(this.#focused, -1) : addMonths(this.#focused, -1),
      );
      return;
    }
    if (key === 'PageDown') {
      event.preventDefault();
      this.#moveFocus(
        event.shiftKey ? addYears(this.#focused, 1) : addMonths(this.#focused, 1),
      );
      return;
    }
    if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      this.#selectDate(this.#focused);
    }
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-calendar': DsCalendar;
  }
}
