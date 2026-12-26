import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { FormAssociatedController } from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsSwitchSize = 'sm' | 'md';
export type DsSwitchLabelPosition = 'start' | 'end';

export interface DsSwitchChangeEventDetail {
  checked: boolean;
  originalEvent: Event;
}

/**
 * A form-associated switch built on a native
 * `<button type="button" role="switch">` in Shadow DOM.
 *
 * Import `@acme-ds/ui/switch` for the class, then `@acme-ds/ui/switch/define`
 * to register `<ds-switch>`. The HTML `checked` attribute seeds the reset
 * default. Track and thumb visuals follow the inner `aria-checked` state.
 *
 * @tagname ds-switch
 *
 * @slot - Switch label.
 * @slot help - Helper description associated with the switch.
 * @slot error - Validation error text.
 *
 * @csspart base - Wrapper around the track and label.
 * @csspart track - The switch track.
 * @csspart thumb - The sliding thumb.
 * @csspart label - The default-slot label text.
 *
 * @cssprop --ds-color-bg - Thumb fill.
 * @cssprop --ds-color-bg-subtle - Unchecked and readonly track fill.
 * @cssprop --ds-color-fg - Label text color.
 * @cssprop --ds-color-muted - Help text color.
 * @cssprop --ds-color-border - Unchecked track border.
 * @cssprop --ds-color-border-strong - Hover track border.
 * @cssprop --ds-color-accent - Checked track fill.
 * @cssprop --ds-color-accent-hover - Checked hover track fill.
 * @cssprop --ds-color-on-accent - Checked thumb contrast color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-color-danger - Invalid track and error text color.
 * @cssprop --ds-space-2 - Gap between the track and label.
 * @cssprop --ds-radius-full - Track and thumb corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Small label and help size.
 * @cssprop --ds-font-size-md - Medium label size.
 * @cssprop --ds-line-height - Label line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 * @cssprop --ds-motion-duration-fast - Thumb slide duration.
 * @cssprop --ds-motion-easing - Thumb slide easing.
 *
 * @fires {CustomEvent<DsSwitchChangeEventDetail>} ds-change - Fired when the user toggles the switch. Not fired when `disabled` or `readonly`.
 */
