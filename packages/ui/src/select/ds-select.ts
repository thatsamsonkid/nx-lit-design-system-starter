import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { FloatingSession } from '../internal/floating.js';
import { FormAssociatedController } from '../internal/form-associated.js';
import { createId } from '../internal/id.js';
import {
  getNextEnabledIndex,
  getTabStopIndex,
  tabindexFor,
} from '../internal/roving-tabindex.js';
import { slotHasContent } from '../internal/slot.js';
import { DsOption } from './ds-option.js';

export type DsSelectSize = 'sm' | 'md' | 'lg';

export interface DsSelectChangeEventDetail {
  value: string;
  values: string[];
  originalEvent: Event;
}

type ToggleLikeEvent = Event & {
  newState?: string;
};

/**
 * A form-associated select-only combobox that owns slotted `<ds-option>`
 * children, optional `<ds-option-group>` wrappers, and opens a Popover API
 * listbox.
 *
 * Import `@acme-ds/ui/select` for the classes, then `@acme-ds/ui/select/define`
 * to register `<ds-select>`, `<ds-option>`, and `<ds-option-group>`. There is
 * no separate `./option` subpath. The HTML `value` attribute seeds the reset
 * default; live selection updates the property without reflecting back to the
 * attribute. Active option focus uses roving tabindex on the light-DOM
 * option hosts because `aria-activedescendant` cannot cross shadow roots.
 *
 * Single-select keeps `value: string` as the source of truth. Multi-select
 * (`multiple`) uses the JS-only `values: string[]` property. `ds-change`
 * always includes both `value` (`values[0] ?? ''` in multi-select) and
 * `values`.
 *
 * @tagname ds-select
 *
 * @slot label - Visible field label. Takes precedence over the `label` property.
 * @slot - Slotted `<ds-option>` and `<ds-option-group>` elements.
 * @slot help - Helper description associated with the combobox.
 * @slot error - Validation error text.
 *
 * @csspart label - The field label.
 * @csspart trigger - Combobox button that opens the listbox.
 * @csspart value - Selected option text or placeholder.
 * @csspart listbox - Popover listbox wrapping the default slot.
 * @csspart help - Helper text container.
 * @csspart error - Error text container.
 *
 * @cssprop --ds-color-bg - Trigger and listbox surface.
 * @cssprop --ds-color-bg-subtle - Disabled and readonly trigger surface.
 * @cssprop --ds-color-fg - Label, value, and option text color.
 * @cssprop --ds-color-muted - Placeholder and help text color.
 * @cssprop --ds-color-border - Trigger and listbox border.
 * @cssprop --ds-color-border-strong - Hover trigger border.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-color-danger - Invalid border and error text color.
 * @cssprop --ds-shadow-md - Listbox elevation.
 * @cssprop --ds-space-1 - Compact label and help spacing.
 * @cssprop --ds-space-2 - Default trigger padding and stack gap.
 * @cssprop --ds-space-3 - Comfortable trigger padding.
 * @cssprop --ds-space-4 - Large trigger padding.
 * @cssprop --ds-radius-md - Trigger and listbox corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Small trigger and help text size.
 * @cssprop --ds-font-size-md - Medium trigger text size.
 * @cssprop --ds-font-size-lg - Large trigger text size.
 * @cssprop --ds-font-weight-medium - Label weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsSelectChangeEventDetail>} ds-change - Fired when the user commits a different option or toggles a multi-select option. Not fired when `disabled`, `readonly`, or when re-selecting the current single-select value. `detail.values` is always a `string[]`.
 * @fires {CustomEvent<void>} ds-open - Fired after the listbox opens. Not fired when `disabled` or `readonly`.
 * @fires {CustomEvent<void>} ds-close - Fired after the listbox closes. Not fired when `disabled`.
 */
export class DsSelect extends LitElement {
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

