import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { FormAssociatedController } from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import {
  getNextEnabledIndex,
  getTabStopIndex,
  tabindexFor,
} from '../internal/roving-tabindex.js';
import { slotHasContent } from '../internal/slot.js';
import { DsRadio } from './ds-radio.js';

export type DsRadioGroupOrientation = 'vertical' | 'horizontal';

export interface DsRadioGroupChangeEventDetail {
  value: string;
  originalEvent: Event;
}

/**
 * A form-associated radio group that owns slotted `<ds-radio>` options.
 *
 * Import `@acme-ds/ui/radio-group` for the classes, then
 * `@acme-ds/ui/radio-group/define` to register `<ds-radio-group>` and
 * `<ds-radio>`. The HTML `value` attribute seeds the reset default; live
 * selection updates the property without reflecting back to the attribute.
 *
 * @tagname ds-radio-group
 *
 * @slot - Slotted `<ds-radio>` options.
 * @slot label - Group legend associated with the radiogroup.
 * @slot help - Helper description associated with the group.
 * @slot error - Validation error text.
 *
 * @csspart base - Outer group wrapper.
 * @csspart legend - Group label container.
 * @csspart group - Radiogroup container wrapping the default slot.
 * @csspart help - Helper text container.
 * @csspart error - Error text container.
 *
 * @cssprop --ds-color-fg - Label and option text color.
 * @cssprop --ds-color-muted - Help and readonly text color.
 * @cssprop --ds-color-bg-subtle - Readonly option surface.
 * @cssprop --ds-color-danger - Invalid legend and error text color.
 * @cssprop --ds-space-1 - Compact stack gap.
 * @cssprop --ds-space-2 - Default option gap.
 * @cssprop --ds-space-3 - Horizontal option gap.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Help and error size.
 * @cssprop --ds-font-size-md - Legend size.
 * @cssprop --ds-font-weight-medium - Legend weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsRadioGroupChangeEventDetail>} ds-change - Fired when the user selects a different option. Not fired when `disabled`, `readonly`, or when re-selecting the current value.
 */
export class DsRadioGroup extends LitElement {
  static readonly formAssociated = true;

  static override styles = css`
    :host {
      display: inline-flex;
      flex-direction: column;
      gap: var(--ds-space-1, 0.25rem);
      max-width: 100%;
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

    :host([readonly]) .group {
      color: var(--ds-color-muted, #4b5563);
    }

    .base {
      display: flex;
      flex-direction: column;
      gap: var(--ds-space-1, 0.25rem);
    }

    .legend {
      font-size: var(--ds-font-size-md, 1rem);
      font-weight: var(--ds-font-weight-medium, 500);
    }

    :host([invalid]) .legend,
    .base.is-invalid .legend {
      color: var(--ds-color-danger, #b91c1c);
    }

    .group {
      display: flex;
      flex-direction: column;
      gap: var(--ds-space-2, 0.5rem);
    }

    :host([orientation='horizontal']) .group {
      flex-direction: row;
      flex-wrap: wrap;
      gap: var(--ds-space-3, 0.75rem);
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
   * Selected option value. The HTML `value` attribute seeds the reset default
   * and is not rewritten when the user changes selection.
   */
  @property()
  value = '';

  /** Layout axis for the slotted radios. Arrow keys work on both axes. */
  @property({ reflect: true })
  orientation: DsRadioGroupOrientation = 'vertical';

  /** Disables every child radio and suppresses `ds-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents selection changes while remaining focusable and form-associated. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Requires a selected value before submit. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Explicit host error state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #labelId = createId('ds-radio-group-label');

  /** @internal */
  readonly #helpId = createId('ds-radio-group-help');

  /** @internal */
  readonly #errorId = createId('ds-radio-group-error');

  /** @internal */
  #defaultValue: string | undefined;

  /** @internal */
  #formDisabled = false;

  /** @internal */
  #hasLabel = false;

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

  /** @internal */
  #radios: DsRadio[] = [];

