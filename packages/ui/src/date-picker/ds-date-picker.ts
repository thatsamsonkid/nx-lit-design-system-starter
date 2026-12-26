import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import type {
  DsCalendar,
  DsCalendarCaptionLayout,
  DsCalendarChangeEventDetail,
  DsCalendarDayContext,
  DsCalendarDayRenderResult,
} from '../calendar/ds-calendar.js';
import {
  clampMonths,
  getEndpointDisabledReason,
  isRangeLengthAllowed,
  normalizeDayLimit,
} from '../calendar/calendar-utils.js';
import { FloatingSession } from '../internal/floating.js';
import { FormAssociatedController } from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';
import {
  compareCivilDates,
  formatIsoDate,
  formatIsoRange,
  formatLocaleDate,
  formatLocaleRange,
  localeDatePlaceholder,
  localeRangePlaceholder,
  normalizeFirstDayOfWeek,
  parseIsoDate,
  parseIsoRange,
  parseLocaleDate,
  parseLocaleRange,
  resolveLocale,
  type CivilDate,
} from './date-utils.js';

export type { DsCalendarCaptionLayout };

export type DsDatePickerMode = 'single' | 'range';

export type DsDatePickerFirstDayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DsDatePickerDayContext = DsCalendarDayContext;

export type DsDatePickerDayRenderResult = DsCalendarDayRenderResult;

export interface DsDatePickerChangeEventDetail {
  value: string;
  startValue: string;
  endValue: string;
  originalEvent: Event;
}

type ToggleLikeEvent = Event & {
  newState?: string;
};

