import { LitElement, css, html, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { createId } from '../internal/id.js';

type TabsController = HTMLElement & {
  activateTab(tab: DsTab, originalEvent: Event): void;
  syncFromChild(): void;
};

/**
 * A single tab used inside `<ds-tabs>`. The host is the `role="tab"` control
 * so `aria-controls` can reference the matching light-DOM panel.
 *
 * Import `@acme-ds/ui/tabs` for the class, then `@acme-ds/ui/tabs/define`
 * to register `<ds-tab>`, `<ds-tab-panel>`, and `<ds-tabs>`. There is no
 * separate `./tab` subpath.
 *
 * @tagname ds-tab
 *
 * @slot - Tab label.
 *
 * @csspart base - Wrapper around the tab label.
 *
 * @cssprop --ds-color-fg - Tab label color.
 * @cssprop --ds-color-muted - Inactive and disabled label color.
 * @cssprop --ds-color-accent - Selected tab indicator color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-2 - Compact padding.
 * @cssprop --ds-space-3 - Default padding.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-md - Label size.
 * @cssprop --ds-font-weight-medium - Inactive label weight.
 * @cssprop --ds-font-weight-semibold - Selected label weight.
 * @cssprop --ds-line-height - Label line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 * @cssprop --ds-motion-duration-fast - Indicator transition duration.
 * @cssprop --ds-motion-easing - Indicator transition easing.
 */
export class DsTab extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      color: var(--ds-color-muted, #4b5563);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
      outline: none;
      cursor: pointer;
    }

    :host([hidden]) {
      display: none;
    }

    :host([disabled]) {
      cursor: not-allowed;
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    :host([selected]) {
      color: var(--ds-color-fg, #111827);
    }

    .base {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      min-height: 2.5rem;
      padding: var(--ds-space-2, 0.5rem) var(--ds-space-3, 0.75rem);
      border-bottom: 2px solid transparent;
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-md, 1rem);
      font-weight: var(--ds-font-weight-medium, 500);
      transition:
        color var(--ds-motion-duration-fast, 150ms) var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1)),
        border-color var(--ds-motion-duration-fast, 150ms)
          var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    :host([selected]) .base {
      border-bottom-color: var(--ds-color-accent, #1d4ed8);
      color: var(--ds-color-fg, #111827);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    :host-context(ds-tabs[orientation='vertical']) .base {
      border-bottom: 0;
      border-inline-end: 2px solid transparent;
    }

    :host-context(ds-tabs[orientation='vertical'])[selected] .base {
      border-inline-end-color: var(--ds-color-accent, #1d4ed8);
    }

    :host(:focus-visible) .base {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
      .base {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      :host([selected]) .base {
        border-bottom-color: Highlight;
      }

      :host(:focus-visible) .base {
        outline-color: Highlight;
      }
    }
  `;

  /** Pairing key shared with the matching `<ds-tab-panel>`. */
  @property({ reflect: true })
  name = '';

  /** Selected state. Managed by the parent `ds-tabs`. */
  @property({ type: Boolean, reflect: true })
  selected = false;

  /** Prevents activation and skips the tab in keyboard navigation. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  constructor() {
    super();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#ensureIdentity();
    this.#syncHostAria();
  }

  override updated(changed: PropertyValues<this>): void {
    this.#ensureIdentity();
    this.#syncHostAria();
    if (changed.has('name') || changed.has('disabled')) {
      this.#findTabs()?.syncFromChild();
    }
  }

  override render() {
    return html`
      <span class="base" part="base">
        <slot></slot>
      </span>
    `;
  }

  /**
   * Applies parent-owned selection, tab-stop, and panel association state.
   *
   * @internal
   */
  setTabState(state: { selected: boolean; tabIndex: 0 | -1; panelId: string }): void {
    if (this.selected !== state.selected) {
      this.selected = state.selected;
    }
    if (this.tabIndex !== state.tabIndex) {
      this.tabIndex = state.tabIndex;
    }
    this.#ensureIdentity();
    if (state.panelId) {
      this.setAttribute('aria-controls', state.panelId);
    } else {
      this.removeAttribute('aria-controls');
    }
    this.#syncHostAria();
  }

  /** @internal */
  #ensureIdentity(): void {
    if (!this.id) {
      this.id = createId('ds-tab');
    }
    if (this.getAttribute('role') !== 'tab') {
      this.setAttribute('role', 'tab');
    }
  }

  /** @internal */
  #syncHostAria(): void {
    this.setAttribute('aria-selected', this.selected ? 'true' : 'false');
    this.setAttribute('aria-disabled', this.disabled ? 'true' : 'false');
    if (!this.hasAttribute('tabindex')) {
      this.tabIndex = this.selected && !this.disabled ? 0 : -1;
    }
  }

  /** @internal */
  #findTabs(): TabsController | null {
    const parent = this.closest('ds-tabs');
    if (
      parent instanceof HTMLElement &&
      'activateTab' in parent &&
      typeof (parent as TabsController).activateTab === 'function'
    ) {
      return parent as TabsController;
    }
    return null;
  }

  /** @internal */
  #onClick = (event: MouseEvent): void => {
    if (this.disabled) {
      event.preventDefault();
      return;
    }
    this.#findTabs()?.activateTab(this, event);
  };

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') {
      return;
    }
    event.preventDefault();
    if (this.disabled) {
      return;
    }
    this.#findTabs()?.activateTab(this, event);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-tab': DsTab;
  }
}