  /** @internal */
  #selectionLocked = false;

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
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#onKeyDown);
    super.disconnectedCallback();
  }

  override willUpdate(): void {
    this.#captureDefaultValue();
    // Reflect before render so FACE `formDisabledCallback` updates
    // `#formDisabled` before the inner control is rendered. Lit's default
    // reflection runs after `render()`, which left the inner control stale
    // after `disabled` flipped back to `false`.
    this.toggleAttribute('disabled', this.disabled);
  }

  override firstUpdated(): void {
    this.#syncRadios();
  }

  override updated(): void {
    this.#syncDisabledState();
    this.#syncFormState();
    this.#syncRadios();
    this.#hasRendered = true;
  }

  override render() {
    const showError = this.#shouldShowError();
    const describedBy = this.#describedBy(showError);

    return html`
      <div
        class="base ${this.#isDisabled ? 'is-disabled' : ''} ${this.#ariaInvalid ? 'is-invalid' : ''}"
        part="base"
      >
        <div class="legend" part="legend" id=${this.#labelId} ?hidden=${!this.#hasLabel}>
          <slot name="label" @slotchange=${this.#onLabelSlotChange}></slot>
        </div>
        <div
          class="group"
          part="group"
          role="radiogroup"
          aria-labelledby=${ifDefined(this.#hasLabel ? this.#labelId : undefined)}
          aria-describedby=${ifDefined(describedBy)}
          aria-required=${ifDefined(this.required ? 'true' : undefined)}
          aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
          aria-disabled=${this.#isDisabled ? 'true' : 'false'}
          aria-readonly=${this.readonly ? 'true' : 'false'}
          aria-orientation=${this.orientation}
        >
          <slot @slotchange=${this.#onRadioSlotChange}></slot>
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

  /** Returns whether the control satisfies its constraints. */
  checkValidity(): boolean {
    this.#syncFormState();
    return this.#form.checkValidity();
  }

  /** Reports validity and focuses the tabbable radio when invalid. */
  reportValidity(): boolean {
    this.#userValidated = true;
    this.#syncFormState();
    const valid = this.#form.reportValidity();
    if (!valid && this.#hasRendered) {
      this.#announceError = true;
      this.#tabbableRadio()?.focus();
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

  /**
   * Selects a child radio from pointer or keyboard activation.
   *
   * @internal
   */
  selectRadio(radio: DsRadio, originalEvent: Event): void {
    if (this.#isDisabled || this.readonly || radio.effectivelyDisabled) {
      return;
    }
    if (this.value === radio.value && radio.checked) {
      radio.focus();
      return;
    }

    this.value = radio.value;
    this.#selectionLocked = true;
    this.#userValidated = true;
    this.#syncRadios();
    this.#syncFormState();
    radio.focus();
    this.dispatchEvent(
      new CustomEvent<DsRadioGroupChangeEventDetail>('ds-change', {
        bubbles: true,
        composed: true,
        detail: { value: this.value, originalEvent },
      }),
    );
  }

  /** @internal */
  formResetCallback(): void {
    this.#captureDefaultValue();
    this.value = this.#defaultValue ?? '';
    this.#selectionLocked = true;
    this.#userValidated = false;
    this.#announceError = false;
    this.#form.setCustomValidity('');
    this.#syncRadios();
    this.#syncFormState();
  }

  /** @internal */
  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.value = typeof state === 'string' ? state : '';
    this.#selectionLocked = true;
    this.#syncRadios();
    this.#syncFormState();
  }

  /** @internal */
  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#syncDisabledState();
    this.#syncRadios();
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
  #queryRadios(): DsRadio[] {
    const slot = this.shadowRoot?.querySelector('slot:not([name])');
    if (slot instanceof HTMLSlotElement) {
      return slot
        .assignedElements({ flatten: true })
        .filter((node): node is DsRadio => node instanceof DsRadio);
    }
    return Array.from(this.querySelectorAll('ds-radio')).filter(
      (node): node is DsRadio => node instanceof DsRadio,
    );
  }

  /** @internal */
  #syncRadios(): void {
    this.#radios = this.#queryRadios();
    if (!this.#selectionLocked && this.#radios.length > 0) {
      if (!this.value) {
        const initiallyChecked = this.#radios.find((radio) => radio.checked && radio.value);
        if (initiallyChecked) {
          this.value = initiallyChecked.value;
        }
      }
      this.#selectionLocked = true;
    }

    const items = this.#radios.map((radio) => ({
      disabled: radio.disabled || this.#isDisabled,
    }));
    const selectedIndex = this.#radios.findIndex((radio) => radio.value === this.value);
    const tabStopIndex = getTabStopIndex(items, selectedIndex);

    this.#radios.forEach((radio, index) => {
      radio.setGroupState({
        checked: radio.value === this.value && this.value !== '',
        groupDisabled: this.#isDisabled,
        groupReadonly: this.readonly,
        tabIndex: tabindexFor(index, tabStopIndex),
      });
    });
  }

  /** @internal */
  #tabbableRadio(): DsRadio | undefined {
    return this.#radios.find((radio) => radio.tabIndex === 0) ?? this.#radios[0];
  }

  /** @internal */
  #syncFormState(): void {
    const submitted = this.#isDisabled || !this.value ? null : this.value;
    this.#form.setFormValue(submitted);
    const anchor = this.#tabbableRadio();
    if (this.required && !this.value) {
      this.#form.setValidity(
        { valueMissing: true },
        'Please select one of these options.',
        anchor,
      );
      return;
    }
    this.#form.setValidity({}, '', anchor);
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
  #onLabelSlotChange(event: Event): void {
    this.#hasLabel = slotHasContent(event.target as HTMLSlotElement);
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
  #onRadioSlotChange(): void {
    this.#syncRadios();
    this.requestUpdate();
  }

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    const radio = event
      .composedPath()
      .find((node): node is DsRadio => node instanceof DsRadio);
    if (!radio || this.#isDisabled) {
      return;
    }
    if (this.readonly) {
      const key = event.key;
      if (
        key === 'ArrowDown' ||
        key === 'ArrowRight' ||
        key === 'ArrowUp' ||
        key === 'ArrowLeft'
      ) {
        event.preventDefault();
      }
      return;
    }

    const key = event.key;
    const nextKeys = key === 'ArrowDown' || key === 'ArrowRight';
    const prevKeys = key === 'ArrowUp' || key === 'ArrowLeft';
    if (!nextKeys && !prevKeys) {
      return;
    }

    event.preventDefault();
    this.#radios = this.#queryRadios();
    const items = this.#radios.map((item) => ({
      disabled: item.disabled || this.#isDisabled,
    }));
    const currentIndex = this.#radios.indexOf(radio);
    const nextIndex = getNextEnabledIndex(items, currentIndex, nextKeys ? 1 : -1);
    const nextRadio = nextIndex >= 0 ? this.#radios[nextIndex] : undefined;
    if (nextRadio) {
      this.selectRadio(nextRadio, event);
    }
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-radio-group': DsRadioGroup;
  }
}
