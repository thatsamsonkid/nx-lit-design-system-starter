import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { FloatingSession } from '../internal/floating.js';
import { FormAssociatedController } from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';
import {
  addDays,
  addMonths,
  addYears,
  buildMonthGrid,
  civilDatesEqual,
  compareCivilDates,
  endOfWeek,
  formatDayAriaLabel,
  formatIsoDate,
  formatIsoRange,
  formatMonthYear,
  formatWeekdayLong,
  formatWeekdayShort,
  isDateInRange,
  isOutOfBounds,
  normalizeFirstDayOfWeek,
  parseIsoDate,
  parseIsoRange,
  resolveLocale,
  seedViewDate,
  startOfWeek,
  todayCivilDate,
  weekdayOrder,
  type CivilDate,
} from './date-utils.js';

export type DsDatePickerMode = 'single' | 'range';

export type DsDatePickerFirstDayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DsDatePickerChangeEventDetail {
  value: string;
  startValue: string;
  endValue: string;
  originalEvent: Event;
}

type ToggleLikeEvent = Event & {
  newState?: string;
};

const firstDayConverter = {
  fromAttribute(value: string | null): DsDatePickerFirstDayOfWeek {
    if (value === null || value === '') {
      return 0;
    }
    const parsed = Number(value);
    return normalizeFirstDayOfWeek(parsed) as DsDatePickerFirstDayOfWeek;
  },
  toAttribute(value: DsDatePickerFirstDayOfWeek): string {
    return String(normalizeFirstDayOfWeek(value));
  },
};

const modeConverter = {
  fromAttribute(value: string | null): DsDatePickerMode {
    return value === 'range' ? 'range' : 'single';
  },
  toAttribute(value: DsDatePickerMode): string {
    return value === 'range' ? 'range' : 'single';
  },
};

/**
 * A form-associated date picker with a typed ISO field and a one-month
 * calendar dialog. `mode="single"` submits `YYYY-MM-DD`. `mode="range"`
 * submits `YYYY-MM-DD/YYYY-MM-DD` when both endpoints are set.
 *
 * Import `@acme-ds/ui/date-picker` for the class, then
 * `@acme-ds/ui/date-picker/define` to register `<ds-date-picker>`.
 * HTML `value`, `start-value`, and `end-value` attributes seed reset
 * defaults; live edits update properties without rewriting those attributes.
 * `ds-change` and `ds-close` are not added to the global
 * `HTMLElementEventMap` because other controls emit different detail shapes.
 *
 * @tagname ds-date-picker
 *
 * @slot label - Visible field label. Takes precedence over the `label` property.
 * @slot help - Helper description associated with the field.
 * @slot error - Validation error text.
 *
 * @csspart label - The field label.
 * @csspart field - Wrapper around the text input and calendar toggle.
 * @csspart input - Native text input for ISO dates.
 * @csspart toggle - Button that opens the calendar dialog.
 * @csspart popover - Popover surface that hosts the dialog.
 * @csspart calendar - Calendar dialog body.
 * @csspart header - Month caption and previous/next controls.
 * @csspart grid - Calendar `role="grid"`.
 * @csspart day - Day button inside a grid cell.
 * @csspart help - Helper text container.
 * @csspart error - Error text container.
 *
 * @cssprop --ds-color-bg - Field and calendar surface.
 * @cssprop --ds-color-bg-subtle - Disabled field surface and weekday header.
 * @cssprop --ds-color-fg - Label, input, and day text color.
 * @cssprop --ds-color-muted - Placeholder, help, and outside-month day color.
 * @cssprop --ds-color-border - Field and calendar border.
 * @cssprop --ds-color-border-strong - Hover field border.
 * @cssprop --ds-color-accent - Selected day fill and today marker.
 * @cssprop --ds-color-accent-hover - Selected day hover fill.
 * @cssprop --ds-color-accent-subtle - In-range day surface.
 * @cssprop --ds-color-on-accent - Selected day text color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-color-danger - Invalid border and error text color.
 * @cssprop --ds-shadow-md - Calendar elevation.
 * @cssprop --ds-space-1 - Compact label, help, and day gap.
 * @cssprop --ds-space-2 - Default field padding and calendar gap.
 * @cssprop --ds-space-3 - Comfortable field padding.
 * @cssprop --ds-space-4 - Calendar padding.
 * @cssprop --ds-radius-sm - Day corner radius.
 * @cssprop --ds-radius-md - Field and calendar corner radius.
 * @cssprop --ds-radius-full - Today marker radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Label, help, weekday, and day text size.
 * @cssprop --ds-font-size-md - Input text size.
 * @cssprop --ds-font-weight-medium - Label weight.
 * @cssprop --ds-font-weight-semibold - Caption and selected day weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsDatePickerChangeEventDetail>} ds-change - Fired when the user commits a different date or range. Not fired when `disabled` or `readonly`.
 * @fires {CustomEvent<void>} ds-open - Fired after the calendar opens. Not fired when `disabled`.
 * @fires {CustomEvent<void>} ds-close - Fired after the calendar closes. Not fired when `disabled`.
 */
