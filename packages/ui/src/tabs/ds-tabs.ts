import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  getNextEnabledIndex,
  getTabStopIndex,
  tabindexFor,
} from '../internal/roving-tabindex.js';
import { DsTab } from './ds-tab.js';
import { DsTabPanel } from './ds-tab-panel.js';

export type DsTabsOrientation = 'horizontal' | 'vertical';
export type DsTabsActivation = 'automatic' | 'manual';

export interface DsTabChangeEventDetail {
  name: string;
  previousName: string;
  originalEvent: Event;
}

/**
 * A WAI-ARIA tabs composite that owns slotted `<ds-tab>` and
 * `<ds-tab-panel>` elements paired by `name`.
 *
 * Import `@acme-ds/ui/tabs` for the classes, then `@acme-ds/ui/tabs/define`
 * to register `<ds-tabs>`, `<ds-tab>`, and `<ds-tab-panel>`. There is no
 * separate `./tab` or `./tab-panel` subpath.
 *
 * @tagname ds-tabs
 *
 * @slot tab - Slotted `<ds-tab>` elements.
 * @slot - Slotted `<ds-tab-panel>` elements.
 *
 * @csspart base - Outer tabs wrapper.
 * @csspart tablist - Tab list wrapping the `tab` slot.
 * @csspart panels - Panel region wrapping the default slot.
 *
 * @cssprop --ds-color-bg - Tabs surface.
 * @cssprop --ds-color-fg - Tabs text color.
 * @cssprop --ds-color-border - Tab list divider.
 * @cssprop --ds-space-2 - Compact gap.
 * @cssprop --ds-space-3 - Vertical tab list gap.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-line-height - Text line height.
 *
 * @fires {CustomEvent<DsTabChangeEventDetail>} ds-tab-change - Fired when the active tab changes. Not fired for a disabled tab or when re-selecting the current tab.
 */