const DAY_SLOT_PATTERN = /^day-\d{4}-\d{2}-\d{2}$/;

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
 * A form-associated date picker with a typed field and a calendar
 * dialog composed from `<ds-calendar>`. The field displays dates in the
 * active `locale` numeric pattern and still accepts ISO `YYYY-MM-DD`.
 * `mode="single"` submits `YYYY-MM-DD`. `mode="range"` submits
 * `YYYY-MM-DD/YYYY-MM-DD` when both endpoints are set.
 *
 * Import `@acme-ds/ui/date-picker` for the class, then
 * `@acme-ds/ui/date-picker/define` to register `<ds-date-picker>` and
 * `<ds-calendar>`. HTML `value`, `start-value`, and `end-value` attributes
 * seed reset defaults; live edits update properties without rewriting those
 * attributes. `ds-change` and `ds-close` are not added to the global
 * `HTMLElementEventMap` because other controls emit different detail shapes.
 *
 * Calendar grid rendering, range selection, keyboard navigation, and day
 * math live on the inner `<ds-calendar>`. Forwarded calendar capabilities
 * include `months`, `min` / `max`, `min-days` / `max-days`, blackout dates,
 * `caption-layout`, `renderDay`, and `day-YYYY-MM-DD` named slots.
 *
 * @tagname ds-date-picker
 *
 * @slot label - Visible field label. Takes precedence over the `label` property.
 * @slot help - Helper description associated with the field.
 * @slot error - Validation error text.
 * @slot day-YYYY-MM-DD - Optional custom content for one ISO day cell, forwarded into the inner calendar.
 *
 * @csspart label - The field label.
 * @csspart field - Wrapper around the text input and calendar toggle.
 * @csspart input - Native text input for typed dates.
 * @csspart clear - Optional button that clears the current selection.
 * @csspart toggle - Button that opens the calendar dialog.
 * @csspart popover - Popover surface that hosts the dialog.
 * @csspart calendar - Calendar dialog body.
 * @csspart help - Helper text container.
 * @csspart error - Error text container.
 *
 * @cssprop --ds-color-bg - Field and calendar surface.
 * @cssprop --ds-color-bg-subtle - Disabled field surface.
 * @cssprop --ds-color-fg - Label and input text color.
 * @cssprop --ds-color-muted - Placeholder and help text color.
 * @cssprop --ds-color-border - Field border.
 * @cssprop --ds-color-border-strong - Hover field border.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-color-danger - Invalid border and error text color.
 * @cssprop --ds-space-1 - Compact label and help gap.
 * @cssprop --ds-space-2 - Default field padding.
 * @cssprop --ds-space-3 - Comfortable field padding.
 * @cssprop --ds-radius-sm - Toggle corner radius.
 * @cssprop --ds-radius-md - Field corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Label and help text size.
 * @cssprop --ds-font-size-md - Input text size.
 * @cssprop --ds-font-weight-medium - Label weight.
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

    .toggle,
    .clear {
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

    .toggle:focus-visible,
    .clear:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .toggle:disabled,
    .clear:disabled {
      cursor: not-allowed;
    }

    .clear {
      font: inherit;
      font-size: 1.1rem;
      line-height: 1;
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
      width: max-content;
      /* Match FloatingSession's 8px viewport padding on each edge. */
      max-width: calc(100vw - 1rem);
      max-width: calc(100dvw - 1rem);
      margin: 0;
      padding: 0;
      border: 0;
      overflow-x: auto;
      overflow-y: visible;
      background: transparent;
      color: inherit;
    }

    .popover[popover] {
      overflow-x: auto;
      overflow-y: visible;
      width: max-content;
      max-width: calc(100vw - 1rem);
      max-width: calc(100dvw - 1rem);
    }

    .popover:not(:popover-open):not([data-open]) {
      display: none;
    }

    .calendar {
      box-sizing: border-box;
      width: max-content;
      max-width: 100%;
      overflow: visible;
    }

    ds-calendar {
      display: block;
      box-sizing: border-box;
      width: max-content;
      max-width: min(100%, calc(100vw - 1rem));
      max-width: min(100%, calc(100dvw - 1rem));
      --ds-calendar-max-width: min(100%, calc(100dvw - 1rem));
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
      .clear:focus-visible {
        outline-color: Highlight;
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

  /** Number of months rendered side by side in the popover. */
  @property({ reflect: true, converter: monthsConverter })
  months = 1;

  /**
   * Caption presentation forwarded to the inner calendar.
   * `dropdown` shows native month and year selectors.
   */
  @property({
    attribute: 'caption-layout',
    reflect: true,
    converter: captionLayoutConverter,
  })
  captionLayout: DsCalendarCaptionLayout = 'label';

  /**
   * BCP 47 locale for month and weekday labels and for typed date display
   * and parsing. An empty value falls back deterministically to `en-US`.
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

  /** Shows a clear button when a value is present and the field is editable. */
  @property({ type: Boolean, reflect: true })
  clearable = false;

  /** Accessible name for the optional clear button. */
  @property({ attribute: 'clear-label' })
  clearLabel = 'Clear date';

  /** Input placeholder. Empty uses a locale hint for the current mode. */
  @property({ reflect: true })
  placeholder = '';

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
   * Optional day-cell renderer forwarded to the inner calendar. Return a Lit
   * `TemplateResult`, `Node`, or string. Return `null` or `undefined` to fall
   * back to the named `day-YYYY-MM-DD` slot.
   */
  @property({ attribute: false })
  renderDay:
    | ((ctx: DsDatePickerDayContext) => DsDatePickerDayRenderResult)
    | undefined = undefined;

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #inputId = createId('ds-date-picker-input');

  /** @internal */
  readonly #labelId = createId('ds-date-picker-label');

  /** @internal */
  readonly #dialogId = createId('ds-date-picker-dialog');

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
  #draft = '';

  /** @internal */
  #editing = false;

  /** @internal */
  #typedInvalid = false;

  /** @internal */
  #syncingPopover = false;

  /** @internal */
  #daySlotNames: string[] = [];

  /** @internal */
  #slotObserver: MutationObserver | null = null;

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
    if (this.hasUpdated) {
      this.#observeDaySlots();
    }
  }

  override disconnectedCallback(): void {
    this.#floating.stop();
    this.#slotObserver?.disconnect();
    this.#slotObserver = null;
    this.removeEventListener('keydown', this.#onKeyDown);
    super.disconnectedCallback();
  }

  override willUpdate(): void {
    this.#captureDefaults();
    this.months = clampMonths(this.months);
    this.minDays = normalizeDayLimit(this.minDays);
    this.maxDays = normalizeDayLimit(this.maxDays);
    this.#daySlotNames = this.#collectDaySlotNames();
    // Reflect before render so FACE `formDisabledCallback` updates
    // `#formDisabled` before the inner control is rendered. Lit's default
    // reflection runs after `render()`, which left the inner control stale
    // after `disabled` flipped back to `false`.
    this.toggleAttribute('disabled', this.disabled);
  }

  override firstUpdated(): void {
    this.#observeDaySlots();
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
    const dialogLabel = this.label.trim() || 'Choose date';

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
        ${this.#showClear
          ? html`
              <button
                class="clear"
                part="clear"
                type="button"
                aria-label=${this.clearLabel || 'Clear date'}
                @click=${this.#onClearClick}
              >
                ×
              </button>
            `
          : null}
        <button
          class="toggle"
          part="toggle"
          type="button"
          aria-label="Choose date"
          aria-haspopup="dialog"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-controls=${this.#dialogId}
          ?disabled=${this.#isDisabled}
          @pointerdown=${this.#onTogglePointerDown}
          @pointercancel=${this.#onTogglePointerCancel}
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
          aria-label=${dialogLabel}
        >
          <ds-calendar
            mode=${this.mode}
            value=${this.mode === 'single' ? this.value : ''}
            start-value=${this.startValue}
            end-value=${this.endValue}
            min=${this.min}
            max=${this.max}
            min-days=${ifDefined(this.minDays)}
            max-days=${ifDefined(this.maxDays)}
            months=${this.months}
            caption-layout=${this.captionLayout}
            locale=${this.locale}
            first-day-of-week=${this.firstDayOfWeek}
            label=${dialogLabel}
            ?disabled=${this.#isDisabled}
            ?readonly=${this.readonly}
            .disabledDates=${this.disabledDates}
            .disabledDaysOfWeek=${this.disabledDaysOfWeek}
            .isDateDisabled=${this.isDateDisabled}
            .renderDay=${this.renderDay}
            @ds-change=${this.#onCalendarChange}
            @click=${this.#onCalendarInteract}
            @keydown=${this.#onCalendarInteract}
          >
            ${this.#daySlotNames.map(
              (name) => html`<slot name=${name} slot=${name}></slot>`,
            )}
          </ds-calendar>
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
    this.#syncCalendarFromPicker();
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
    this.#syncCalendarFromPicker();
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
  get #isDisabled(): boolean {
    return this.disabled || this.#formDisabled;
  }

  /** @internal */
  get #hasSelection(): boolean {
    if (this.mode === 'range') {
      return this.startValue.length > 0 || this.endValue.length > 0;
    }
    return this.value.length > 0;
  }

  /** @internal */
  get #showClear(): boolean {
    return this.clearable && this.#hasSelection && !this.#isDisabled && !this.readonly;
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
  #placeholderText(): string {
    if (this.placeholder) {
      return this.placeholder;
    }
    const locale = resolveLocale(this.locale);
    return this.mode === 'range' ? localeRangePlaceholder(locale) : localeDatePlaceholder(locale);
  }

  /** @internal */
  #formatDisplayDate(iso: string): string {
    const parsed = parseIsoDate(iso);
    return parsed ? formatLocaleDate(parsed, resolveLocale(this.locale)) : iso;
  }

  /** @internal */
  #committedDisplay(): string {
    if (this.mode === 'range') {
      const calendar = this.#calendar();
      if (calendar?.rangeSelecting && calendar.pendingStartValue) {
        return `${this.#formatDisplayDate(calendar.pendingStartValue)} – `;
      }
      const start = parseIsoDate(this.startValue);
      const end = parseIsoDate(this.endValue);
      if (start && end) {
        return formatLocaleRange(start, end, resolveLocale(this.locale));
      }
      return this.startValue ? this.#formatDisplayDate(this.startValue) : '';
    }
    return this.value ? this.#formatDisplayDate(this.value) : '';
  }

  /** @internal */
  #isDateAllowed(date: CivilDate): boolean {
    return (
      getEndpointDisabledReason(date, {
        min: this.#minDate(),
        max: this.#maxDate(),
        disabledDates: this.disabledDates,
        disabledDaysOfWeek: this.disabledDaysOfWeek,
        isDateDisabled: this.isDateDisabled,
      }) === undefined
    );
  }

  /** @internal */
  #isRangeAllowed(start: CivilDate, end: CivilDate): boolean {
    return (
      this.#isDateAllowed(start) &&
      this.#isDateAllowed(end) &&
      isRangeLengthAllowed(start, end, this.minDays, this.maxDays)
    );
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
  #resetInteractionState(): void {
    this.#editing = false;
    this.#draft = '';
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
      if ((start && !this.#isDateAllowed(start)) || (end && !this.#isDateAllowed(end))) {
        this.#form.setValidity({ customError: true }, 'Selected date is unavailable.', anchor);
        return;
      }
      if (start && end && !isRangeLengthAllowed(start, end, this.minDays, this.maxDays)) {
        this.#form.setValidity(
          { customError: true },
          'Date range does not meet length limits.',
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
    if (value && !this.#isDateAllowed(value)) {
      this.#form.setValidity({ customError: true }, 'Selected date is unavailable.', anchor);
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
  #calendar(): DsCalendar | null {
    const calendar = this.shadowRoot?.querySelector('ds-calendar');
    return calendar instanceof HTMLElement ? (calendar as DsCalendar) : null;
  }

  /** @internal */
  #collectDaySlotNames(): string[] {
    const names = new Set<string>();
    for (const child of this.children) {
      const slot = child.getAttribute('slot');
      if (slot && DAY_SLOT_PATTERN.test(slot)) {
        names.add(slot);
      }
    }
    return [...names].sort();
  }

  /** @internal */
  #syncDaySlotNames(): void {
    const next = this.#collectDaySlotNames();
    if (next.join('\0') === this.#daySlotNames.join('\0')) {
      return;
    }
    this.#daySlotNames = next;
    this.requestUpdate();
  }

  /** @internal */
  #observeDaySlots(): void {
    if (typeof MutationObserver === 'undefined') {
      return;
    }
    this.#slotObserver?.disconnect();
    this.#slotObserver = new MutationObserver(() => {
      this.#syncDaySlotNames();
    });
    this.#slotObserver.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['slot'],
    });
  }

  /** @internal */
  #syncCalendarFromPicker(): void {
    const calendar = this.#calendar();
    if (!calendar) {
      return;
    }
    calendar.discardPendingSelection();
    calendar.mode = this.mode;
    calendar.value = this.mode === 'single' ? this.value : '';
    calendar.startValue = this.startValue;
    calendar.endValue = this.endValue;
  }

  /** @internal */
  #focusCalendarDay(): void {
    void this.updateComplete.then(async () => {
      const calendar = this.#calendar();
      if (!calendar) {
        return;
      }
      await calendar.updateComplete;
      const iso = calendar.focusedDate;
      const day = iso
        ? calendar.shadowRoot?.querySelector(`[part="day"][data-iso="${iso}"]`)
        : null;
      if (day instanceof HTMLElement) {
        day.focus();
        return;
      }
      calendar.focus();
    });
  }

  /** @internal */
  #openCalendar(): void {
    if (this.#isDisabled) {
      return;
    }
    this.#syncCalendarFromPicker();
    const calendar = this.#calendar();
    calendar?.revealSelection();
    const wasOpen = this.open;
    this.open = true;
    this.#focusCalendarDay();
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
    this.#calendar()?.discardPendingSelection();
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
      this.#syncCalendarFromPicker();
      if (changed) {
        this.#dispatchChange(originalEvent);
      }
      this.requestUpdate();
      return;
    }

    if (this.mode === 'range') {
      const range = parseLocaleRange(trimmed, resolveLocale(this.locale));
      if (!range || !this.#isRangeAllowed(range.start, range.end)) {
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
      this.#syncCalendarFromPicker();
      if (changed) {
        this.#dispatchChange(originalEvent);
      }
      this.requestUpdate();
      return;
    }

    const parsed = parseLocaleDate(trimmed, resolveLocale(this.locale));
    if (!parsed || !this.#isDateAllowed(parsed)) {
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
    this.#syncCalendarFromPicker();
    if (changed) {
      this.#dispatchChange(originalEvent);
    }
    this.requestUpdate();
  }

  /** @internal */
  #dayFromEvent(event: Event): HTMLElement | null {
    for (const node of event.composedPath()) {
      if (node instanceof HTMLElement && node.getAttribute('part') === 'day') {
        return node;
      }
    }
    return null;
  }

  /** @internal */
  #onCalendarChange = (event: Event): void => {
    event.stopPropagation();
    if (this.#isDisabled || this.readonly) {
      return;
    }
    const detail = (event as CustomEvent<DsCalendarChangeEventDetail>).detail;
    if (this.mode === 'range') {
      this.startValue = detail.startValue;
      this.endValue = detail.endValue;
      this.value = '';
    } else {
      this.value = detail.value;
      this.startValue = '';
      this.endValue = '';
    }
    this.#typedInvalid = false;
    this.#userValidated = true;
    this.#syncFormState();
    this.#dispatchChange(event);
    this.#closeCalendar(true);
  };

  /** @internal */
  #onCalendarInteract = (event: Event): void => {
    if (event instanceof KeyboardEvent) {
      const key = event.key;
      if (key !== 'Enter' && key !== ' ' && key !== 'Spacebar') {
        return;
      }
    }
    const day = this.#dayFromEvent(event);
    if (!day) {
      return;
    }
    void this.updateComplete.then(async () => {
      const calendar = this.#calendar();
      if (!calendar || !this.open) {
        return;
      }
      await calendar.updateComplete;
      this.requestUpdate();
      if (this.#isDisabled || this.readonly) {
        return;
      }
      if (day.getAttribute('aria-disabled') === 'true') {
        return;
      }
      if (this.mode === 'single') {
        const iso = day.dataset['iso'] ?? '';
        if (iso && this.value === iso) {
          this.#closeCalendar(true);
        }
        return;
      }
      if (!calendar.rangeSelecting && this.startValue && this.endValue) {
        this.#closeCalendar(true);
      }
    });
  };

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
  #onClearClick = (event: MouseEvent): void => {
    if (!this.#showClear) {
      event.preventDefault();
      return;
    }
    const changed =
      this.mode === 'range'
        ? this.startValue !== '' || this.endValue !== ''
        : this.value !== '';
    this.value = '';
    this.startValue = '';
    this.endValue = '';
    this.#typedInvalid = false;
    this.#editing = false;
    this.#draft = '';
    this.#userValidated = true;
    this.#syncFormState();
    this.#syncCalendarFromPicker();
    if (changed) {
      this.#dispatchChange(event);
    }
    this.#input()?.focus();
    this.requestUpdate();
  };

  /** @internal */
  #togglePointerDownWhileOpen = false;

  /** @internal */
  #onTogglePointerDown = (): void => {
    this.#togglePointerDownWhileOpen = this.open;
  };

  /** @internal */
  #onTogglePointerCancel = (): void => {
    this.#togglePointerDownWhileOpen = false;
  };

  /** @internal */
  #onToggleClick = (event: MouseEvent): void => {
    const wasOpenOnPointerDown = this.#togglePointerDownWhileOpen;
    this.#togglePointerDownWhileOpen = false;
    if (this.#isDisabled) {
      event.preventDefault();
      return;
    }
    if (this.open) {
      this.#closeCalendar(true);
      return;
    }
    if (wasOpenOnPointerDown) {
      this.#input()?.focus();
      return;
    }
    this.#openCalendar();
  };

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
    this.#togglePointerDownWhileOpen = false;
    if (this.#isDisabled) {
      return;
    }

    if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      event.stopPropagation();
      this.#closeCalendar(true);
    }
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-date-picker': DsDatePicker;
  }
}