export class DsDatePicker extends LitElement {
  static readonly formAssociated = true;

  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = css`
    :host {
      display: inline-flex;
      flex-direction: column;
      gap: var(--ds-space-1, 0.25rem);
      min-width: 16rem;
      max-width: 100%;
      vertical-align: middle;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    :host([disabled]),
    :host(:state(--disabled)) {
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    label {
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
    }

    .field {
      display: flex;
      align-items: center;
      gap: var(--ds-space-2, 0.5rem);
      box-sizing: border-box;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
      padding: var(--ds-space-2, 0.5rem) var(--ds-space-3, 0.75rem);
    }

    .field:hover:not(.is-disabled) {
      border-color: var(--ds-color-border-strong, #6b7280);
    }

    .field:focus-within {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    :host([invalid]) .field,
    .field.is-invalid {
      border-color: var(--ds-color-danger, #b91c1c);
    }

    :host([readonly]) .field,
    :host([disabled]) .field,
    :host(:state(--disabled)) .field,
    .field.is-disabled {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    input {
      flex: 1 1 auto;
      min-width: 0;
      margin: 0;
      border: 0;
      padding: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-md, 1rem);
      outline: none;
    }

    input::placeholder {
      color: var(--ds-color-muted, #4b5563);
    }

    input:disabled {
      cursor: not-allowed;
    }

    .toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 1.75rem;
      height: 1.75rem;
      margin: 0;
      border: 0;
      border-radius: var(--ds-radius-sm, 0.25rem);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .toggle:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .toggle:disabled {
      cursor: not-allowed;
    }

    .toggle-icon {
      width: 0.9rem;
      height: 0.9rem;
      border: 1.5px solid currentColor;
      border-radius: 0.15rem;
      box-shadow: inset 0 0.28rem 0 currentColor;
    }

    .popover {
      position: fixed;
      inset: auto;
      z-index: 1;
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;
    }

    .popover:not(:popover-open):not([data-open]) {
      display: none;
    }

    .calendar {
      box-sizing: border-box;
      min-width: 18rem;
      padding: var(--ds-space-3, 0.75rem);
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
      color: var(--ds-color-fg, #111827);
      box-shadow: var(--ds-shadow-md, 0 4px 12px rgb(17 24 39 / 0.12));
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

    .nav:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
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

    .day:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 1px;
    }

    .day[aria-disabled='true'] {
      color: var(--ds-color-muted, #4b5563);
      text-decoration: line-through;
      cursor: not-allowed;
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    .help,
    .error {
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    .help {
      color: var(--ds-color-muted, #4b5563);
    }

    .error {
      color: var(--ds-color-danger, #b91c1c);
    }

    [hidden] {
      display: none;
    }

    @media (forced-colors: active) {
      .field:focus-within,
      .toggle:focus-visible,
      .nav:focus-visible,
      .day:focus-visible {
        outline-color: Highlight;
      }

      .day.is-selected {
        background: Highlight;
        color: HighlightText;
      }
    }
  `;

  /** Form submission key. */
  @property({ reflect: true })
  name = '';

  /** Single date or start/end range selection. */
  @property({ reflect: true, converter: modeConverter })
  mode: DsDatePickerMode = 'single';

  /**
   * Selected ISO date in `single` mode. The HTML `value` attribute seeds the
   * reset default and is not rewritten when the user changes the date.
   */
  @property()
  value = '';

  /**
   * Range start ISO date. The HTML `start-value` attribute seeds the reset
   * default and is not rewritten when the user changes the range.
   */
  @property({ attribute: 'start-value' })
  startValue = '';

  /**
   * Range end ISO date. The HTML `end-value` attribute seeds the reset
   * default and is not rewritten when the user changes the range.
   */
  @property({ attribute: 'end-value' })
  endValue = '';

  /** Inclusive minimum ISO date. Days before this value are disabled. */
  @property({ reflect: true })
  min = '';

  /** Inclusive maximum ISO date. Days after this value are disabled. */
  @property({ reflect: true })
  max = '';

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
  firstDayOfWeek: DsDatePickerFirstDayOfWeek = 0;

  /** Whether the calendar dialog is open. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Disables the field and suppresses `ds-change`, `ds-open`, and `ds-close`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents changing the value while allowing the calendar to open. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Requires a complete date or range before submit. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Explicit host error state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Plain-text label used when the `label` slot is empty. */
  @property()
  label = '';

  /** Input placeholder. Empty uses an ISO hint for the current mode. */
  @property({ reflect: true })
  placeholder = '';

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #inputId = createId('ds-date-picker-input');

  /** @internal */
  readonly #labelId = createId('ds-date-picker-label');

  /** @internal */
  readonly #dialogId = createId('ds-date-picker-dialog');

  /** @internal */
  readonly #captionId = createId('ds-date-picker-caption');

  /** @internal */
  readonly #gridId = createId('ds-date-picker-grid');

  /** @internal */
  readonly #helpId = createId('ds-date-picker-help');

  /** @internal */
  readonly #errorId = createId('ds-date-picker-error');

  /** @internal */
  readonly #floating = new FloatingSession();

  /** @internal */
  #defaultValue: string | undefined;

  /** @internal */
  #defaultStartValue: string | undefined;

  /** @internal */
  #defaultEndValue: string | undefined;

  /** @internal */
  #formDisabled = false;

  /** @internal */
  #hasLabelSlot = false;

  /** @internal */
  #hasHelp = false;

  /** @internal */
  #hasErrorSlot = false;

  /** @internal */
  #userValidated = false;

  /** @internal */
  #announceError = false;

  /** @internal */
  #hasRendered = false;

  /** @internal */
  #today: CivilDate | null = null;

