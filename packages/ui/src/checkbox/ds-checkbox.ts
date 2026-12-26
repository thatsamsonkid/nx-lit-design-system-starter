import { LitElement, css, html, svg } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { FormAssociatedController } from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsCheckboxSize = 'sm' | 'md';

export interface DsCheckboxChangeEventDetail {
  checked: boolean;
  indeterminate: boolean;
  originalEvent: Event;
}

/**
 * A form-associated checkbox with a native `<input type="checkbox">` in
 * Shadow DOM.
 *
 * Import `@acme-ds/ui/checkbox` for the class, then
 * `@acme-ds/ui/checkbox/define` to register `<ds-checkbox>`.
 * The HTML `checked` attribute seeds `defaultChecked` for form reset. Live
 * toggles update the `checked` property without rewriting the attribute.
 *
 * @tagname ds-checkbox
 *
 * @slot - Checkbox label.
 * @slot help - Helper description associated with the checkbox.
 * @slot error - Validation error text.
 *
 * @csspart base - The label wrapper around the control and text.
 * @csspart control - The visual checkbox box.
 * @csspart label - The default-slot label text.
 * @csspart help - Helper text container.
 * @csspart error - Error text container.
 *
 * @cssprop --ds-color-bg - Unchecked box fill.
 * @cssprop --ds-color-bg-subtle - Readonly box fill.
 * @cssprop --ds-color-fg - Label text color.
 * @cssprop --ds-color-muted - Help and disabled text color.
 * @cssprop --ds-color-border - Unchecked box border.
 * @cssprop --ds-color-border-strong - Hover box border.
 * @cssprop --ds-color-accent - Checked and indeterminate fill.
 * @cssprop --ds-color-accent-hover - Checked hover fill.
 * @cssprop --ds-color-on-accent - Check and minus mark color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-color-danger - Invalid border and error text color.
 * @cssprop --ds-space-1 - Compact control gap.
 * @cssprop --ds-space-2 - Default control gap and help spacing.
 * @cssprop --ds-radius-sm - Box corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Small label and help size.
 * @cssprop --ds-font-size-md - Medium label size.
 * @cssprop --ds-line-height - Label line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsCheckboxChangeEventDetail>} ds-change - Fired when the user toggles the checkbox. Not fired when `disabled` or `readonly`.
 */
export class DsCheckbox extends LitElement {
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
      width: max-content;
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

    .base {
      display: inline-flex;
      align-items: center;
      gap: var(--ds-space-2, 0.5rem);
      cursor: pointer;
    }

    :host([disabled]) .base,
    :host(:state(--disabled)) .base,
    .base.is-disabled {
      cursor: not-allowed;
    }

    :host([readonly]) .base {
      cursor: default;
    }

    .control {
      position: relative;
      display: inline-flex;
      flex: 0 0 auto;
    }

    input {
      position: absolute;
      inset: 0;
      z-index: 1;
      margin: 0;
      opacity: 0;
      cursor: inherit;
    }