export class DsTabs extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    .base {
      display: grid;
      gap: var(--ds-space-2, 0.5rem);
    }

    :host([orientation='vertical']) .base {
      grid-template-columns: auto 1fr;
      align-items: start;
      gap: var(--ds-space-3, 0.75rem);
    }

    .tablist {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ds-space-2, 0.5rem);
      border-bottom: 1px solid var(--ds-color-border, #d1d5db);
    }

    :host([orientation='vertical']) .tablist {
      flex-direction: column;
      flex-wrap: nowrap;
      border-bottom: 0;
      border-inline-end: 1px solid var(--ds-color-border, #d1d5db);
    }
  `;

  /** Name of the active tab. Defaults to the first enabled tab. */
  @property({ reflect: true, attribute: 'active-tab' })
  activeTab = '';

  /** Layout axis for the tab list and arrow-key navigation. */
  @property({ reflect: true })
  orientation: DsTabsOrientation = 'horizontal';

  /** Whether arrow keys activate immediately or only move focus. */
  @property({ reflect: true })
  activation: DsTabsActivation = 'automatic';

  /** Accessible name for the tab list. */
  @property()
  label = '';

  /**
   * Cascades `hidden="until-found"` to inactive child panels so Find-in-Page
   * can reveal matching tabs.
   */
  @property({ type: Boolean, reflect: true, attribute: 'hidden-until-found' })
  hiddenUntilFound = false;

  /** @internal */
  #tabs: DsTab[] = [];

  /** @internal */
  #panels: DsTabPanel[] = [];

  /** @internal */
  #focusedName = '';

  /** @internal */
  #syncing = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('focusin', this.#onFocusIn);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#onKeyDown);
    this.removeEventListener('focusin', this.#onFocusIn);
    super.disconnectedCallback();
  }

  override willUpdate(): void {
    const resolved = this.#resolvedActiveName();
    if (this.activeTab !== resolved) {
      this.activeTab = resolved;
    }
  }

  override firstUpdated(): void {
    this.#sync();
  }

  override updated(): void {
    this.#sync();
  }

  override render() {
    return html`
      <div class="base" part="base">
        <div
          class="tablist"
          part="tablist"
          role="tablist"
          aria-orientation=${this.orientation}
          aria-label=${ifDefined(this.label || undefined)}
        >
          <slot name="tab" @slotchange=${this.#onSlotChange}></slot>
        </div>
        <div class="panels" part="panels">
          <slot @slotchange=${this.#onSlotChange}></slot>
        </div>
      </div>
    `;
  }

  /** Selects the tab with the given `name` when it exists and is enabled. */
  selectTab(name: string): void {
    this.activateTab(
      this.#queryTabs().find((tab) => tab.name === name),
      new Event('select'),
    );
  }

  /**
   * Activates a child tab from pointer, keyboard, or `selectTab()`.
   *
   * @internal
   */
  activateTab(tab: DsTab | undefined, originalEvent: Event): void {
    if (!tab || tab.disabled) {
      return;
    }
    const previousName = this.#resolvedActiveName();
    if (previousName === tab.name && tab.selected) {
      tab.focus();
      return;
    }

    this.activeTab = tab.name;
    this.#focusedName = tab.name;
    this.#sync();
    tab.focus();
    this.dispatchEvent(
      new CustomEvent<DsTabChangeEventDetail>('ds-tab-change', {
        bubbles: true,
        composed: true,
        detail: {
          name: tab.name,
          previousName,
          originalEvent,
        },
      }),
    );
  }

  /**
   * Reconciles tabs and panels after a child attribute change.
   *
   * @internal
   */
  syncFromChild(): void {
    if (this.#syncing) {
      return;
    }
    this.#sync();
  }

  /** @internal */
  #queryTabs(): DsTab[] {
    const slot = this.shadowRoot?.querySelector('slot[name="tab"]');
    if (slot instanceof HTMLSlotElement) {
      return slot
        .assignedElements({ flatten: true })
        .filter((node): node is DsTab => node instanceof DsTab);
    }
    return Array.from(this.querySelectorAll(':scope > ds-tab')).filter(
      (node): node is DsTab => node instanceof DsTab,
    );
  }

  /** @internal */
  #queryPanels(): DsTabPanel[] {
    const slot = this.shadowRoot?.querySelector('slot:not([name])');
    if (slot instanceof HTMLSlotElement) {
      return slot
        .assignedElements({ flatten: true })
        .filter((node): node is DsTabPanel => node instanceof DsTabPanel);
    }
    return Array.from(this.querySelectorAll(':scope > ds-tab-panel')).filter(
      (node): node is DsTabPanel => node instanceof DsTabPanel,
    );
  }

  /** @internal */
  #resolvedActiveName(): string {
    const tabs = this.#tabs.length > 0 ? this.#tabs : this.#queryTabs();
    const requested = tabs.find((tab) => tab.name === this.activeTab && !tab.disabled);
    if (requested) {
      return requested.name;
    }
    return tabs.find((tab) => !tab.disabled)?.name ?? '';
  }

  /** @internal */
  #sync(): void {
    this.#syncing = true;
    this.#tabs = this.#queryTabs();
    this.#panels = this.#queryPanels();

    const resolved = this.#resolvedActiveName();

    if (!this.#focusedName || !this.#tabs.some((tab) => tab.name === this.#focusedName)) {
      this.#focusedName = resolved;
    }

    const items = this.#tabs.map((tab) => ({ disabled: tab.disabled }));
    const focusedIndex = this.#tabs.findIndex((tab) => tab.name === this.#focusedName);
    const selectedIndex = this.#tabs.findIndex((tab) => tab.name === resolved);
    const tabStopIndex =
      this.activation === 'manual'
        ? getTabStopIndex(items, focusedIndex >= 0 ? focusedIndex : selectedIndex)
        : getTabStopIndex(items, selectedIndex);

    this.#tabs.forEach((tab, index) => {
      const panel = this.#panels.find((item) => item.name === tab.name);
      tab.setTabState({
        selected: tab.name === resolved,
        tabIndex: tabindexFor(index, tabStopIndex),
        panelId: panel?.id ?? '',
      });
    });

    this.#panels.forEach((panel) => {
      const tab = this.#tabs.find((item) => item.name === panel.name);
      panel.setPanelState({
        active: panel.name === resolved && resolved !== '',
        labelledBy: tab?.id ?? '',
      });
    });
    this.#syncing = false;
  }

  /** @internal */
  #onSlotChange(): void {
    this.#sync();
  }

  /** @internal */
  #onFocusIn = (event: FocusEvent): void => {
    const tab = event
      .composedPath()
      .find((node): node is DsTab => node instanceof DsTab);
    if (tab) {
      this.#focusedName = tab.name;
    }
  };

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    const tab = event
      .composedPath()
      .find((node): node is DsTab => node instanceof DsTab);
    if (!tab) {
      return;
    }

    const key = event.key;
    const horizontal = this.orientation !== 'vertical';
    const nextKeys = horizontal ? key === 'ArrowRight' : key === 'ArrowDown';
    const prevKeys = horizontal ? key === 'ArrowLeft' : key === 'ArrowUp';
    const home = key === 'Home';
    const end = key === 'End';
    if (!nextKeys && !prevKeys && !home && !end) {
      return;
    }

    event.preventDefault();
    this.#tabs = this.#queryTabs();
    const items = this.#tabs.map((item) => ({ disabled: item.disabled }));
    const currentIndex = this.#tabs.indexOf(tab);
    let nextIndex: number;
    if (home) {
      nextIndex = items.findIndex((item) => !item.disabled);
    } else if (end) {
      nextIndex = items.length - 1;
      while (nextIndex >= 0 && items[nextIndex]?.disabled) {
        nextIndex -= 1;
      }
    } else {
      nextIndex = getNextEnabledIndex(items, currentIndex, nextKeys ? 1 : -1);
    }

    const nextTab = nextIndex >= 0 ? this.#tabs[nextIndex] : undefined;
    if (!nextTab) {
      return;
    }

    this.#focusedName = nextTab.name;
    if (this.activation === 'automatic') {
      this.activateTab(nextTab, event);
      return;
    }

    this.#sync();
    nextTab.focus();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-tabs': DsTabs;
  }

  interface HTMLElementEventMap {
    'ds-tab-change': CustomEvent<DsTabChangeEventDetail>;
  }
}