  /** @internal */
  #viewYear = 2000;

  /** @internal */
  #viewMonth = 1;

  /** @internal */
  #focusedDate: CivilDate = { year: 2000, month: 1, day: 1 };

  /** @internal */
  #draft = '';

  /** @internal */
  #editing = false;

  /** @internal */
  #typedInvalid = false;

  /** @internal */
  #pendingStart: CivilDate | null = null;

  /** @internal */
  #rangeSelecting = false;

  /** @internal */
  #previewDate: CivilDate | null = null;

  /** @internal */
  #committedStart = '';

  /** @internal */
  #committedEnd = '';

  /** @internal */
  #syncingPopover = false;

  /** @internal */
  #viewSeeded = false;

  /** Current constraint validation state from `ElementInternals`. */
  get validity(): ValidityState {
    return this.#form.validity;
  }

  /** Current validation message from `ElementInternals`. */
  get validationMessage(): string {
    return this.#form.validationMessage;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#captureDefaults();
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override disconnectedCallback(): void {
    this.#floating.stop();
    this.removeEventListener('keydown', this.#onKeyDown);
    super.disconnectedCallback();
  }

  override willUpdate(): void {
    this.#captureDefaults();
    if (!this.#viewSeeded) {
      this.#seedView();
    }
    // Reflect before render so FACE `formDisabledCallback` updates
    // `#formDisabled` before the inner control is rendered. Lit's default
    // reflection runs after `render()`, which left the inner control stale
    // after `disabled` flipped back to `false`.
    this.toggleAttribute('disabled', this.disabled);
  }

  override firstUpdated(): void {
    this.#today = todayCivilDate();
    if (!this.#hasExplicitViewSeed()) {
      this.#seedView();
    }
    this.requestUpdate();
    this.#syncPopover();
  }

  override updated(): void {
    this.#syncDisabledState();
    this.#syncFormState();
    this.#syncPopover();
    this.#hasRendered = true;
  }

  override render() {
    const showLabel = this.#hasLabelSlot || this.label.length > 0;
    const showError = this.#shouldShowError();
    const describedBy = this.#describedBy(showError);
    const locale = resolveLocale(this.locale);
    const weeks = buildMonthGrid(this.#viewYear, this.#viewMonth, this.firstDayOfWeek);
    const weekdays = weekdayOrder(this.firstDayOfWeek);
    const caption = formatMonthYear(this.#viewYear, this.#viewMonth, locale);

    return html`
      <label part="label" id=${this.#labelId} for=${this.#inputId} ?hidden=${!showLabel}>
        <slot name="label" @slotchange=${this.#onLabelSlotChange}>${this.label}</slot>
      </label>
      <div
        class="field ${this.#isDisabled ? 'is-disabled' : ''} ${this.#ariaInvalid ? 'is-invalid' : ''}"
        part="field"
      >
        <input
          part="input"
          id=${this.#inputId}
          type="text"
          inputmode="numeric"
          autocomplete="off"
          spellcheck="false"
          .value=${this.#editing ? this.#draft : this.#committedDisplay()}
          placeholder=${this.#placeholderText()}
          ?disabled=${this.#isDisabled}
          .readOnly=${this.readonly}
          aria-controls=${this.#dialogId}
          aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
          aria-required=${ifDefined(this.required ? 'true' : undefined)}
          aria-describedby=${ifDefined(describedBy)}
          @focus=${this.#onInputFocus}
          @input=${this.#onInput}
          @blur=${this.#onInputBlur}
          @keydown=${this.#onInputKeyDown}
        />
        <button
          class="toggle"
          part="toggle"
          type="button"
          aria-label="Choose date"
          aria-haspopup="dialog"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-controls=${this.#dialogId}
          ?disabled=${this.#isDisabled}
          @click=${this.#onToggleClick}
        >
          <span class="toggle-icon" aria-hidden="true"></span>
        </button>
      </div>
      <div
        class="popover"
        part="popover"
        popover="auto"
        @toggle=${this.#onPopoverToggle}
      >
        <div
          class="calendar"
          part="calendar"
          id=${this.#dialogId}
          role="dialog"
          aria-modal="false"
          aria-labelledby=${this.#captionId}
        >
          <div class="header" part="header">
            <button
              class="nav"
              type="button"
              aria-label="Previous month"
              @click=${this.#onPrevMonth}
            >
              ‹
            </button>
            <div class="caption" id=${this.#captionId} aria-live="polite">${caption}</div>
            <button
              class="nav"
              type="button"
              aria-label="Next month"
              @click=${this.#onNextMonth}
            >
              ›
            </button>
          </div>
          <div
            class="grid"
            part="grid"
            id=${this.#gridId}
            role="grid"
            aria-labelledby=${this.#captionId}
          >
            <div class="weekdays" role="row">
              ${weekdays.map(
                (day) => html`
                  <div
                    class="weekday"
                    role="columnheader"
                    aria-label=${formatWeekdayLong(day, locale)}
                  >
                    ${formatWeekdayShort(day, locale)}
                  </div>
                `,
              )}
            </div>
            ${weeks.map(
              (week) => html`
                <div class="week" role="row">
                  ${week.map((date) => this.#renderDay(date, locale))}
                </div>
              `,
            )}
          </div>
        </div>
      </div>
      <div class="help" part="help" id=${this.#helpId} ?hidden=${!this.#hasHelp}>
        <slot name="help" @slotchange=${this.#onHelpSlotChange}></slot>
      </div>
      <div
        class="error"
        part="error"
        id=${this.#errorId}
        ?hidden=${!showError}
        aria-live=${this.#announceError ? 'polite' : 'off'}
      >
        <slot name="error" @slotchange=${this.#onErrorSlotChange}
          >${showError ? this.#errorText() : ''}</slot
        >
      </div>
    `;
  }

  /** Opens the calendar dialog. */
  show(): void {
    if (this.#isDisabled) {
      return;
    }
    this.#openCalendar();
  }

  /** Closes the calendar dialog and returns focus to the field. */
  hide(): void {
    this.#closeCalendar(true);
  }

  /** Returns whether the control satisfies its constraints. */
  checkValidity(): boolean {
    this.#syncFormState();
    return this.#form.checkValidity();
  }

  /** Reports validity and focuses the input when invalid. */
  reportValidity(): boolean {
    this.#userValidated = true;
    this.#syncFormState();
    const valid = this.#form.reportValidity();
    if (!valid && this.#hasRendered) {
      this.#announceError = true;
      this.#input()?.focus();
    }
    this.requestUpdate();
    return valid;
  }

  /**
   * Sets a custom validation message. An empty string restores native
   * constraint validation.
   */
  setCustomValidity(message: string): void {
    this.#form.setCustomValidity(message);
    this.#syncFormState();
    this.requestUpdate();
  }

  /** @internal */
  formResetCallback(): void {
    this.#captureDefaults();
    this.value = this.#defaultValue ?? '';
    this.startValue = this.#defaultStartValue ?? '';
    this.endValue = this.#defaultEndValue ?? '';
    this.#resetInteractionState();
    this.#userValidated = false;
    this.#announceError = false;
    this.#typedInvalid = false;
    this.#form.setCustomValidity('');
    this.#closeCalendar(false);
    this.#seedView();
    this.#syncFormState();
  }

  /** @internal */
  formStateRestoreCallback(state: string | File | FormData | null): void {
    const restored = typeof state === 'string' ? state : '';
    if (this.mode === 'range') {
      const range = parseIsoRange(restored);
      this.startValue = range ? formatIsoDate(range.start) : '';
      this.endValue = range ? formatIsoDate(range.end) : '';
      this.value = '';
    } else {
      this.value = parseIsoDate(restored) ? restored : '';
      this.startValue = '';
      this.endValue = '';
    }
    this.#resetInteractionState();
    this.#syncFormState();
  }

  /** @internal */
  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    if (this.#isDisabled && this.open) {
      this.#closeCalendar(false);
    }
    this.#syncDisabledState();
    this.requestUpdate();
  }

  /** @internal */
  #renderDay(date: CivilDate, locale: string) {
    const iso = formatIsoDate(date);
    const outside = date.month !== this.#viewMonth || date.year !== this.#viewYear;
    const disabled = this.#isDayDisabled(date);
    const selected = this.#isSelected(date);
    const inRange = this.#isInDisplayedRange(date);
    const preview = this.#isPreview(date);
    const today = this.#today !== null && civilDatesEqual(date, this.#today);
    const focused = civilDatesEqual(date, this.#focusedDate);
    const classes = [
      'day',
      outside ? 'is-outside' : '',
      today ? 'is-today' : '',
      selected ? 'is-selected' : '',
      inRange && !selected ? 'is-in-range' : '',
      preview && !selected ? 'is-preview' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return html`
      <div role="gridcell" aria-selected=${selected ? 'true' : 'false'}>
        <button
          class=${classes}
          part="day"
          type="button"
          data-iso=${iso}
          tabindex=${focused ? 0 : -1}
          aria-disabled=${disabled ? 'true' : 'false'}
          aria-current=${ifDefined(today ? 'date' : undefined)}
          aria-label=${this.#dayAriaLabel(date, locale, {
            today,
            selected,
            inRange,
            disabled,
          })}
          @click=${(event: MouseEvent) => this.#onDayClick(date, event)}
          @focus=${() => this.#onDayFocus(date)}
          @pointerenter=${() => this.#onDayPreview(date)}
        >
          ${date.day}
        </button>
      </div>
    `;
  }

  /** @internal */
  #dayAriaLabel(
    date: CivilDate,
    locale: string,
    state: { today: boolean; selected: boolean; inRange: boolean; disabled: boolean },
  ): string {
    const parts = [formatDayAriaLabel(date, locale)];
    if (state.today) {
      parts.push('today');
    }
    if (state.selected) {
      parts.push('selected');
    } else if (state.inRange) {
      parts.push('in range');
    }
    if (state.disabled) {
      parts.push('unavailable');
    }
    return parts.join(', ');
  }

  /** @internal */
  get #isDisabled(): boolean {
    return this.disabled || this.#formDisabled;
  }

  /** @internal */
  get #ariaInvalid(): boolean {
    return this.invalid || this.#typedInvalid || (this.#userValidated && !this.validity.valid);
  }

  /** @internal */
  #minDate(): CivilDate | null {
    return parseIsoDate(this.min);
  }

  /** @internal */
  #maxDate(): CivilDate | null {
    return parseIsoDate(this.max);
  }

  /** @internal */
  #isDayDisabled(date: CivilDate): boolean {
    return isOutOfBounds(date, this.#minDate(), this.#maxDate());
  }

  /** @internal */
  #placeholderText(): string {
    if (this.placeholder) {
      return this.placeholder;
    }
    return this.mode === 'range' ? 'YYYY-MM-DD/YYYY-MM-DD' : 'YYYY-MM-DD';
  }

