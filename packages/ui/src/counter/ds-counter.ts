import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { FormAssociatedController } from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsCounterSize = 'sm' | 'md';

export interface DsCounterChangeEventDetail {
  value: number;
  previousValue: number;
  originalEvent: Event;
}

const optionalNumberConverter = {
  fromAttribute(value: string | null): number | undefined {
    if (value === null || value === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  },
  toAttribute(value: number | undefined): string | null {
    return value === undefined ? null : String(value);
  },
};

function decimalPlaces(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const text = value.toString().toLowerCase();
  const exponentIndex = text.indexOf('e');
  if (exponentIndex !== -1) {
    const mantissa = text.slice(0, exponentIndex);
    const exponent = Number(text.slice(exponentIndex + 1));
    const dot = mantissa.indexOf('.');
    const mantissaDecimals = dot === -1 ? 0 : mantissa.length - dot - 1;
    return Math.max(0, mantissaDecimals - exponent);
  }
  const dot = text.indexOf('.');
  return dot === -1 ? 0 : text.length - dot - 1;
}

function roundToPrecision(value: number, precision: number): number {
  if (!Number.isFinite(value) || precision <= 0) {
    return value;
  }
  const clamped = Math.min(precision, 15);
  const factor = 10 ** clamped;
  const scaled = value * factor;
  if (!Number.isFinite(scaled)) {
    return value;
  }
  return Math.round(scaled) / factor;
}

/**
 * A form-associated numeric stepper with decrement and increment buttons.
 *
 * Import `@acme-ds/ui/counter` for the class, then `@acme-ds/ui/counter/define`
 * to register `<ds-counter>`. The HTML `value` attribute seeds `defaultValue`
 * for `form.reset()`. Live changes update the property without reflecting
 * back to the attribute. `ds-change` is not added to the global
 * `HTMLElementEventMap` because other controls emit different `ds-change`
 * detail shapes.
 *
 * @tagname ds-counter
 *
 * @slot label - Visible label associated with the spinbutton. Takes precedence over the `label` property.
 * @slot help - Helper description associated with the spinbutton.
 * @slot error - Validation error text.
 *
 * @csspart base - Outer counter wrapper.
 * @csspart label - Visible label container.
 * @csspart control - Decrement, value, and increment group.
 * @csspart decrement - Native decrement button.
 * @csspart value - Spinbutton value readout.
 * @csspart increment - Native increment button.
 * @csspart help - Helper text container.
 * @csspart error - Error text container.
 *
 * @cssprop --ds-color-bg - Control background.
 * @cssprop --ds-color-bg-subtle - Readonly and disabled control background.
 * @cssprop --ds-color-fg - Label and value text color.
 * @cssprop --ds-color-muted - Help text color.
 * @cssprop --ds-color-border - Control border.
 * @cssprop --ds-color-border-strong - Hover control border.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-color-danger - Invalid border and error text color.
 * @cssprop --ds-space-1 - Compact gap and small padding.
 * @cssprop --ds-space-2 - Default gap and padding.
 * @cssprop --ds-space-3 - Comfortable padding.
 * @cssprop --ds-radius-md - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Small value, help, and error size.
 * @cssprop --ds-font-size-md - Medium value and label size.
 * @cssprop --ds-font-weight-medium - Label weight.
 * @cssprop --ds-font-weight-semibold - Button label weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsCounterChangeEventDetail>} ds-change - Fired when the user changes the value. Not fired when `disabled`, `readonly`, or clamped without a value change.
 */
export class DsCounter extends LitElement {
  static readonly formAssociated = true;

  static override styles = css`
    :host {
      display: inline-flex;
      flex-direction: column;
      gap: var(--ds-space-1, 0.25rem);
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

    .label {
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
    }

    .control {
      display: inline-flex;
      align-items: stretch;
      box-sizing: border-box;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
      overflow: hidden;
    }

    .control:hover:not(.is-disabled) {
      border-color: var(--ds-color-border-strong, #6b7280);
    }

    .control:focus-within {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    :host([invalid]) .control,
    .control.is-invalid {
      border-color: var(--ds-color-danger, #b91c1c);
    }

    :host([readonly]) .control,
    :host([disabled]) .control,
    :host(:state(--disabled)) .control,
    .control.is-disabled {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      border: 0;
      min-width: 2.25rem;
      padding: var(--ds-space-2, 0.5rem);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-md, 1rem);
      font-weight: var(--ds-font-weight-semibold, 600);
      cursor: pointer;
    }

    button:disabled {
      cursor: not-allowed;
    }

    button:focus-visible,
    .value:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: -2px;
    }

    .value {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 3rem;
      padding: var(--ds-space-2, 0.5rem) var(--ds-space-3, 0.75rem);
      border-left: 1px solid var(--ds-color-border, #d1d5db);
      border-right: 1px solid var(--ds-color-border, #d1d5db);
      font-size: var(--ds-font-size-md, 1rem);
      font-variant-numeric: tabular-nums;
      outline: none;
    }

    :host([size='sm']) button,
    :host([size='sm']) .value,
    :host([size='sm']) .label {
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    :host([size='sm']) button {
      min-width: 1.75rem;
      padding: var(--ds-space-1, 0.25rem);
    }

    :host([size='sm']) .value {
      min-width: 2.25rem;
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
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
      .control {
        border-color: CanvasText;
        background: Canvas;
      }

      .control:focus-within,
      button:focus-visible,
      .value:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  /** Form submission key. */
  @property({ reflect: true })
  name = '';

  /**
   * Current numeric value. The HTML `value` attribute seeds the reset default
   * and is not rewritten when the user steps the control.
   */
  @property({ type: Number })
  value = 0;

  /** Minimum allowed value. */
  @property({ type: Number, reflect: true })
  min = 0;

  /** Optional maximum allowed value. */
  @property({ reflect: true, converter: optionalNumberConverter })
  max: number | undefined = undefined;

  /** Step delta applied by buttons, `stepUp()`, `stepDown()`, and arrow keys. */
  @property({ type: Number, reflect: true })
  step = 1;

  /** Disables stepping and suppresses `ds-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents changing the value while allowing focus. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Marks the control as required for constraint validation. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Control scale. */
  @property({ reflect: true })
  size: DsCounterSize = 'md';

  /** Plain-text label used when the `label` slot is empty. */
  @property()
  label = '';

  /** Accessible name for the decrement button. */
  @property({ attribute: 'decrement-label' })
  decrementLabel = 'Decrease';

  /** Accessible name for the increment button. */
  @property({ attribute: 'increment-label' })
  incrementLabel = 'Increase';

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #labelId = createId('ds-counter-label');

  /** @internal */
  readonly #valueId = createId('ds-counter-value');

  /** @internal */
  readonly #helpId = createId('ds-counter-help');

  /** @internal */
  readonly #errorId = createId('ds-counter-error');

  /** @internal */
  #defaultValue: number | undefined;

  /** @internal */
  #formDisabled = false;

  /** @internal */
  #hasLabelSlot = false;

  /** @internal */
  #hasHelp = false;

  /** @internal */
  #hasError = false;

  /** @internal */
  #userValidated = false;

  /** @internal */
  #announceError = false;

  /** @internal */
  #hasRendered = false;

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
    this.#captureDefaultValue();
  }

  override willUpdate(): void {
    this.#captureDefaultValue();
    this.value = this.#normalize(this.value);
    // Reflect before render so FACE `formDisabledCallback` updates
    // `#formDisabled` before the inner control is rendered. Lit's default
    // reflection runs after `render()`, which left the inner control stale
    // after `disabled` flipped back to `false`.
    this.toggleAttribute('disabled', this.disabled);
  }

  override updated(): void {
    this.#syncDisabledState();
    this.#syncFormState();
    this.#hasRendered = true;
  }

  override render() {
    const showLabel = this.#hasLabelSlot || this.label.length > 0;
    const showError = this.#shouldShowError();
    const describedBy = this.#describedBy(showError);
    const labelledBy = showLabel ? this.#labelId : undefined;

    return html`
      <div
        class="base ${this.#isDisabled ? 'is-disabled' : ''}"
        part="base"
      >
        <label
          class="label"
          part="label"
          id=${this.#labelId}
          for=${this.#valueId}
          ?hidden=${!showLabel}
        >
          <slot name="label" @slotchange=${this.#onLabelSlotChange}>${this.label}</slot>
        </label>
        <div
          class="control ${this.#isDisabled ? 'is-disabled' : ''} ${this.#ariaInvalid ? 'is-invalid' : ''}"
          part="control"
        >
          <button
            part="decrement"
            type="button"
            aria-label=${this.decrementLabel}
            ?disabled=${this.#decrementDisabled}
            @click=${this.#onDecrement}
          >
            −
          </button>
          <span
            class="value"
            part="value"
            id=${this.#valueId}
            role="spinbutton"
            tabindex=${this.#isDisabled ? '-1' : '0'}
            aria-valuemin=${this.min}
            aria-valuemax=${ifDefined(this.max)}
            aria-valuenow=${this.value}
            aria-labelledby=${ifDefined(labelledBy)}
            aria-describedby=${ifDefined(describedBy)}
            aria-disabled=${this.#isDisabled ? 'true' : 'false'}
            aria-readonly=${this.readonly ? 'true' : 'false'}
            aria-required=${ifDefined(this.required ? 'true' : undefined)}
            aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
            aria-live="polite"
            @keydown=${this.#onSpinKeyDown}
          >
            ${this.#displayValue}
          </span>
          <button
            part="increment"
            type="button"
            aria-label=${this.incrementLabel}
            ?disabled=${this.#incrementDisabled}
            @click=${this.#onIncrement}
          >
            +
          </button>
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
            >${showError ? this.validationMessage : ''}</slot
          >
        </div>
      </div>
    `;
  }

  /** Increments the value by `count` steps, matching `HTMLInputElement.stepUp()`. */
  stepUp(count = 1): void {
    this.#stepBy(count, new Event('stepUp'));
  }

  /** Decrements the value by `count` steps, matching `HTMLInputElement.stepDown()`. */
  stepDown(count = 1): void {
    this.#stepBy(-count, new Event('stepDown'));
  }

  /** Returns whether the control satisfies its constraints. */
  checkValidity(): boolean {
    this.#syncFormState();
    return this.#form.checkValidity();
  }

  /** Reports validity and focuses the spinbutton when invalid. */
  reportValidity(): boolean {
    this.#userValidated = true;
    this.#syncFormState();
    const valid = this.#form.reportValidity();
    if (!valid && this.#hasRendered) {
      this.#announceError = true;
      this.#spinbutton()?.focus();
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
    this.#captureDefaultValue();
    this.value = this.#defaultValue ?? 0;
    this.#userValidated = false;
    this.#announceError = false;
    this.#form.setCustomValidity('');
    this.#syncFormState();
  }

  /** @internal */
  formStateRestoreCallback(state: string | File | FormData | null): void {
    const parsed = typeof state === 'string' ? Number(state) : Number.NaN;
    this.value = Number.isFinite(parsed) ? parsed : (this.#defaultValue ?? 0);
    this.#syncFormState();
  }

  /** @internal */
  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#syncDisabledState();
    this.requestUpdate();
  }

  /** @internal */
  #syncDisabledState(): void {
    this.#form.setCustomState('--disabled', this.#isDisabled);
  }

  /** @internal */
  get #isDisabled(): boolean {
    return this.disabled || this.#formDisabled;
  }

  /** @internal */
  get #isLocked(): boolean {
    return this.#isDisabled || this.readonly;
  }

  /** @internal */
  get #ariaInvalid(): boolean {
    return this.#userValidated && !this.validity.valid;
  }

  /** @internal */
  get #effectiveStep(): number {
    return this.step > 0 && Number.isFinite(this.step) ? this.step : 1;
  }

  /** @internal */
  get #displayValue(): string {
    return String(this.#normalize(this.value));
  }

  /** @internal */
  get #decrementDisabled(): boolean {
    return this.#isLocked || this.#normalize(this.value) <= this.min;
  }

  /** @internal */
  get #incrementDisabled(): boolean {
    return (
      this.#isLocked ||
      (this.max !== undefined && this.#normalize(this.value) >= this.max)
    );
  }

  /** @internal */
  #captureDefaultValue(): void {
    if (this.#defaultValue !== undefined) {
      return;
    }
    const attr = this.getAttribute('value');
    if (attr !== null) {
      const parsed = Number(attr);
      this.#defaultValue = Number.isFinite(parsed) ? parsed : 0;
      if (this.value === 0) {
        this.value = this.#defaultValue;
      }
      return;
    }
    this.#defaultValue = 0;
  }

  /** @internal */
  #normalize(value: number): number {
    if (!Number.isFinite(value)) {
      return this.min;
    }
    let next = value;
    if (Number.isFinite(this.min)) {
      next = Math.max(this.min, next);
    }
    if (this.max !== undefined && Number.isFinite(this.max)) {
      next = Math.min(this.max, next);
    }
    const precision = Math.max(
      decimalPlaces(next),
      decimalPlaces(this.#effectiveStep),
      decimalPlaces(this.min),
      this.max === undefined ? 0 : decimalPlaces(this.max),
    );
    return roundToPrecision(next, precision);
  }

  /** @internal */
  #stepBy(count: number, originalEvent: Event): void {
    if (this.#isLocked || !Number.isFinite(count) || count === 0) {
      return;
    }
    const previousValue = this.#normalize(this.value);
    const steps = Math.trunc(count);
    if (steps === 0) {
      return;
    }
    const delta = this.#effectiveStep;
    const precision = Math.max(decimalPlaces(previousValue), decimalPlaces(delta));
    const next = roundToPrecision(previousValue + delta * steps, precision);
    this.#commitValue(next, previousValue, originalEvent);
  }

  /** @internal */
  #commitValue(next: number, previousValue: number, originalEvent: Event): void {
    const clamped = this.#normalize(next);
    if (clamped === previousValue) {
      return;
    }
    this.value = clamped;
    this.#userValidated = true;
    this.#syncFormState();
    this.dispatchEvent(
      new CustomEvent<DsCounterChangeEventDetail>('ds-change', {
        bubbles: true,
        composed: true,
        detail: { value: this.value, previousValue, originalEvent },
      }),
    );
  }

  /** @internal */
  #spinbutton(): HTMLElement | null {
    const value = this.renderRoot.querySelector('[part="value"]');
    return value instanceof HTMLElement ? value : null;
  }

  /** @internal */
  #syncFormState(): void {
    this.#form.setFormValue(String(this.#normalize(this.value)));
    const anchor = this.#spinbutton() ?? undefined;
    if (!Number.isFinite(this.value)) {
      this.#form.setValidity(
        { badInput: true, valueMissing: this.required },
        'Enter a number.',
        anchor,
      );
      return;
    }
    if (this.value < this.min) {
      this.#form.setValidity(
        { rangeUnderflow: true },
        `Value must be greater than or equal to ${this.min}.`,
        anchor,
      );
      return;
    }
    if (this.max !== undefined && this.value > this.max) {
      this.#form.setValidity(
        { rangeOverflow: true },
        `Value must be less than or equal to ${this.max}.`,
        anchor,
      );
      return;
    }
    this.#form.setValidity({}, '', anchor);
  }

  /** @internal */
  #shouldShowError(): boolean {
    if (this.#hasError) {
      return true;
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
    this.#hasError = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onDecrement(event: MouseEvent): void {
    this.#stepBy(-1, event);
  }

  /** @internal */
  #onIncrement(event: MouseEvent): void {
    this.#stepBy(1, event);
  }

  /** @internal */
  #onSpinKeyDown(event: KeyboardEvent): void {
    if (this.#isLocked) {
      return;
    }
    const previousValue = this.#normalize(this.value);
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.#stepBy(1, event);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.#stepBy(-1, event);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      this.#commitValue(this.min, previousValue, event);
      return;
    }
    if (event.key === 'End' && this.max !== undefined) {
      event.preventDefault();
      this.#commitValue(this.max, previousValue, event);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-counter': DsCounter;
  }
}