export class DsSwitch extends LitElement {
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
    }

    :host([label-position='start']) .base {
      flex-direction: row-reverse;
    }

    button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      cursor: pointer;
    }

    button:disabled {
      cursor: not-allowed;
    }

    .track {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      width: 2.5rem;
      height: 1.5rem;
      padding: 0.125rem;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-full, 9999px);
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    :host([size='sm']) .track {
      width: 2rem;
      height: 1.25rem;
    }

    :host(:not([readonly])) button:hover:not(:disabled) .track {
      border-color: var(--ds-color-border-strong, #6b7280);
    }

    button[aria-checked='true'] .track {
      border-color: var(--ds-color-accent, #1d4ed8);
      background: var(--ds-color-accent, #1d4ed8);
    }

    :host(:not([readonly])) button[aria-checked='true']:hover:not(:disabled) .track {
      border-color: var(--ds-color-accent-hover, #1e40af);
      background: var(--ds-color-accent-hover, #1e40af);
    }

    button:focus-visible .track {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    :host([invalid]) .track,
    button[aria-invalid='true'] .track {
      border-color: var(--ds-color-danger, #b91c1c);
    }

    :host([readonly]) button,
    :host([readonly]) .label {
      cursor: default;
    }

    :host([readonly]) button[aria-checked='false'] .track {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .thumb {
      width: 1.125rem;
      height: 1.125rem;
      border-radius: var(--ds-radius-full, 9999px);
      background: var(--ds-color-bg, #ffffff);
      box-shadow: 0 0 0 1px var(--ds-color-border, #d1d5db);
      transform: translateX(0);
      transition:
        transform var(--ds-motion-duration-fast, 150ms) var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    :host([size='sm']) .thumb {
      width: 0.875rem;
      height: 0.875rem;
    }

    button[aria-checked='true'] .thumb {
      background: var(--ds-color-on-accent, #ffffff);
      box-shadow: none;
      transform: translateX(1rem);
    }

    :host([size='sm']) button[aria-checked='true'] .thumb {
      transform: translateX(0.75rem);
    }

    .label {
      font-size: var(--ds-font-size-md, 1rem);
      cursor: pointer;
    }

    :host([size='sm']) .label {
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    :host([disabled]) .label,
    :host(:state(--disabled)) .label,
    .base.is-disabled .label {
      cursor: not-allowed;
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

    @media (prefers-reduced-motion: reduce) {
      .thumb {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      .track {
        border-color: CanvasText;
        background: Canvas;
      }

      button[aria-checked='true'] .track {
        border-color: Highlight;
        background: Highlight;
      }

      .thumb {
        background: CanvasText;
        box-shadow: none;
      }

      button[aria-checked='true'] .thumb {
        background: HighlightText;
      }

      button:focus-visible .track {
        outline-color: Highlight;
      }
    }
  `;

  /** Form submission key. */
  @property({ reflect: true })
  name = '';

  /** Submitted value when on. */
  @property({ reflect: true })
  value = 'on';

  /**
   * On/off state. The HTML `checked` attribute seeds the reset default and
   * is not rewritten when the user toggles the control.
   */
  @property({ type: Boolean })
  checked = false;

  /** Disables interaction and suppresses `ds-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents toggling while remaining focusable and form-associated. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Requires the switch to be on before submit. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Explicit host error state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Track and thumb scale. */
  @property({ reflect: true })
  size: DsSwitchSize = 'md';

  /** Label placement relative to the track. */
  @property({ attribute: 'label-position', reflect: true })
  labelPosition: DsSwitchLabelPosition = 'end';

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #buttonId = createId('ds-switch');

  /** @internal */
  readonly #helpId = createId('ds-switch-help');

  /** @internal */
  readonly #errorId = createId('ds-switch-error');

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
    const showError = this.#shouldShowError();
    const describedBy = this.#describedBy(showError);

    return html`
      <div class="base ${this.#isDisabled ? 'is-disabled' : ''}" part="base">
        <button
          id=${this.#buttonId}
          type="button"
          role="switch"
          aria-checked=${this.checked ? 'true' : 'false'}
          aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
          aria-readonly=${this.readonly ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy)}
          aria-required=${ifDefined(this.required ? 'true' : undefined)}
          ?disabled=${this.#isDisabled}
          @click=${this.#onClick}
        >
          <span class="track" part="track">
            <span class="thumb" part="thumb"></span>
          </span>
        </button>
        <label class="label" part="label" for=${this.#buttonId}>
          <slot @slotchange=${this.#onLabelSlotChange}></slot>
        </label>
      </div>
      <div class="help" id=${this.#helpId} ?hidden=${!this.#hasHelp}>
        <slot name="help" @slotchange=${this.#onHelpSlotChange}></slot>
      </div>
      <div
        class="error"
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

  /** Reports validity and focuses the inner button when invalid. */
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
    this.#userValidated = false;
    this.#announceError = false;
    this.#form.setCustomValidity('');
    this.#syncFormState();
  }

  /** @internal */
  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state !== null;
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
  #innerButton(): HTMLButtonElement | null {
    const button = this.renderRoot.querySelector('button');
    return button instanceof HTMLButtonElement ? button : null;
  }

  /** @internal */
  #syncFormState(): void {
    const submitted = this.#isDisabled || !this.checked ? null : this.value;
    this.#form.setFormValue(submitted);
    const button = this.#innerButton();
    if (this.required && !this.checked) {
      this.#form.setValidity(
        { valueMissing: true },
        'Please turn on this switch if you want to proceed.',
        button ?? undefined,
      );
      return;
    }
    this.#form.setValidity({}, '', button ?? undefined);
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
    if (this.#isDisabled || this.readonly) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    this.checked = !this.checked;
    this.#userValidated = true;
    this.#syncFormState();
    this.dispatchEvent(
      new CustomEvent<DsSwitchChangeEventDetail>('ds-change', {
        bubbles: true,
        composed: true,
        detail: { checked: this.checked, originalEvent: event },
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-switch': DsSwitch;
  }
}
