import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

type SelectController = HTMLElement & {
  selectOption(option: DsOption, originalEvent: Event): void;
  activateOption(option: DsOption): void;
};

/**
 * A single option inside `<ds-select>` or `<ds-option-group>`. The host is
 * the `role="option"` control so slotted labels participate in the listbox
 * accessibility tree.
 *
 * Import `@acme-ds/ui/select` for the class, then `@acme-ds/ui/select/define`
 * to register `<ds-option>`, `<ds-option-group>`, and `<ds-select>`. There is
 * no separate `./option` subpath.
 *
 * @tagname ds-option
 *
 * @slot - Option label.
 * @slot icon-start - Optional leading icon.
 *
 * @csspart base - Row surface wrapping the icon and label.
 *
 * @cssprop --ds-color-bg - Option surface.
 * @cssprop --ds-color-bg-subtle - Hover surface.
 * @cssprop --ds-color-fg - Label text color.
 * @cssprop --ds-color-muted - Disabled text color.
 * @cssprop --ds-color-accent-subtle - Selected and active surface.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-2 - Compact padding and gap.
 * @cssprop --ds-space-3 - Default padding.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-md - Label size.
 * @cssprop --ds-line-height - Label line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 */
export class DsOption extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
      outline: none;
      cursor: pointer;
    }

    :host([hidden]) {
      display: none;
    }

    :host([disabled]),
    :host([data-unavailable]) {
      cursor: not-allowed;
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    .base {
      display: flex;
      align-items: center;
      gap: var(--ds-space-2, 0.5rem);
      box-sizing: border-box;
      min-height: 2.25rem;
      padding: var(--ds-space-2, 0.5rem) var(--ds-space-3, 0.75rem);
      background: var(--ds-color-bg, #ffffff);
      font-size: var(--ds-font-size-md, 1rem);
    }

    :host(:hover:not([disabled]):not([data-unavailable])) .base,
    :host([data-active]) .base {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    :host([selected]) .base {
      background: var(--ds-color-accent-subtle, #dbeafe);
    }

    :host(:focus-visible) .base {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: -2px;
    }

    .icon {
      display: inline-flex;
      align-items: center;
    }

    .icon[hidden] {
      display: none;
    }

    @media (forced-colors: active) {
      :host([selected]) .base,
      :host([data-active]) .base {
        background: Highlight;
        color: HighlightText;
      }

      :host(:focus-visible) .base {
        outline-color: Highlight;
      }
    }
  `;

  /** Value submitted by the parent select when this option is chosen. */
  @property({ reflect: true })
  value = '';

  /** Prevents selection and skips the option in keyboard navigation. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Selected state. Managed by the parent `ds-select`. */
  @property({ type: Boolean, reflect: true })
  selected = false;

  /** @internal */
  #hasIcon = false;

  /** @internal */
  #groupDisabled = false;

  constructor() {
    super();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('pointerenter', this.#onPointerEnter);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#ensureIdentity();
    this.#readGroupDisabled();
    this.#syncHostAria();
  }

  override updated(): void {
    this.#ensureIdentity();
    this.#readGroupDisabled();
    this.#syncHostAria();
  }

  override render() {
    return html`
      <div class="base" part="base">
        <span class="icon" ?hidden=${!this.#hasIcon}>
          <slot name="icon-start" @slotchange=${this.#onIconSlotChange}></slot>
        </span>
        <span class="label"><slot></slot></span>
      </div>
    `;
  }

  /**
   * Applies parent-owned selection, active, and tab-stop state.
   *
   * @internal
   */
  setOptionState(state: { selected: boolean; active: boolean; tabIndex: 0 | -1 }): void {
    if (this.selected !== state.selected) {
      this.selected = state.selected;
    }
    if (this.tabIndex !== state.tabIndex) {
      this.tabIndex = state.tabIndex;
    }
    this.toggleAttribute('data-active', state.active);
    this.#syncHostAria();
  }

  /**
   * Visible label used for typeahead matching and the closed trigger value.
   *
   * @internal
   */
  get labelText(): string {
    return (this.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  /**
   * Whether this option cannot be chosen because it or its group is disabled.
   *
   * @internal
   */
  get unavailable(): boolean {
    return this.disabled || this.#groupDisabled;
  }

  /**
   * Applies parent-group disabled state without rewriting this option's own
   * `disabled` attribute.
   *
   * @internal
   */
  syncGroupDisabled(disabled: boolean): void {
    if (this.#groupDisabled === disabled) {
      this.#syncHostAria();
      return;
    }
    this.#groupDisabled = disabled;
    this.#syncHostAria();
  }

  /** @internal */
  #ensureIdentity(): void {
    if (!this.id) {
      this.id = createId('ds-option');
    }
    if (this.getAttribute('role') !== 'option') {
      this.setAttribute('role', 'option');
    }
  }

  /** @internal */
  #readGroupDisabled(): void {
    const group = this.closest('ds-option-group');
    this.#groupDisabled = Boolean(
      group && (group as HTMLElement & { disabled?: boolean }).disabled,
    );
  }

  /** @internal */
  #syncHostAria(): void {
    this.setAttribute('aria-selected', this.selected ? 'true' : 'false');
    this.setAttribute('aria-disabled', this.unavailable ? 'true' : 'false');
    this.toggleAttribute('data-unavailable', this.unavailable);
    if (!this.hasAttribute('tabindex')) {
      this.tabIndex = -1;
    }
  }

  /** @internal */
  #findSelect(): SelectController | null {
    const parent = this.closest('ds-select');
    if (
      parent instanceof HTMLElement &&
      'selectOption' in parent &&
      typeof (parent as SelectController).selectOption === 'function'
    ) {
      return parent as SelectController;
    }
    return null;
  }

  /** @internal */
  #onClick = (event: MouseEvent): void => {
    if (this.unavailable) {
      event.preventDefault();
      return;
    }
    this.#findSelect()?.selectOption(this, event);
  };

  /** @internal */
  #onPointerEnter = (): void => {
    if (this.unavailable) {
      return;
    }
    this.#findSelect()?.activateOption(this);
  };

  /** @internal */
  #onIconSlotChange(event: Event): void {
    this.#hasIcon = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-option': DsOption;
  }
}
