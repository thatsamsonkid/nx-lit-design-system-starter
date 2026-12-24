import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  FormAssociatedController,
  validityFlagsFrom,
} from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsTextInputType =
  | 'text'
  | 'email'
  | 'password'
  | 'search'
  | 'tel'
  | 'url'
  | 'number';
export type DsTextInputSize = 'sm' | 'md' | 'lg';

export interface DsTextInputEventDetail {
  value: string;
  originalEvent: Event;
}

/**
 * A form-associated text field with a native `<input>` in Shadow DOM.
 *
 * Import `@acme-ds/ui/text-input` for the class, then
 * `@acme-ds/ui/text-input/define` to register `<ds-text-input>`.
 * The `label` slot takes precedence over the `label` property when the slot
 * has assigned content. The `value` attribute seeds the reset default; live
 * typing updates the property without reflecting back to the attribute.
 *
 * @tagname ds-text-input
 *
 * @slot label - Visible field label. Takes precedence over the `label` property.
 * @slot help - Helper description associated with the input.
 * @slot error - Validation error text. Takes precedence over `error-message`.
 * @slot prefix - Leading adornment inside the field.
 * @slot suffix - Trailing adornment inside the field.
 *
 * @csspart label - The field label.
 * @csspart field - Wrapper around the input and prefix/suffix adornments.
 * @csspart input - The native input element.
 * @csspart help - Helper text container.
 * @csspart error - Error text container.
 *
 * @cssprop --ds-color-bg - Field background color.
 * @cssprop --ds-color-bg-subtle - Disabled and readonly field background.
 * @cssprop --ds-color-fg - Field text and label color.
 * @cssprop --ds-color-muted - Placeholder, help, and disabled text color.
 * @cssprop --ds-color-border - Default field border color.
 * @cssprop --ds-color-border-strong - Hover field border color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-color-danger - Invalid border and error text color.
 * @cssprop --ds-space-1 - Compact label and help spacing.
 * @cssprop --ds-space-2 - Default field padding and stack gap.
 * @cssprop --ds-space-3 - Comfortable field padding.
 * @cssprop --ds-space-4 - Large field padding.
 * @cssprop --ds-radius-md - Field corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Small field and help text size.
 * @cssprop --ds-font-size-md - Medium field text size.
 * @cssprop --ds-font-size-lg - Large field text size.
 * @cssprop --ds-font-weight-medium - Label weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsTextInputEventDetail>} ds-input - Fired on user input. Not fired when `disabled`.
 * @fires {CustomEvent<DsTextInputEventDetail>} ds-change - Fired when the user commits a change. Not fired when `disabled`.
 */
export class DsTextInput extends LitElement {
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
      min-width: 12rem;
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

    :host([size='sm']) .field {
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
    }

