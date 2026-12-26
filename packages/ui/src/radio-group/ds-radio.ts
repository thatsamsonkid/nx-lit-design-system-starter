import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { FormAssociatedController } from '../internal/form-associated.js';

type RadioGroupController = HTMLElement & {
  selectRadio(radio: DsRadio, originalEvent: Event): void;
};

/**
 * A single option inside `<ds-radio-group>`. The host is the `role="radio"`
 * control so slotted children participate in the group's accessibility tree.
 *
 * Import `@acme-ds/ui/radio-group` for the class, then
 * `@acme-ds/ui/radio-group/define` to register `<ds-radio>` and
 * `<ds-radio-group>`. Individual radios do not submit form values.
 *
 * @tagname ds-radio
 *
 * @slot - Option label.
 *
 * @csspart base - Wrapper around the control and label.
 * @csspart control - The circular radio indicator.
 * @csspart label - The default-slot label text.
 *
 * @cssprop --ds-color-bg - Unchecked control fill.
 * @cssprop --ds-color-bg-subtle - Readonly unchecked control fill.
 * @cssprop --ds-color-fg - Label text color.
 * @cssprop --ds-color-muted - Disabled text color.
 * @cssprop --ds-color-border - Unchecked control border.
 * @cssprop --ds-color-border-strong - Hover control border.
 * @cssprop --ds-color-accent - Checked control fill and border.
 * @cssprop --ds-color-accent-hover - Checked hover fill.
 * @cssprop --ds-color-on-accent - Checked indicator mark color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-2 - Gap between the control and label.
 * @cssprop --ds-radius-full - Control corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-md - Label size.
 * @cssprop --ds-line-height - Label line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 */
export class DsRadio extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      vertical-align: middle;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
      outline: none;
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

    .control {
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: 1.125rem;
      height: 1.125rem;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-full, 9999px);
      background: var(--ds-color-bg, #ffffff);
    }

    :host(:not([data-readonly])) .base:hover .control {
      border-color: var(--ds-color-border-strong, #6b7280);
    }

    .control.is-checked {
      border-color: var(--ds-color-accent, #1d4ed8);
      background: var(--ds-color-accent, #1d4ed8);
    }

    :host(:not([data-readonly])) .base:hover .control.is-checked {
      border-color: var(--ds-color-accent-hover, #1e40af);
      background: var(--ds-color-accent-hover, #1e40af);
    }

    :host([data-readonly]) .base {
      cursor: default;
    }

    :host([data-readonly]) .control:not(.is-checked) {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    :host(:focus-visible) .control {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .mark {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: var(--ds-radius-full, 9999px);
      background: var(--ds-color-on-accent, #ffffff);
    }

    .label {
      font-size: var(--ds-font-size-md, 1rem);
    }

    @media (forced-colors: active) {
      .control {
        border-color: CanvasText;
        background: Canvas;
      }

      .control.is-checked {
        border-color: Highlight;
        background: Highlight;
      }

      .mark {
        background: HighlightText;
      }

      :host(:focus-visible) .control {
        outline-color: Highlight;
      }
    }
  `;

  /** Option value submitted by the parent group when this radio is selected. */
  @property({ reflect: true })
  value = '';

  /** Selected state. Managed by the parent `ds-radio-group`. */
  @property({ type: Boolean, reflect: true })
  checked = false;

  /** Disables this option without affecting sibling radios. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** @internal */
  readonly #internals = new FormAssociatedController(this);

  /** @internal */
  #groupDisabled = false;

  /** @internal */
  #groupReadonly = false;

  constructor() {
    super();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'radio');
    }
    this.#syncHostAria();
  }

  override updated(): void {
    this.#syncHostAria();
  }

  override render() {
    return html`
      <span class="base ${this.#isDisabled ? 'is-disabled' : ''}" part="base">
        <span
          class="control ${this.checked ? 'is-checked' : ''}"
          part="control"
          aria-hidden="true"
        >
          ${this.checked ? html`<span class="mark"></span>` : null}
        </span>
        <span class="label" part="label"><slot></slot></span>
      </span>
    `;
  }

  /**
   * Applies group-owned selection, disabled, and tab-stop state without
   * rewriting the author-owned `disabled` attribute.
   *
   * @internal
   */
  setGroupState(state: {
    checked: boolean;
    groupDisabled: boolean;
    groupReadonly: boolean;
    tabIndex: 0 | -1;
  }): void {
    this.#groupDisabled = state.groupDisabled;
    this.#groupReadonly = state.groupReadonly;
    this.toggleAttribute('data-readonly', state.groupReadonly);
    if (this.checked !== state.checked) {
      this.checked = state.checked;
    }
    if (this.tabIndex !== state.tabIndex) {
      this.tabIndex = state.tabIndex;
    }
    this.#syncHostAria();
    this.requestUpdate();
  }

  /** Whether this radio currently ignores pointer and keyboard selection. */
  get effectivelyDisabled(): boolean {
    return this.#isDisabled;
  }

  /** @internal */
  get #isDisabled(): boolean {
    return this.disabled || this.#groupDisabled;
  }

  /** @internal */
  #syncHostAria(): void {
    this.setAttribute('aria-checked', this.checked ? 'true' : 'false');
    this.setAttribute('aria-disabled', this.#isDisabled ? 'true' : 'false');
    this.#internals.setCustomState('--disabled', this.#isDisabled);
    if (!this.hasAttribute('tabindex')) {
      this.tabIndex = this.checked && !this.#isDisabled ? 0 : -1;
    }
  }

  /** @internal */
  #findGroup(): RadioGroupController | null {
    const parent = this.closest('ds-radio-group');
    if (
      parent instanceof HTMLElement &&
      'selectRadio' in parent &&
      typeof (parent as RadioGroupController).selectRadio === 'function'
    ) {
      return parent as RadioGroupController;
    }
    return null;
  }

  /** @internal */
  #onClick = (event: MouseEvent): void => {
    if (this.#isDisabled || this.#groupReadonly) {
      event.preventDefault();
      return;
    }
    this.#findGroup()?.selectRadio(this, event);
  };

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== ' ' && event.key !== 'Spacebar') {
      return;
    }
    event.preventDefault();
    if (this.#isDisabled || this.#groupReadonly) {
      return;
    }
    this.#findGroup()?.selectRadio(this, event);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-radio': DsRadio;
  }
}