    .trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ds-space-2, 0.5rem);
      box-sizing: border-box;
      width: 100%;
      margin: 0;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
      padding: var(--ds-space-2, 0.5rem) var(--ds-space-3, 0.75rem);
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-md, 1rem);
      text-align: start;
      cursor: pointer;
    }

    :host(:not([readonly])) .trigger:hover:not(:disabled) {
      border-color: var(--ds-color-border-strong, #6b7280);
    }

    .trigger:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    :host([invalid]) .trigger,
    .trigger.is-invalid {
      border-color: var(--ds-color-danger, #b91c1c);
    }

    :host([disabled]) .trigger,
    :host(:state(--disabled)) .trigger,
    .trigger:disabled {
      background: var(--ds-color-bg-subtle, #f3f4f6);
      cursor: not-allowed;
    }

    :host([readonly]) .trigger {
      background: var(--ds-color-bg-subtle, #f3f4f6);
      cursor: default;
    }

    :host([size='sm']) .trigger,
    :host([size='sm']) label {
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    :host([size='sm']) .trigger {
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
    }

    :host([size='lg']) .trigger {
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
      font-size: var(--ds-font-size-lg, 1.125rem);
    }

    .value {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .value.is-placeholder {
      color: var(--ds-color-muted, #4b5563);
    }

    .chevron {
      flex: 0 0 auto;
      width: 0.5rem;
      height: 0.5rem;
      border-right: 2px solid currentColor;
      border-bottom: 2px solid currentColor;
      transform: rotate(45deg) translateY(-0.1rem);
    }

    .listbox {
      position: fixed;
      inset: auto;
      z-index: 1;
      box-sizing: border-box;
      max-height: 16rem;
      margin: 0;
      overflow: auto;
      padding: var(--ds-space-1, 0.25rem);
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
      color: var(--ds-color-fg, #111827);
      box-shadow: var(--ds-shadow-md, 0 4px 12px rgb(17 24 39 / 0.12));
    }

    .listbox:not(:popover-open):not([data-open]) {
      display: none;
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
      .trigger:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  /** Form submission key. */
  @property({ reflect: true })
  name = '';

  /**
   * Selected option value. The HTML `value` attribute seeds the reset default
   * and is not rewritten when the user changes selection. In `multiple` mode
   * this mirrors `values[0] ?? ''`.
   */
  @property()
  value = '';

  /**
   * Selected option values in `multiple` mode. JavaScript-only; never read
   * from or written to a JSON attribute.
   */
  @property({ attribute: false })
  values: string[] = [];

  /** Allows more than one selected option and keeps the listbox open on toggle. */
  @property({ type: Boolean, reflect: true })
  multiple = false;

  /** Whether the listbox is open. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Placeholder shown when no option is selected. */
  @property({ reflect: true })
  placeholder = '';

  /** Control scale. */
  @property({ reflect: true })
  size: DsSelectSize = 'md';

  /** Disables the trigger and suppresses `ds-change`, `ds-open`, and `ds-close`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents opening and selection while remaining focusable and form-associated. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Requires a selected value before submit. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Explicit host error state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Plain-text label used when the `label` slot is empty. */
  @property()
  label = '';

  /** @internal */
  readonly #form = new FormAssociatedController(this);

  /** @internal */
  readonly #triggerId = createId('ds-select-trigger');

  /** @internal */
  readonly #labelId = createId('ds-select-label');

  /** @internal */
  readonly #valueId = createId('ds-select-value');

  /** @internal */
  readonly #listboxId = createId('ds-select-listbox');

  /** @internal */
  readonly #helpId = createId('ds-select-help');

  /** @internal */
  readonly #errorId = createId('ds-select-error');

  /** @internal */
  readonly #floating = new FloatingSession();

  /** @internal */
  #defaultValue: string | undefined;

  /** @internal */
  #defaultValues: string[] | undefined;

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
  #options: DsOption[] = [];

  /** @internal */
  #activeIndex = -1;

  /** @internal */
  #selectionLocked = false;

  /** @internal */
  #syncingPopover = false;

  /** @internal */
  #typeahead = '';

  /** @internal */
  #typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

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
    this.#clearTypeahead();
    this.#floating.stop();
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
    this.#syncOptions();
    this.#syncPopover();
  }

  override updated(): void {
    if (this.readonly && this.open) {
      this.open = false;
    }
    this.#syncDisabledState();
    this.#syncFormState();
    this.#syncOptions();
    this.#syncPopover();
    this.#hasRendered = true;
  }

  override render() {
    const showLabel = this.#hasLabelSlot || this.label.length > 0;
    const showError = this.#shouldShowError();
    const describedBy = this.#describedBy(showError);
    const display = this.#displayValue();

    return html`
      <label part="label" id=${this.#labelId} for=${this.#triggerId} ?hidden=${!showLabel}>
        <slot name="label" @slotchange=${this.#onLabelSlotChange}>${this.label}</slot>
      </label>
      <button
        class="trigger ${this.#ariaInvalid ? 'is-invalid' : ''}"
        part="trigger"
        id=${this.#triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-controls=${this.#listboxId}
        aria-labelledby=${this.#labelledBy(showLabel)}
        aria-describedby=${ifDefined(describedBy)}
        aria-invalid=${this.#ariaInvalid ? 'true' : 'false'}
        aria-required=${ifDefined(this.required ? 'true' : undefined)}
        aria-disabled=${this.#isDisabled ? 'true' : 'false'}
        aria-readonly=${this.readonly ? 'true' : 'false'}
        ?disabled=${this.#isDisabled}
        @pointerdown=${this.#onTriggerPointerDown}
        @pointercancel=${this.#onTriggerPointerCancel}
        @click=${this.#onTriggerClick}
      >
        <span
          class="value ${display.placeholder ? 'is-placeholder' : ''}"
          part="value"
          id=${this.#valueId}
        >
          ${display.text}
        </span>
        <span class="chevron" aria-hidden="true"></span>
      </button>
      <div
        class="listbox"
        part="listbox"
        id=${this.#listboxId}
        role="listbox"
        popover="auto"
        aria-labelledby=${ifDefined(showLabel ? this.#labelId : undefined)}
        aria-multiselectable=${ifDefined(this.multiple ? 'true' : undefined)}
        @toggle=${this.#onToggle}
      >
        <slot @slotchange=${this.#onOptionSlotChange}></slot>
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
    `;
  }

  /** Opens the listbox. */
  show(): void {
    if (this.#isDisabled || this.readonly) {
      return;
    }
    this.#openList('selected');
  }

  /** Closes the listbox and returns focus to the trigger. */
  hide(): void {
    this.#closeList(true);
  }

  /** Returns whether the control satisfies its constraints. */
  checkValidity(): boolean {
    this.#syncFormState();
    return this.#form.checkValidity();
  }

  /** Reports validity and focuses the trigger when invalid. */
  reportValidity(): boolean {
    this.#userValidated = true;
    this.#syncFormState();
    const valid = this.#form.reportValidity();
    if (!valid && this.#hasRendered) {
      this.#announceError = true;
      this.#trigger()?.focus();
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
   * Commits a child option from pointer activation.
   *
   * @internal
   */
  selectOption(option: DsOption, originalEvent: Event): void {
    if (this.#isDisabled || this.readonly || option.unavailable) {
      return;
    }
    this.#commitOption(option, originalEvent, !this.multiple);
  }

  /**
   * Moves the active option to the hovered child while the listbox is open.
   *
   * @internal
   */
  activateOption(option: DsOption): void {
    if (!this.open || this.#isDisabled || this.readonly || option.unavailable) {
      return;
    }
    this.#syncOptions();
    const index = this.#options.indexOf(option);
    if (index < 0 || index === this.#activeIndex) {
      return;
    }
    this.#activeIndex = index;
    this.#syncOptions();
  }

  /**
   * Resyncs option discovery after a nested group changes.
   *
   * @internal
   */
  syncFromOptionGroup(): void {
    this.#syncOptions();
    this.requestUpdate();
  }

  /** @internal */
  formResetCallback(): void {
    this.#captureDefaultValue();
    if (this.multiple) {
      this.values = [...(this.#defaultValues ?? [])];
      this.value = this.values[0] ?? '';
    } else {
      this.value = this.#defaultValue ?? '';
      this.values = this.value ? [this.value] : [];
    }
    this.#selectionLocked = true;
    this.#userValidated = false;
    this.#announceError = false;
    this.#form.setCustomValidity('');
    this.#closeList(false);
    this.#syncOptions();
    this.#syncFormState();
  }

  /** @internal */
  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (state instanceof FormData) {
      const restored = this.name
        ? state.getAll(this.name).map((entry) => String(entry))
        : [];
      this.values = restored;
      this.value = restored[0] ?? '';
    } else if (typeof state === 'string') {
      this.value = state;
      this.values = state ? [state] : [];
    } else {
      this.value = '';
      this.values = [];
    }
    this.#selectionLocked = true;
    this.#syncOptions();
    this.#syncFormState();
  }

  /** @internal */
  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    if ((this.#isDisabled || this.readonly) && this.open) {
      this.#closeList(false);
    }
    this.#syncDisabledState();
    this.#syncOptions();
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
    this.#defaultValues = [...this.values];
  }

  /** @internal */
  #queryOptions(): DsOption[] {
    return Array.from(this.querySelectorAll('ds-option')).filter(
      (node): node is DsOption => node instanceof DsOption,
    );
  }

  /** @internal */
  #optionDisabled(option: DsOption): boolean {
    return option.unavailable || this.#isDisabled;
  }

  /** @internal */
  #selectedIndex(): number {
    if (this.multiple) {
      if (this.values.length === 0) {
        return -1;
      }
      const selected = new Set(this.values);
      return this.#options.findIndex((option) => option.value !== '' && selected.has(option.value));
    }
    if (!this.value) {
      return -1;
    }
    return this.#options.findIndex((option) => option.value === this.value);
  }

  /** @internal */
  #normalizeValues(values: string[]): string[] {
    const seen = new Set<string>();
    const next: string[] = [];
    for (const value of values) {
      if (!value || seen.has(value)) {
        continue;
      }
      seen.add(value);
      next.push(value);
    }
    return next;
  }

  /** @internal */
  #syncSelectionMirrors(): void {
    if (this.multiple) {
      const normalized = this.#normalizeValues(this.values);
      if (
        normalized.length !== this.values.length ||
        normalized.some((value, index) => value !== this.values[index])
      ) {
        this.values = normalized;
      }
      const nextValue = this.values[0] ?? '';
      if (this.value !== nextValue) {
        this.value = nextValue;
      }
      return;
    }
    const nextValues = this.value ? [this.value] : [];
    if (
      nextValues.length !== this.values.length ||
      nextValues.some((value, index) => value !== this.values[index])
    ) {
      this.values = nextValues;
    }
  }

  /** @internal */
  #syncOptions(): void {
    this.#options = this.#queryOptions();
    this.#syncSelectionMirrors();
    if (!this.#selectionLocked && this.#options.length > 0) {
      if (this.multiple) {
        if (this.values.length === 0) {
          const initiallySelected = this.#options
            .filter(
              (option) =>
                option.selected && option.value && !this.#optionDisabled(option),
            )
            .map((option) => option.value);
          if (initiallySelected.length > 0) {
            this.values = this.#normalizeValues(initiallySelected);
            this.value = this.values[0] ?? '';
          }
        }
        if (this.#defaultValues !== undefined && this.#defaultValues.length === 0) {
          this.#defaultValues = [...this.values];
        }
      } else if (!this.value) {
        const initiallySelected = this.#options.find(
          (option) =>
            option.selected && option.value && !this.#optionDisabled(option),
        );
        if (initiallySelected) {
          this.value = initiallySelected.value;
        }
      }
      this.#selectionLocked = true;
    }

    if (this.#activeIndex >= this.#options.length) {
      this.#activeIndex = -1;
    }

    const selectedSet = this.multiple ? new Set(this.values) : null;
    const isSelected = (option: DsOption): boolean => {
      if (!option.value) {
        return false;
      }
      return selectedSet ? selectedSet.has(option.value) : option.value === this.value;
    };

    const items = this.#options.map((option) => ({
      disabled: this.#optionDisabled(option),
    }));
    const selectedIndex = this.#options.findIndex(isSelected);
    if (this.open && this.#activeIndex < 0) {
      this.#activeIndex = getTabStopIndex(items, selectedIndex);
    }
    const tabStopIndex = this.open ? this.#activeIndex : -1;

    this.#options.forEach((option, index) => {
      option.setOptionState({
        selected: isSelected(option),
        active: this.open && index === this.#activeIndex,
        tabIndex: this.open ? tabindexFor(index, tabStopIndex) : -1,
      });
    });
  }

  /** @internal */
  #syncFormState(): void {
    const anchor = this.#trigger();
    if (this.multiple) {
      if (this.#isDisabled || this.values.length === 0 || !this.name) {
        this.#form.setFormValue(null);
      } else if (typeof FormData === 'function') {
        const data = new FormData();
        for (const value of this.values) {
          data.append(this.name, value);
        }
        this.#form.setFormValue(data);
      } else {
        this.#form.setFormValue(null);
      }
      if (this.required && this.values.length === 0) {
        this.#form.setValidity(
          { valueMissing: true },
          'Please select an option.',
          anchor ?? undefined,
        );
        return;
      }
      this.#form.setValidity({}, '', anchor ?? undefined);
      return;
    }

    const submitted = this.#isDisabled || !this.value ? null : this.value;
    this.#form.setFormValue(submitted);
    if (this.required && !this.value) {
      this.#form.setValidity(
        { valueMissing: true },
        'Please select an option.',
        anchor ?? undefined,
      );
      return;
    }
    this.#form.setValidity({}, '', anchor ?? undefined);
  }

  /** @internal */
  #optionLabel(option: DsOption): string {
    return option.labelText || option.value;
  }

  /** @internal */
  #displayValue(): { text: string; placeholder: boolean } {
    if (this.multiple) {
      if (this.values.length === 0) {
        return { text: this.placeholder, placeholder: this.placeholder.length > 0 };
      }
      if (this.values.length > 2) {
        return { text: `${this.values.length} selected`, placeholder: false };
      }
      const options = this.#options.length > 0 ? this.#options : this.#queryOptions();
      const optionByValue = new Map<string, DsOption>();
      for (const option of options) {
        if (!optionByValue.has(option.value)) {
          optionByValue.set(option.value, option);
        }
      }
      const selected: DsOption[] = [];
      for (const value of this.values) {
        const match = optionByValue.get(value);
        if (match) {
          selected.push(match);
        }
      }
      const labels =
        selected.length > 0
          ? selected.map((option) => this.#optionLabel(option))
          : this.values;
      return { text: labels.join(', '), placeholder: false };
    }

    const options = this.#options.length > 0 ? this.#options : this.#queryOptions();
    const selected = options.find(
      (option) => option.value === this.value && this.value !== '',
    );
    if (selected) {
      return { text: selected.labelText || selected.value, placeholder: false };
    }
    if (this.value) {
      return { text: this.value, placeholder: false };
    }
    return { text: this.placeholder, placeholder: this.placeholder.length > 0 };
  }

  /** @internal */
  #shouldShowError(): boolean {
    if (this.invalid) {
      return this.#hasErrorSlot || this.validationMessage.length > 0;
    }
    return this.#userValidated && !this.validity.valid;
  }

  /** @internal */
  #labelledBy(showLabel: boolean): string {
    return showLabel ? `${this.#labelId} ${this.#valueId}` : this.#valueId;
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
  #trigger(): HTMLButtonElement | null {
    const trigger = this.shadowRoot?.querySelector('[part="trigger"]');
    return trigger instanceof HTMLButtonElement ? trigger : null;
  }

  /** @internal */
  #listbox(): HTMLElement | null {
    const listbox = this.shadowRoot?.querySelector('[part="listbox"]');
    return listbox instanceof HTMLElement ? listbox : null;
  }

  /** @internal */
  #openList(target: 'selected' | 'first' | 'last'): void {
    if (this.#isDisabled || this.readonly) {
      return;
    }
    this.#syncOptions();
    const items = this.#options.map((option) => ({
      disabled: this.#optionDisabled(option),
    }));
    const selectedIndex = this.#selectedIndex();
    if (target === 'first') {
      this.#activeIndex = items.findIndex((item) => !item.disabled);
    } else if (target === 'last') {
      this.#activeIndex = items.length - 1;
      while (this.#activeIndex >= 0 && items[this.#activeIndex]?.disabled) {
        this.#activeIndex -= 1;
      }
    } else {
      this.#activeIndex = getTabStopIndex(items, selectedIndex);
    }
    const wasOpen = this.open;
    this.open = true;
    this.#syncOptions();
    void this.updateComplete.then(() => {
      this.#focusActiveOption();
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
  #closeList(restoreFocus: boolean): void {
    const wasOpen = this.open;
    this.open = false;
    this.#activeIndex = -1;
    this.#floating.stop();
    this.#syncOptions();
    if (restoreFocus) {
      void this.updateComplete.then(() => {
        this.#trigger()?.focus();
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
    const listbox = this.#listbox();
    const trigger = this.#trigger();
    if (!listbox || !trigger) {
      return;
    }

    if ((this.#isDisabled || this.readonly) && this.open) {
      this.open = false;
      return;
    }

    const shouldOpen = this.open && !this.#isDisabled && !this.readonly;
    let isOpen = listbox.hasAttribute('data-open');
    try {
      isOpen = isOpen || listbox.matches(':popover-open');
    } catch {
      // `:popover-open` is unsupported in this engine.
    }

    if (shouldOpen && !isOpen) {
      this.#showPopover(listbox, trigger);
      return;
    }
    if (!shouldOpen && isOpen) {
      this.#hidePopover(listbox);
    } else if (shouldOpen) {
      this.#position(listbox, trigger);
    }
  }

  /** @internal */
  #showPopover(listbox: HTMLElement, trigger: HTMLElement): void {
    this.#syncingPopover = true;
    if (typeof listbox.showPopover === 'function') {
      try {
        listbox.showPopover();
      } catch {
        listbox.setAttribute('data-open', '');
      }
    } else {
      listbox.setAttribute('data-open', '');
      listbox.style.display = 'block';
    }
    this.#position(listbox, trigger);
    this.#syncingPopover = false;
  }

  /** @internal */
  #hidePopover(listbox: HTMLElement): void {
    this.#syncingPopover = true;
    this.#floating.stop();
    if (typeof listbox.hidePopover === 'function') {
      try {
        listbox.hidePopover();
      } catch {
        listbox.removeAttribute('data-open');
      }
    } else {
      listbox.removeAttribute('data-open');
      listbox.style.display = '';
    }
    listbox.style.width = '';
    listbox.style.minWidth = '';
    this.#syncingPopover = false;
  }

  /** @internal */
  #position(listbox: HTMLElement, trigger: HTMLElement): void {
    const width = trigger.getBoundingClientRect().width;
    listbox.style.minWidth = `${width}px`;
    listbox.style.width = `${width}px`;
    this.#floating.start(trigger, listbox, 'bottom');
  }

  /** @internal */
  #focusActiveOption(): void {
    const option = this.#options[this.#activeIndex];
    option?.focus();
  }

  /** @internal */
  #moveActive(direction: 1 | -1): void {
    this.#syncOptions();
    const items = this.#options.map((option) => ({
      disabled: this.#optionDisabled(option),
    }));
    const nextIndex = getNextEnabledIndex(items, this.#activeIndex, direction);
    if (nextIndex < 0) {
      return;
    }
    this.#activeIndex = nextIndex;
    this.#syncOptions();
    this.#focusActiveOption();
  }

  /** @internal */
  #moveActiveTo(target: 'first' | 'last'): void {
    this.#syncOptions();
    const items = this.#options.map((option) => ({
      disabled: this.#optionDisabled(option),
    }));
    if (target === 'first') {
      this.#activeIndex = items.findIndex((item) => !item.disabled);
    } else {
      this.#activeIndex = items.length - 1;
      while (this.#activeIndex >= 0 && items[this.#activeIndex]?.disabled) {
        this.#activeIndex -= 1;
      }
    }
    this.#syncOptions();
    this.#focusActiveOption();
  }

  /** @internal */
  #commitOption(option: DsOption, originalEvent: Event, close: boolean): void {
    this.#selectionLocked = true;
    this.#userValidated = true;
    let changed: boolean;
    if (this.multiple) {
      const selected = this.values.includes(option.value);
      this.values = selected
        ? this.values.filter((value) => value !== option.value)
        : [...this.values, option.value];
      this.value = this.values[0] ?? '';
      changed = true;
    } else {
      changed = this.value !== option.value;
      this.value = option.value;
      this.values = option.value ? [option.value] : [];
    }
    this.#syncOptions();
    this.#syncFormState();
    if (changed && !this.#isDisabled && !this.readonly) {
      this.dispatchEvent(
        new CustomEvent<DsSelectChangeEventDetail>('ds-change', {
          bubbles: true,
          composed: true,
          detail: {
            value: this.value,
            values: [...this.values],
            originalEvent,
          },
        }),
      );
    }
    if (close) {
      this.#closeList(true);
    }
  }

  /** @internal */
  #commitActive(originalEvent: Event): void {
    const option = this.#options[this.#activeIndex];
    if (!option || this.#optionDisabled(option)) {
      if (!this.multiple) {
        this.#closeList(true);
      }
      return;
    }
    this.#commitOption(option, originalEvent, !this.multiple);
  }

  /** @internal */
  #onTypeahead(key: string, originalEvent: KeyboardEvent): void {
    this.#typeahead += key.toLowerCase();
    this.#clearTypeaheadTimer();
    this.#typeaheadTimer = setTimeout(() => {
      this.#typeahead = '';
      this.#typeaheadTimer = undefined;
    }, 500);

    this.#syncOptions();
    const match = this.#findTypeaheadMatch();
    if (!match) {
      return;
    }

    if (this.open) {
      this.#activeIndex = this.#options.indexOf(match);
      this.#syncOptions();
      this.#focusActiveOption();
      return;
    }

    if (this.multiple) {
      this.#openList('selected');
      this.#activeIndex = this.#options.indexOf(match);
      this.#syncOptions();
      void this.updateComplete.then(() => {
        this.#focusActiveOption();
      });
      return;
    }

    this.#commitOption(match, originalEvent, false);
  }

  /** @internal */
  #findTypeaheadMatch(): DsOption | undefined {
    const query = this.#typeahead;
    if (!query) {
      return undefined;
    }
    const cycling = query.length > 1 && [...query].every((char) => char === query[0]);
    const needle = cycling ? (query[0] ?? query) : query;
    const selectedIndex = this.#selectedIndex();
    const currentIndex = this.open
      ? this.#activeIndex
      : selectedIndex;
    const start = cycling ? currentIndex : -1;
    const count = this.#options.length;
    for (let step = 1; step <= count; step += 1) {
      const index = (start + step + count) % count;
      const option = this.#options[index];
      if (!option || this.#optionDisabled(option)) {
        continue;
      }
      if (option.labelText.toLowerCase().startsWith(needle)) {
        return option;
      }
    }
    return undefined;
  }

  /** @internal */
  #clearTypeaheadTimer(): void {
    if (this.#typeaheadTimer !== undefined) {
      clearTimeout(this.#typeaheadTimer);
      this.#typeaheadTimer = undefined;
    }
  }

  /** @internal */
  #clearTypeahead(): void {
    this.#clearTypeaheadTimer();
    this.#typeahead = '';
  }

  /** @internal */
  #isPrintableKey(event: KeyboardEvent): boolean {
    return (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key !== ' '
    );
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
  #onOptionSlotChange(): void {
    this.#syncOptions();
    this.requestUpdate();
  }

  /** @internal */
  #pointerDownWhileOpen = false;

  /** @internal */
  #onTriggerPointerDown = (): void => {
    this.#pointerDownWhileOpen = this.open;
  };

  /** @internal */
  #onTriggerPointerCancel = (): void => {
    this.#pointerDownWhileOpen = false;
  };

  /** @internal */
  #onTriggerClick = (event: MouseEvent): void => {
    const wasOpenOnPointerDown = this.#pointerDownWhileOpen;
    this.#pointerDownWhileOpen = false;
    if (this.#isDisabled || this.readonly) {
      event.preventDefault();
      return;
    }
    if (this.open) {
      this.#closeList(true);
      return;
    }
    if (wasOpenOnPointerDown) {
      this.#trigger()?.focus();
      return;
    }
    this.#openList('selected');
  };

  /** @internal */
  #onToggle = (event: Event): void => {
    if (this.#syncingPopover) {
      return;
    }
    const state = (event as ToggleLikeEvent).newState;
    if (state === 'closed' && this.open) {
      // Native light-dismiss (outside click) must not yank focus back to the
      // trigger. Escape, Enter, Space, option click, and hide() restore focus
      // through their own #closeList(true) calls.
      this.#closeList(false);
    }
  };

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    this.#pointerDownWhileOpen = false;
    if (this.#isDisabled) {
      return;
    }
    if (this.readonly) {
      return;
    }

    const key = event.key;
    if (this.open) {
      if (key === 'ArrowDown') {
        event.preventDefault();
        this.#moveActive(1);
        return;
      }
      if (key === 'ArrowUp') {
        event.preventDefault();
        this.#moveActive(-1);
        return;
      }
      if (key === 'Home') {
        event.preventDefault();
        this.#moveActiveTo('first');
        return;
      }
      if (key === 'End') {
        event.preventDefault();
        this.#moveActiveTo('last');
        return;
      }
      if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
        event.preventDefault();
        this.#commitActive(event);
        return;
      }
      if (key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.#closeList(true);
        return;
      }
      if (key === 'Tab') {
        this.#closeList(false);
        return;
      }
      if (this.#isPrintableKey(event)) {
        event.preventDefault();
        this.#onTypeahead(key, event);
      }
      return;
    }

    if (key === 'Enter' || key === ' ' || key === 'Spacebar' || key === 'ArrowDown') {
      event.preventDefault();
      this.#openList('selected');
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      this.#openList('selected');
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      this.#openList('first');
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      this.#openList('last');
      return;
    }
    if (this.#isPrintableKey(event)) {
      event.preventDefault();
      this.#onTypeahead(key, event);
    }
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-select': DsSelect;
  }
}