  /** @internal */
  #committedDisplay(): string {
    if (this.mode === 'range') {
      if (this.#rangeSelecting && this.#pendingStart) {
        return `${formatIsoDate(this.#pendingStart)}/`;
      }
      if (this.startValue && this.endValue) {
        return `${this.startValue}/${this.endValue}`;
      }
      return this.startValue;
    }
    return this.value;
  }

  /** @internal */
  #captureDefaults(): void {
    if (this.#defaultValue === undefined) {
      this.#defaultValue = this.getAttribute('value') ?? '';
      if (this.getAttribute('value') !== null && this.value === '') {
        this.value = this.#defaultValue;
      }
    }
    if (this.#defaultStartValue === undefined) {
      this.#defaultStartValue = this.getAttribute('start-value') ?? '';
      if (this.getAttribute('start-value') !== null && this.startValue === '') {
        this.startValue = this.#defaultStartValue;
      }
    }
    if (this.#defaultEndValue === undefined) {
      this.#defaultEndValue = this.getAttribute('end-value') ?? '';
      if (this.getAttribute('end-value') !== null && this.endValue === '') {
        this.endValue = this.#defaultEndValue;
      }
    }
  }

  /** @internal */
  #hasExplicitViewSeed(): boolean {
    return Boolean(
      parseIsoDate(this.value) || parseIsoDate(this.startValue) || parseIsoDate(this.min),
    );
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
    this.#focusedDate = seed;
    this.#viewSeeded = true;
  }

  /** @internal */
  #resetInteractionState(): void {
    this.#editing = false;
    this.#draft = '';
    this.#pendingStart = null;
    this.#rangeSelecting = false;
    this.#previewDate = null;
    this.#committedStart = this.startValue;
    this.#committedEnd = this.endValue;
  }

  /** @internal */
  #syncDisabledState(): void {
    this.#form.setCustomState('--disabled', this.#isDisabled);
  }

  /** @internal */
  #submittedValue(): string | null {
    if (this.#isDisabled) {
      return null;
    }
    if (this.mode === 'range') {
      const start = parseIsoDate(this.startValue);
      const end = parseIsoDate(this.endValue);
      if (!start || !end) {
        return null;
      }
      return formatIsoRange(start, end);
    }
    return parseIsoDate(this.value) ? this.value : null;
  }

  /** @internal */
  #syncFormState(): void {
    this.#form.setFormValue(this.#submittedValue());
    const anchor = this.#input() ?? undefined;
    const min = this.#minDate();
    const max = this.#maxDate();

    if (this.mode === 'range') {
      const start = parseIsoDate(this.startValue);
      const end = parseIsoDate(this.endValue);
      if ((this.startValue && !start) || (this.endValue && !end)) {
        this.#form.setValidity({ badInput: true }, 'Enter a valid date range.', anchor);
        return;
      }
      if (this.required && (!start || !end)) {
        this.#form.setValidity({ valueMissing: true }, 'Please select a date range.', anchor);
        return;
      }
      if (start && min && compareCivilDates(start, min) < 0) {
        this.#form.setValidity(
          { rangeUnderflow: true },
          `Date must be on or after ${this.min}.`,
          anchor,
        );
        return;
      }
      if (end && min && compareCivilDates(end, min) < 0) {
        this.#form.setValidity(
          { rangeUnderflow: true },
          `Date must be on or after ${this.min}.`,
          anchor,
        );
        return;
      }
      if (start && max && compareCivilDates(start, max) > 0) {
        this.#form.setValidity(
          { rangeOverflow: true },
          `Date must be on or before ${this.max}.`,
          anchor,
        );
        return;
      }
      if (end && max && compareCivilDates(end, max) > 0) {
        this.#form.setValidity(
          { rangeOverflow: true },
          `Date must be on or before ${this.max}.`,
          anchor,
        );
        return;
      }
      this.#form.setValidity({}, '', anchor);
      return;
    }

    const value = parseIsoDate(this.value);
    if (this.value && !value) {
      this.#form.setValidity({ badInput: true }, 'Enter a valid date.', anchor);
      return;
    }
    if (this.required && !value) {
      this.#form.setValidity({ valueMissing: true }, 'Please select a date.', anchor);
      return;
    }
    if (value && min && compareCivilDates(value, min) < 0) {
      this.#form.setValidity(
        { rangeUnderflow: true },
        `Date must be on or after ${this.min}.`,
        anchor,
      );
      return;
    }
    if (value && max && compareCivilDates(value, max) > 0) {
      this.#form.setValidity(
        { rangeOverflow: true },
        `Date must be on or before ${this.max}.`,
        anchor,
      );
      return;
    }
    this.#form.setValidity({}, '', anchor);
  }

  /** @internal */
  #errorText(): string {
    if (this.#typedInvalid) {
      return this.mode === 'range' ? 'Enter a valid date range.' : 'Enter a valid date.';
    }
    return this.validationMessage;
  }

  /** @internal */
  #shouldShowError(): boolean {
    if (this.invalid || this.#typedInvalid) {
      return this.#hasErrorSlot || this.validationMessage.length > 0 || this.#typedInvalid;
    }
    return this.#userValidated && !this.validity.valid;
  }

  /** @internal */
  #describedBy(showError: boolean): string | undefined {
    const ids: string[] = [];
    if (this.#hasHelp) {
      ids.push(this.#helpId);
    }
    if (showError) {
      ids.push(this.#errorId);
    }
    return ids.length > 0 ? ids.join(' ') : undefined;
  }

  /** @internal */
  #input(): HTMLInputElement | null {
    const input = this.shadowRoot?.querySelector('[part="input"]');
    return input instanceof HTMLInputElement ? input : null;
  }

  /** @internal */
  #field(): HTMLElement | null {
    const field = this.shadowRoot?.querySelector('[part="field"]');
    return field instanceof HTMLElement ? field : null;
  }

  /** @internal */
  #popover(): HTMLElement | null {
    const popover = this.shadowRoot?.querySelector('[part="popover"]');
    return popover instanceof HTMLElement ? popover : null;
  }

  /** @internal */
  #focusedDayButton(): HTMLButtonElement | null {
    const iso = formatIsoDate(this.#focusedDate);
    const button = this.shadowRoot?.querySelector(`[part="day"][data-iso="${iso}"]`);
    return button instanceof HTMLButtonElement ? button : null;
  }

  /** @internal */
  #selectionBounds(): { start: CivilDate | null; end: CivilDate | null } {
    if (this.mode === 'range') {
      if (this.#rangeSelecting) {
        return { start: this.#pendingStart, end: this.#previewDate };
      }
      return {
        start: parseIsoDate(this.startValue),
        end: parseIsoDate(this.endValue),
      };
    }
    const value = parseIsoDate(this.value);
    return { start: value, end: value };
  }

  /** @internal */
  #isSelected(date: CivilDate): boolean {
    if (this.mode === 'range') {
      if (this.#rangeSelecting && this.#pendingStart) {
        return civilDatesEqual(date, this.#pendingStart);
      }
      const start = parseIsoDate(this.startValue);
      const end = parseIsoDate(this.endValue);
      return Boolean(
        (start && civilDatesEqual(date, start)) || (end && civilDatesEqual(date, end)),
      );
    }
    const value = parseIsoDate(this.value);
    return Boolean(value && civilDatesEqual(date, value));
  }

  /** @internal */
  #isInDisplayedRange(date: CivilDate): boolean {
    if (this.mode !== 'range') {
      return false;
    }
    const bounds = this.#selectionBounds();
    return isDateInRange(date, bounds.start, bounds.end);
  }

  /** @internal */
  #isPreview(date: CivilDate): boolean {
    return Boolean(
      this.mode === 'range' &&
        this.#rangeSelecting &&
        this.#previewDate &&
        civilDatesEqual(date, this.#previewDate),
    );
  }

  /** @internal */
  #openCalendar(): void {
    if (this.#isDisabled) {
      return;
    }
    this.#committedStart = this.startValue;
    this.#committedEnd = this.endValue;
    this.#rangeSelecting = false;
    this.#pendingStart = null;
    this.#previewDate = null;
    const focus =
      (this.mode === 'range' ? parseIsoDate(this.startValue) : parseIsoDate(this.value)) ??
      this.#today ??
      seedViewDate({ min: this.min, today: this.#today });
    this.#focusedDate = focus;
    this.#viewYear = focus.year;
    this.#viewMonth = focus.month;
    const wasOpen = this.open;
    this.open = true;
    void this.updateComplete.then(() => {
      this.#focusedDayButton()?.focus();
    });
    if (!wasOpen && !this.#isDisabled) {
      this.dispatchEvent(
        new CustomEvent<void>('ds-open', {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /** @internal */
  #closeCalendar(restoreFocus: boolean): void {
    const wasOpen = this.open;
    this.open = false;
    this.#discardPendingRange();
    this.#floating.stop();
    if (restoreFocus) {
      void this.updateComplete.then(() => {
        this.#input()?.focus();
      });
    }
    if (wasOpen && !this.#isDisabled) {
      this.dispatchEvent(
        new CustomEvent<void>('ds-close', {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /** @internal */
  #discardPendingRange(): void {
    if (!this.#rangeSelecting) {
      this.#previewDate = null;
      return;
    }
    this.startValue = this.#committedStart;
    this.endValue = this.#committedEnd;
    this.#rangeSelecting = false;
    this.#pendingStart = null;
    this.#previewDate = null;
  }

  /** @internal */
  #syncPopover(): void {
    const popover = this.#popover();
    const field = this.#field();
    if (!popover || !field) {
      return;
    }

    if (this.#isDisabled && this.open) {
      this.open = false;
      return;
    }

    const shouldOpen = this.open && !this.#isDisabled;
    let isOpen = popover.hasAttribute('data-open');
    try {
      isOpen = isOpen || popover.matches(':popover-open');
    } catch {
      // `:popover-open` is unsupported in this engine.
    }

    if (shouldOpen && !isOpen) {
      this.#showPopover(popover, field);
      return;
    }
    if (!shouldOpen && isOpen) {
      this.#hidePopover(popover);
    } else if (shouldOpen) {
      this.#floating.start(field, popover, 'bottom');
    }
  }

  /** @internal */
  #showPopover(popover: HTMLElement, field: HTMLElement): void {
    this.#syncingPopover = true;
    if (typeof popover.showPopover === 'function') {
      try {
        popover.showPopover();
      } catch {
        popover.setAttribute('data-open', '');
      }
    } else {
      popover.setAttribute('data-open', '');
      popover.style.display = 'block';
    }
    this.#floating.start(field, popover, 'bottom');
    this.#syncingPopover = false;
  }

  /** @internal */
  #hidePopover(popover: HTMLElement): void {
    this.#syncingPopover = true;
    this.#floating.stop();
    if (typeof popover.hidePopover === 'function') {
      try {
        popover.hidePopover();
      } catch {
        popover.removeAttribute('data-open');
      }
    } else {
      popover.removeAttribute('data-open');
      popover.style.display = '';
    }
    this.#syncingPopover = false;
  }

  /** @internal */
  #moveFocus(next: CivilDate): void {
    this.#focusedDate = next;
    this.#viewYear = next.year;
    this.#viewMonth = next.month;
    if (this.#rangeSelecting) {
      this.#previewDate = next;
    }
    this.requestUpdate();
    void this.updateComplete.then(() => {
      this.#focusedDayButton()?.focus();
    });
  }

  /** @internal */
  #shiftMonth(amount: number): void {
    const next = addMonths(
      { year: this.#viewYear, month: this.#viewMonth, day: this.#focusedDate.day },
      amount,
    );
    this.#moveFocus(next);
  }

  /** @internal */
  #selectDate(date: CivilDate, originalEvent: Event): void {
    if (this.#isDisabled || this.readonly || this.#isDayDisabled(date)) {
      return;
    }

    if (this.mode === 'range') {
      if (!this.#rangeSelecting || !this.#pendingStart) {
        this.#committedStart = this.startValue;
        this.#committedEnd = this.endValue;
        this.#pendingStart = date;
        this.#rangeSelecting = true;
        this.#previewDate = date;
        this.#focusedDate = date;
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
      const changed = this.#committedStart !== nextStart || this.#committedEnd !== nextEnd;
      this.startValue = nextStart;
      this.endValue = nextEnd;
      this.#rangeSelecting = false;
      this.#pendingStart = null;
      this.#previewDate = null;
      this.#typedInvalid = false;
      this.#userValidated = true;
      this.#syncFormState();
      if (changed) {
        this.#dispatchChange(originalEvent);
      }
      this.#closeCalendar(true);
      return;
    }

    const next = formatIsoDate(date);
    const changed = this.value !== next;
    this.value = next;
    this.#typedInvalid = false;
    this.#userValidated = true;
    this.#syncFormState();
    if (changed) {
      this.#dispatchChange(originalEvent);
    }
    this.#closeCalendar(true);
  }

  /** @internal */
  #dispatchChange(originalEvent: Event): void {
    if (this.#isDisabled || this.readonly) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsDatePickerChangeEventDetail>('ds-change', {
        bubbles: true,
        composed: true,
        detail: {
          value: this.value,
          startValue: this.startValue,
          endValue: this.endValue,
          originalEvent,
        },
      }),
    );
  }

  /** @internal */
  #commitTypedValue(raw: string, originalEvent: Event): void {
    if (this.#isDisabled || this.readonly) {
      this.#editing = false;
      this.#draft = '';
      return;
    }

    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      const changed =
        this.mode === 'range'
          ? this.startValue !== '' || this.endValue !== ''
          : this.value !== '';
      this.value = '';
      this.startValue = '';
      this.endValue = '';
      this.#typedInvalid = false;
      this.#editing = false;
      this.#userValidated = true;
      this.#syncFormState();
      if (changed) {
        this.#dispatchChange(originalEvent);
      }
      this.requestUpdate();
      return;
    }

    if (this.mode === 'range') {
      const range = parseIsoRange(trimmed);
      if (!range) {
        this.#typedInvalid = true;
        this.#editing = false;
        this.#userValidated = true;
        this.requestUpdate();
        return;
      }
      const nextStart = formatIsoDate(range.start);
      const nextEnd = formatIsoDate(range.end);
      const changed = this.startValue !== nextStart || this.endValue !== nextEnd;
      this.startValue = nextStart;
      this.endValue = nextEnd;
      this.#typedInvalid = false;
      this.#editing = false;
      this.#userValidated = true;
      this.#syncFormState();
      if (changed) {
        this.#dispatchChange(originalEvent);
      }
      this.requestUpdate();
      return;
    }

    const parsed = parseIsoDate(trimmed);
    if (!parsed) {
      this.#typedInvalid = true;
      this.#editing = false;
      this.#userValidated = true;
      this.requestUpdate();
      return;
    }
    const next = formatIsoDate(parsed);
    const changed = this.value !== next;
    this.value = next;
    this.#typedInvalid = false;
    this.#editing = false;
    this.#userValidated = true;
    this.#syncFormState();
    if (changed) {
      this.#dispatchChange(originalEvent);
    }
    this.requestUpdate();
  }

  /** @internal */
  #onLabelSlotChange(event: Event): void {
    this.#hasLabelSlot = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onHelpSlotChange(event: Event): void {
    this.#hasHelp = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onErrorSlotChange(event: Event): void {
    this.#hasErrorSlot = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onInputFocus = (): void => {
    this.#editing = true;
    this.#draft = this.#committedDisplay();
  };

  /** @internal */
  #onInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    this.#editing = true;
    this.#draft = input.value;
    this.#typedInvalid = false;
  };

  /** @internal */
  #onInputBlur = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && this.shadowRoot?.contains(next)) {
      return;
    }
    if (this.#editing) {
      this.#commitTypedValue(this.#draft, event);
    }
    const wasInvalid = this.#userValidated && !this.validity.valid;
    this.#userValidated = true;
    this.#syncFormState();
    if (!wasInvalid && (!this.validity.valid || this.#typedInvalid) && this.#hasRendered) {
      this.#announceError = true;
    }
    this.requestUpdate();
  };

  /** @internal */
  #onInputKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.#commitTypedValue(this.#editing ? this.#draft : this.#committedDisplay(), event);
      return;
    }
    if (event.key === 'ArrowDown' && !this.open) {
      event.preventDefault();
      this.#openCalendar();
    }
  };

  /** @internal */
  #onToggleClick = (event: MouseEvent): void => {
    if (this.#isDisabled) {
      event.preventDefault();
      return;
    }
    if (this.open) {
      this.#closeCalendar(true);
      return;
    }
    this.#openCalendar();
  };

  /** @internal */
  #onPrevMonth = (): void => {
    this.#shiftMonth(-1);
  };

  /** @internal */
  #onNextMonth = (): void => {
    this.#shiftMonth(1);
  };

  /** @internal */
  #onDayClick(date: CivilDate, event: MouseEvent): void {
    this.#selectDate(date, event);
  }

  /** @internal */
  #onDayFocus(date: CivilDate): void {
    const monthChanged = date.month !== this.#viewMonth || date.year !== this.#viewYear;
    this.#focusedDate = date;
    if (monthChanged) {
      this.#viewYear = date.year;
      this.#viewMonth = date.month;
      void this.updateComplete.then(() => {
        this.#focusedDayButton()?.focus();
      });
      this.requestUpdate();
      return;
    }
    if (this.#rangeSelecting) {
      this.#previewDate = date;
      this.#syncDayPresentation();
    } else {
      this.#syncDayTabStops();
    }
  }

  /** @internal */
  #onDayPreview(date: CivilDate): void {
    if (!this.#rangeSelecting) {
      return;
    }
    this.#previewDate = date;
    this.#syncDayPresentation();
  }

  /** @internal */
  #syncDayTabStops(): void {
    const buttons = this.shadowRoot?.querySelectorAll('[part="day"]');
    if (!buttons) {
      return;
    }
    const focusedIso = formatIsoDate(this.#focusedDate);
    for (const node of buttons) {
      if (!(node instanceof HTMLButtonElement)) {
        continue;
      }
      node.tabIndex = node.dataset['iso'] === focusedIso ? 0 : -1;
    }
  }

  /** @internal */
  #syncDayPresentation(): void {
    const buttons = this.shadowRoot?.querySelectorAll('[part="day"]');
    if (!buttons) {
      return;
    }
    const focusedIso = formatIsoDate(this.#focusedDate);
    for (const node of buttons) {
      if (!(node instanceof HTMLButtonElement)) {
        continue;
      }
      const iso = node.dataset['iso'] ?? '';
      const date = parseIsoDate(iso);
      node.tabIndex = iso === focusedIso ? 0 : -1;
      if (!date) {
        continue;
      }
      const selected = this.#isSelected(date);
      const inRange = this.#isInDisplayedRange(date);
      const preview = this.#isPreview(date);
      node.classList.toggle('is-selected', selected);
      node.classList.toggle('is-in-range', inRange && !selected);
      node.classList.toggle('is-preview', preview && !selected);
      const cell = node.parentElement;
      if (cell) {
        cell.setAttribute('aria-selected', selected ? 'true' : 'false');
      }
    }
  }

  /** @internal */
  #onPopoverToggle = (event: Event): void => {
    if (this.#syncingPopover) {
      return;
    }
    const state = (event as ToggleLikeEvent).newState;
    if (state === 'closed' && this.open) {
      // Native light-dismiss (outside click) must not yank focus back to the
      // field. Escape, Enter, Space, day selection, and hide() restore focus
      // through their own #closeCalendar(true) calls.
      this.#closeCalendar(false);
    }
  };

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    if (this.#isDisabled) {
      return;
    }

    if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      event.stopPropagation();
      this.#closeCalendar(true);
      return;
    }

    if (!this.open) {
      return;
    }

    const active = this.shadowRoot?.activeElement;
    if (!(active instanceof HTMLElement) || active.getAttribute('part') !== 'day') {
      return;
    }

    const key = event.key;
    if (key === 'ArrowLeft') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focusedDate, -1));
      return;
    }
    if (key === 'ArrowRight') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focusedDate, 1));
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focusedDate, -7));
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      this.#moveFocus(addDays(this.#focusedDate, 7));
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      this.#moveFocus(startOfWeek(this.#focusedDate, this.firstDayOfWeek));
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this.#moveFocus(endOfWeek(this.#focusedDate, this.firstDayOfWeek));
      return;
    }
    if (key === 'PageUp') {
      event.preventDefault();
      this.#moveFocus(
        event.shiftKey ? addYears(this.#focusedDate, -1) : addMonths(this.#focusedDate, -1),
      );
      return;
    }
    if (key === 'PageDown') {
      event.preventDefault();
      this.#moveFocus(
        event.shiftKey ? addYears(this.#focusedDate, 1) : addMonths(this.#focusedDate, 1),
      );
      return;
    }
    if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      this.#selectDate(this.#focusedDate, event);
    }
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-date-picker': DsDatePicker;
  }
}
