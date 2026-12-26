import { LitElement, css, html, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { createId } from '../internal/id.js';
import { DsTab } from './ds-tab.js';

type TabsController = HTMLElement & {
  activateTab?(tab: DsTab, originalEvent: Event): void;
  syncFromChild(): void;
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  'ds-button:not([disabled])',
  'ds-link:not([disabled])',
  'ds-checkbox:not([disabled])',
  'ds-switch:not([disabled])',
  'ds-text-input:not([disabled])',
  'ds-radio:not([disabled])',
  'ds-counter:not([disabled])',
].join(',');

/**
 * A tab panel paired with a `<ds-tab>` by `name`. Inactive panels use
 * `hidden` so their contents are not tab-reachable. Set `hidden-until-found`
 * on the panel or parent tabs to use `hidden="until-found"` instead, so
 * Find-in-Page can activate the matching tab.
 *
 * Import `@acme-ds/ui/tabs` for the class, then `@acme-ds/ui/tabs/define`
 * to register `<ds-tab-panel>`, `<ds-tab>`, and `<ds-tabs>`. There is no
 * separate `./tab-panel` subpath.
 *
 * @tagname ds-tab-panel
 *
 * @slot - Panel content.
 *
 * @csspart base - Wrapper around the panel content.
 *
 * @cssprop --ds-color-fg - Panel text color.
 * @cssprop --ds-space-4 - Panel padding.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-md - Panel text size.
 * @cssprop --ds-line-height - Panel line height.
 */
export class DsTabPanel extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      font-size: var(--ds-font-size-md, 1rem);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]:not([hidden='until-found'])),
    :host(:not([active]):not([hidden='until-found'])) {
      display: none;
    }

    .base {
      padding: var(--ds-space-4, 1rem) 0 0;
    }
  `;

  /** Pairing key shared with the matching `<ds-tab>`. */
  @property({ reflect: true })
  name = '';

  /** Active state. Managed by the parent `ds-tabs`. */
  @property({ type: Boolean, reflect: true })
  active = false;

  /**
   * When inactive, hide with `hidden="until-found"` so Find-in-Page can
   * match panel text and activate the paired tab.
   */
  @property({ type: Boolean, reflect: true, attribute: 'hidden-until-found' })
  hiddenUntilFound = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.#ensureIdentity();
    this.#syncHostState();
    this.addEventListener('beforematch', this.#onBeforeMatch);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('beforematch', this.#onBeforeMatch);
    super.disconnectedCallback();
  }

  override updated(changed: PropertyValues<this>): void {
    this.#ensureIdentity();
    this.#syncHostState();
    if (changed.has('name') || changed.has('hiddenUntilFound')) {
      this.#findTabs()?.syncFromChild();
    }
  }

  override render() {
    return html`
      <div class="base" part="base">
        <slot></slot>
      </div>
    `;
  }

  /**
   * Applies parent-owned active, hidden, and labelling state.
   *
   * @internal
   */
  setPanelState(state: { active: boolean; labelledBy: string }): void {
    if (this.active !== state.active) {
      this.active = state.active;
    }
    this.#ensureIdentity();
    if (state.labelledBy) {
      this.setAttribute('aria-labelledby', state.labelledBy);
    } else {
      this.removeAttribute('aria-labelledby');
    }
    this.#syncHostState();
  }

  /** @internal */
  #ensureIdentity(): void {
    if (!this.id) {
      this.id = createId('ds-tab-panel');
    }
    if (this.getAttribute('role') !== 'tabpanel') {
      this.setAttribute('role', 'tabpanel');
    }
  }

  /** @internal */
  #hiddenUntilFoundActive(): boolean {
    if (this.hiddenUntilFound) {
      return true;
    }
    const parent = this.closest('ds-tabs');
    return parent instanceof HTMLElement && parent.hasAttribute('hidden-until-found');
  }

  /** @internal */
  #syncHostState(): void {
    if (!this.active) {
      if (this.#hiddenUntilFoundActive()) {
        this.setAttribute('hidden', 'until-found');
      } else {
        this.setAttribute('hidden', '');
      }
      this.removeAttribute('tabindex');
      return;
    }
    this.removeAttribute('hidden');
    if (this.#hasFocusableContent()) {
      this.removeAttribute('tabindex');
      return;
    }
    this.tabIndex = 0;
  }

  /** @internal */
  #onBeforeMatch = (event: Event): void => {
    const tabs = this.#findTabs();
    const parent = this.closest('ds-tabs');
    const tab =
      parent instanceof HTMLElement
        ? Array.from(parent.querySelectorAll('ds-tab')).find(
            (node): node is DsTab =>
              node instanceof DsTab &&
              node.closest('ds-tabs') === parent &&
              node.name === this.name,
          )
        : undefined;
    if (!tab || tab.disabled) {
      event.preventDefault();
      this.#syncHostState();
      return;
    }
    if (typeof tabs?.activateTab === 'function') {
      tabs.activateTab(tab, event);
      return;
    }
    this.#syncHostState();
  };

  /** @internal */
  #hasFocusableContent(): boolean {
    return Boolean(this.querySelector(FOCUSABLE_SELECTOR));
  }

  /** @internal */
  #findTabs(): TabsController | null {
    const parent = this.closest('ds-tabs');
    if (
      parent instanceof HTMLElement &&
      'syncFromChild' in parent &&
      typeof (parent as TabsController).syncFromChild === 'function'
    ) {
      return parent as TabsController;
    }
    return null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-tab-panel': DsTabPanel;
  }
}