    :host([size='sm']) input,
    :host([size='sm']) label {
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    :host([size='lg']) .field {
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
    }

    :host([size='lg']) input {
      font-size: var(--ds-font-size-lg, 1.125rem);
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
  `;

  /** Form submission key. */
  @property({ reflect: true })
  name = '';

  /**
   * Current field value. The HTML `value` attribute seeds the reset default
   * and is not updated while the user types.
   */
  @property()
  value = '';

  /** Native input type forwarded to the inner control. */
  @property({ reflect: true })
  type: DsTextInputType = 'text';

  /** Plain-text label used when the `label` slot is empty. */
  @property()
  label = '';

  /** Placeholder forwarded to the inner input. */
  @property({ reflect: true })
  placeholder = '';

  /** Autocomplete token forwarded to the inner input. */
  @property({ reflect: true })
  autocomplete = '';

  /** Field height and text scale. */
  @property({ reflect: true })
  size: DsTextInputSize = 'md';

  /** Disables the inner input and suppresses `ds-input` and `ds-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Maps to the native `readOnly` state. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Marks the field as required for constraint validation. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Minimum length forwarded to the inner input. */
  @property({ type: Number })
  minlength: number | undefined = undefined;

  /** Maximum length forwarded to the inner input. */
  @property({ type: Number })
  maxlength: number | undefined = undefined;

  /** Validation pattern forwarded to the inner input. */
  @property()
  pattern: string | undefined = undefined;

  /** Explicit host error state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Plain-text error used when the `error` slot is empty. */
  @property({ attribute: 'error-message' })
  errorMessage = '';

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #inputId = createId('ds-text-input');

  /** @internal */
  readonly #helpId = createId('ds-text-input-help');

  /** @internal */
  readonly #errorId = createId('ds-text-input-error');

  /** @internal */
  #defaultValue: string | undefined;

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
    // Reflect before render so FACE `formDisabledCallback` updates
    // `#formDisabled` before the inner input is rendered. Lit's default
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

    return html`
      <label part="label" for=${this.#inputId} ?hidden=${!showLabel}>
        <slot name="label" @slotchange=${this.#onLabelSlotChange}>${this.label}</slot>
      </label>
      <div
        class="field ${this.#isDisabled ? 'is-disabled' : ''} ${this.#ariaInvalid ? 'is-invalid' : ''}"
        part="field"
      >
        <slot name="prefix"></slot>
        <input
          part="input"
          id=${this.#inputId}
          type=${this.type}
          .value=${this.value}
          placeholder=${this.placeholder}
          autocomplete=${ifDefined(this.autocomplete || undefined)}
          ?disabled=${this.#isDisabled}
          .readOnly=${this.readonly}
          ?required=${this.required}
          minlength=${ifDefined(this.minlength)}
          maxlength=${ifDefined(this.maxlength)}
          pattern=${ifDefined(this.pattern)}
          aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy)}
          @input=${this.#onInput}
          @change=${this.#onChange}
          @blur=${this.#onBlur}
        />
        <slot name="suffix"></slot>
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
          >${this.errorMessage || (showError ? this.validationMessage : '')}</slot
        >
      </div>
    `;
  }

  /** Returns whether the control satisfies its constraints. */
  checkValidity(): boolean {
    this.#syncFormState();
    return this.#form.checkValidity();
  }

  /** Reports validity and focuses the inner input when invalid. */
  reportValidity(): boolean {
    this.#userValidated = true;
    this.#syncFormState();
    const valid = this.#form.reportValidity();
    if (!valid && this.#hasRendered) {
      this.#announceError = true;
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

  /** Selects the inner input value. */
  select(): void {
    this.#innerInput()?.select();
  }

  /** @internal */
  formResetCallback(): void {
    this.#captureDefaultValue();
    this.value = this.#defaultValue ?? '';
    this.#userValidated = false;
    this.#announceError = false;
    this.#form.setCustomValidity('');
    this.#syncFormState();
  }

  /** @internal */
  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.value = typeof state === 'string' ? state : '';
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
  get #ariaInvalid(): boolean {
    return this.invalid || (this.#userValidated && !this.validity.valid);
  }

  /** @internal */
  #captureDefaultValue(): void {
    if (this.#defaultValue !== undefined) {
      return;
    }
    this.#defaultValue = this.getAttribute('value') ?? '';
    if (this.getAttribute('value') !== null && this.value === '') {
      this.value = this.#defaultValue;
    }
  }

  /** @internal */
  #innerInput(): HTMLInputElement | null {
    const input = this.renderRoot.querySelector('input');
    return input instanceof HTMLInputElement ? input : null;
  }

  /** @internal */
  #syncFormState(): void {
    this.#form.setFormValue(this.#isDisabled ? null : this.value);
    const input = this.#innerInput();
    if (!input) {
      return;
    }
    this.#form.setValidity(
      validityFlagsFrom(input.validity),
      input.validationMessage,
      input,
    );
  }

  /** @internal */
  #shouldShowError(): boolean {
    if (this.invalid) {
      return (
        this.#hasErrorSlot ||
        this.errorMessage.length > 0 ||
        this.validationMessage.length > 0
      );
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
    this.#hasErrorSlot = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.value = input.value;
    this.#syncFormState();
    if (this.#isDisabled) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsTextInputEventDetail>('ds-input', {
        bubbles: true,
        composed: true,
        detail: { value: this.value, originalEvent: event },
      }),
    );
  }

  /** @internal */
  #onChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.value = input.value;
    this.#userValidated = true;
    this.#syncFormState();
    if (this.#isDisabled) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsTextInputEventDetail>('ds-change', {
        bubbles: true,
        composed: true,
        detail: { value: this.value, originalEvent: event },
      }),
    );
  }

  /** @internal */
  #onBlur(): void {
    const wasInvalid = this.#userValidated && !this.validity.valid;
    this.#userValidated = true;
    this.#syncFormState();
    if (!wasInvalid && !this.validity.valid && this.#hasRendered) {
      this.#announceError = true;
    }
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-text-input': DsTextInput;
  }
}