    .box {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: 1.125rem;
      height: 1.125rem;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-sm, 0.25rem);
      background: var(--ds-color-bg, #ffffff);
      color: var(--ds-color-on-accent, #ffffff);
    }

    :host([size='sm']) .box {
      width: 0.875rem;
      height: 0.875rem;
    }

    :host(:not([readonly])) .base:hover .box {
      border-color: var(--ds-color-border-strong, #6b7280);
    }

    .box.is-checked,
    .box.is-indeterminate {
      border-color: var(--ds-color-accent, #1d4ed8);
      background: var(--ds-color-accent, #1d4ed8);
    }

    :host(:not([readonly])) .base:hover .box.is-checked,
    :host(:not([readonly])) .base:hover .box.is-indeterminate {
      border-color: var(--ds-color-accent-hover, #1e40af);
      background: var(--ds-color-accent-hover, #1e40af);
    }

    input:focus-visible + .box {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    :host([invalid]) .box,
    .box.is-invalid {
      border-color: var(--ds-color-danger, #b91c1c);
    }

    :host([readonly]) .box:not(.is-checked):not(.is-indeterminate) {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    svg {
      width: 0.75rem;
      height: 0.75rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .label {
      font-size: var(--ds-font-size-md, 1rem);
    }

    :host([size='sm']) .label {
      font-size: var(--ds-font-size-sm, 0.875rem);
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
      .box {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }

      .box.is-checked,
      .box.is-indeterminate {
        border-color: Highlight;
        background: Highlight;
        color: HighlightText;
      }

      input:focus-visible + .box {
        outline-color: Highlight;
      }
    }
  `;

  /** Form submission key. */
  @property({ reflect: true })
  name = '';

  /** Submitted value when checked. */
  @property({ reflect: true })
  value = 'on';

  /**
   * Checked state. The HTML `checked` attribute seeds the reset default and
   * is not rewritten when the user toggles the control.
   */
  @property({ type: Boolean })
  checked = false;

  /** Mixed state matching native `HTMLInputElement.indeterminate`. */
  @property({ type: Boolean, attribute: false })
  indeterminate = false;

  /** Disables interaction and suppresses `ds-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents toggling while remaining focusable and form-associated. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Requires the checkbox to be checked before submit. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Explicit host error state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Control box and label scale. */
  @property({ reflect: true })
  size: DsCheckboxSize = 'md';

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #inputId = createId('ds-checkbox');

  /** @internal */
  readonly #helpId = createId('ds-checkbox-help');

  /** @internal */
  readonly #errorId = createId('ds-checkbox-error');

  /** @internal */
  #defaultChecked: boolean | undefined;

  /** @internal */
  #formDisabled = false;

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
    this.#captureDefaultChecked();
  }

  override willUpdate(): void {
    this.#captureDefaultChecked();
    // Reflect before render so FACE `formDisabledCallback` updates
    // `#formDisabled` before the inner input is rendered. Lit's default
    // reflection runs after `render()`, which left the inner control stale
    // after `disabled` flipped back to `false`.
    this.toggleAttribute('disabled', this.disabled);
  }

  override updated(): void {
    const input = this.#innerInput();
    if (input) {
      input.indeterminate = this.indeterminate;
    }
    this.#syncDisabledState();
    this.#syncFormState();
    this.#hasRendered = true;
  }

  override render() {
    const showError = this.#shouldShowError();
    const describedBy = this.#describedBy(showError);
    const boxClass = [
      'box',
      this.checked ? 'is-checked' : '',
      this.indeterminate ? 'is-indeterminate' : '',
      this.#ariaInvalid ? 'is-invalid' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return html`
      <label
        class="base ${this.#isDisabled ? 'is-disabled' : ''}"
        part="base"
        for=${this.#inputId}
      >
        <span class="control" part="control">
          <input
            id=${this.#inputId}
            type="checkbox"
            .checked=${this.checked}
            .indeterminate=${this.indeterminate}
            ?disabled=${this.#isDisabled}
            ?required=${this.required}
            aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
            aria-readonly=${this.readonly ? 'true' : 'false'}
            aria-describedby=${ifDefined(describedBy)}
            @click=${this.#onClick}
            @keydown=${this.#onKeyDown}
            @change=${this.#onChange}
          />
          <span class=${boxClass} aria-hidden="true">
            ${this.indeterminate
              ? svg`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"></path></svg>`
              : this.checked
                ? svg`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"></path></svg>`
                : null}
          </span>
        </span>
        <span class="label" part="label"><slot @slotchange=${this.#onLabelSlotChange}></slot></span>
      </label>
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

  /** @internal */
  formResetCallback(): void {
    this.#captureDefaultChecked();
    this.checked = this.#defaultChecked ?? false;
    this.indeterminate = false;
    this.#userValidated = false;
    this.#announceError = false;
    this.#form.setCustomValidity('');
    this.#syncFormState();
  }

  /** @internal */
  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state !== null;
    this.indeterminate = false;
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
  #captureDefaultChecked(): void {
    if (this.#defaultChecked !== undefined) {
      return;
    }
    this.#defaultChecked = this.hasAttribute('checked');
    if (this.hasAttribute('checked')) {
      this.checked = true;
    }
  }

  /** @internal */
  #innerInput(): HTMLInputElement | null {
    const input = this.renderRoot.querySelector('input');
    return input instanceof HTMLInputElement ? input : null;
  }

  /** @internal */
  #syncFormState(): void {
    const submitted = this.#isDisabled || !this.checked ? null : this.value;
    this.#form.setFormValue(submitted);
    const input = this.#innerInput();
    if (this.required && !this.checked) {
      this.#form.setValidity(
        { valueMissing: true },
        'Please check this box if you want to proceed.',
        input ?? undefined,
      );
      return;
    }
    this.#form.setValidity({}, '', input ?? undefined);
  }

  /** @internal */
  #shouldShowError(): boolean {
    if (this.invalid) {
      return this.#hasError || this.validationMessage.length > 0;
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
  #onLabelSlotChange(): void {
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
  #onClick(event: MouseEvent): void {
    if (!this.readonly || this.#isDisabled) {
      return;
    }
    event.preventDefault();
  }

  /** @internal */
  #onKeyDown(event: KeyboardEvent): void {
    if (!this.readonly || this.#isDisabled) {
      return;
    }
    if (event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
    }
  }

  /** @internal */
  #onChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (this.readonly) {
      input.checked = this.checked;
      input.indeterminate = this.indeterminate;
      return;
    }
    this.indeterminate = false;
    this.checked = input.checked;
    this.#userValidated = true;
    this.#syncFormState();
    if (this.#isDisabled) {
      input.checked = this.checked;
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsCheckboxChangeEventDetail>('ds-change', {
        bubbles: true,
        composed: true,
        detail: {
          checked: this.checked,
          indeterminate: this.indeterminate,
          originalEvent: event,
        },
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-checkbox': DsCheckbox;
  }
}
