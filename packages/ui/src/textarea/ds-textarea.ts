import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  FormAssociatedController,
  validityFlagsFrom,
} from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsTextareaSize = 'sm' | 'md' | 'lg';
export type DsTextareaResize = 'vertical' | 'none' | 'both' | 'horizontal';

export interface DsTextareaEventDetail {
  value: string;
  originalEvent: Event;
}

/**
 * A form-associated multiline field with a native `<textarea>` in Shadow DOM.
 *
 * Import `@acme-ds/ui/textarea` for the class, then
 * `@acme-ds/ui/textarea/define` to register `<ds-textarea>`.
 * The `label` slot takes precedence over the `label` property when the slot
 * has assigned content. The `value` attribute seeds the reset default; live
 * typing updates the property without reflecting back to the attribute.
 *
 * @tagname ds-textarea
 *
 * @slot label - Visible field label. Takes precedence over the `label` property.
 * @slot help - Helper description associated with the textarea.
 * @slot error - Validation error text. Takes precedence over `error-message`.
 *
 * @csspart label - The field label.
 * @csspart field - Wrapper around the native textarea.
 * @csspart textarea - The native textarea element.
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
 * @fires {CustomEvent<DsTextareaEventDetail>} ds-input - Fired on user input. Not fired when `disabled` or `readonly`.
 * @fires {CustomEvent<DsTextareaEventDetail>} ds-change - Fired when the user commits a change. Not fired when `disabled` or `readonly`.
 */
export class DsTextarea extends LitElement {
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

    textarea {
      flex: 1 1 auto;
      min-width: 0;
      width: 100%;
      margin: 0;
      border: 0;
      padding: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-md, 1rem);
      line-height: inherit;
      outline: none;
      resize: vertical;
    }

    :host([resize='none']) textarea {
      resize: none;
    }

    :host([resize='both']) textarea {
      resize: both;
    }

    :host([resize='horizontal']) textarea {
      resize: horizontal;
    }

    textarea::placeholder {
      color: var(--ds-color-muted, #4b5563);
    }

    textarea:disabled {
      cursor: not-allowed;
    }

    :host([size='sm']) .field {
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
    }

    :host([size='sm']) textarea,
    :host([size='sm']) label {
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    :host([size='lg']) .field {
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
    }

    :host([size='lg']) textarea {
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

  /** Visible row count forwarded to the inner textarea. */
  @property({ type: Number, reflect: true })
  rows = 3;

  /** CSS resize behavior for the inner textarea. */
  @property({ reflect: true })
  resize: DsTextareaResize = 'vertical';

  /** Plain-text label used when the `label` slot is empty. */
  @property()
  label = '';

  /** Placeholder forwarded to the inner textarea. */
  @property({ reflect: true })
  placeholder = '';

  /** Field height and text scale. */
  @property({ reflect: true })
  size: DsTextareaSize = 'md';

  /** Disables the inner textarea and suppresses `ds-input` and `ds-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Maps to the native `readOnly` state and suppresses `ds-input` and `ds-change`. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Marks the field as required for constraint validation. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Minimum length forwarded to the inner textarea. */
  @property({ type: Number })
  minlength: number | undefined = undefined;

  /** Maximum length forwarded to the inner textarea. */
  @property({ type: Number })
  maxlength: number | undefined = undefined;

  /** Explicit host error state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Plain-text error used when the `error` slot is empty. */
  @property({ attribute: 'error-message' })
  errorMessage = '';

  /** Plain-text helper used when the `help` slot is empty. */
  @property()
  help = '';

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #textareaId = createId('ds-textarea');

  /** @internal */
  readonly #labelId = createId('ds-textarea-label');

  /** @internal */
  readonly #helpId = createId('ds-textarea-help');

  /** @internal */
  readonly #errorId = createId('ds-textarea-error');

  /** @internal */
  #defaultValue: string | undefined;

  /** @internal */
  #formDisabled = false;

  /** @internal */
  #hasLabelSlot = false;

  /** @internal */
  #hasHelpSlot = false;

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
    // `#formDisabled` before the inner textarea is rendered. Lit's default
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
    const showHelp = this.#hasHelp;
    const showError = this.#shouldShowError();
    const describedBy = this.#describedBy(showError);

    return html`
      <label
        part="label"
        id=${this.#labelId}
        for=${this.#textareaId}
        ?hidden=${!showLabel}
      >
        <slot name="label" @slotchange=${this.#onLabelSlotChange}>${this.label}</slot>
      </label>
      <div
        class="field ${this.#isDisabled ? 'is-disabled' : ''} ${this.#ariaInvalid ? 'is-invalid' : ''}"
        part="field"
      >
        <textarea
          part="textarea"
          id=${this.#textareaId}
          rows=${this.rows}
          .value=${this.value}
          placeholder=${this.placeholder}
          ?disabled=${this.#isDisabled}
          .readOnly=${this.readonly}
          ?required=${this.required}
          minlength=${ifDefined(this.minlength)}
          maxlength=${ifDefined(this.maxlength)}
          aria-labelledby=${ifDefined(showLabel ? this.#labelId : undefined)}
          aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy)}
          @input=${this.#onInput}
          @change=${this.#onChange}
          @blur=${this.#onBlur}
        ></textarea>
      </div>
      <div class="help" part="help" id=${this.#helpId} ?hidden=${!showHelp}>
        <slot name="help" @slotchange=${this.#onHelpSlotChange}>${this.help}</slot>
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

  /** Reports validity and focuses the inner textarea when invalid. */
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

  /** Selects the inner textarea value. */
  select(): void {
    this.#innerTextarea()?.select();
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
  get #hasHelp(): boolean {
    return this.#hasHelpSlot || this.help.length > 0;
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
  #innerTextarea(): HTMLTextAreaElement | null {
    const textarea = this.renderRoot.querySelector('textarea');
    return textarea instanceof HTMLTextAreaElement ? textarea : null;
  }

  /** @internal */
  #syncFormState(): void {
    this.#form.setFormValue(this.#isDisabled ? null : this.value);
    const textarea = this.#innerTextarea();
    if (!textarea) {
      return;
    }
    this.#form.setValidity(
      validityFlagsFrom(textarea.validity),
      textarea.validationMessage,
      textarea,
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
    this.#hasHelpSlot = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onErrorSlotChange(event: Event): void {
    this.#hasErrorSlot = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #suppressEvents(): boolean {
    return this.#isDisabled || this.readonly;
  }

  /** @internal */
  #onInput(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.value = textarea.value;
    this.#syncFormState();
    if (this.#suppressEvents()) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsTextareaEventDetail>('ds-input', {
        bubbles: true,
        composed: true,
        detail: { value: this.value, originalEvent: event },
      }),
    );
  }

  /** @internal */
  #onChange(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.value = textarea.value;
    this.#userValidated = true;
    this.#syncFormState();
    if (this.#suppressEvents()) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsTextareaEventDetail>('ds-change', {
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
    'ds-textarea': DsTextarea;
  }
}
