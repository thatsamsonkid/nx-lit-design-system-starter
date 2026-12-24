import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { slotHasContent } from '../internal/slot.js';

export type DsSidebarMode = 'rail' | 'drawer';
export type DsSidebarSide = 'start' | 'end';
export type DsSidebarOpenChangeSource = 'api' | 'escape' | 'backdrop' | 'close-button';
export type DsSidebarCollapseChangeSource = 'api' | 'toggle';
export type DsSidebarCloseRequestSource = DsSidebarOpenChangeSource;

export interface DsSidebarOpenChangeEventDetail {
  open: boolean;
  source: DsSidebarOpenChangeSource;
}

export interface DsSidebarCollapseChangeEventDetail {
  collapsed: boolean;
  source: DsSidebarCollapseChangeSource;
}

export interface DsSidebarCloseRequestEventDetail {
  source: DsSidebarCloseRequestSource;
}

/**
 * Lit boolean attributes treat a missing attribute as `false`. `dismissible`
 * defaults to `true`, so absence must stay true and `dismissible="false"`
 * blocks user dismissal.
 */
const dismissibleConverter = {
  fromAttribute(value: string | null): boolean {
    return value !== 'false';
  },
  toAttribute(value: boolean): string | null {
    return value ? null : 'false';
  },
};

type DialogWithClosedBy = HTMLDialogElement & {
  closedBy?: string;
};

const DEFAULT_LABEL = 'Sidebar navigation';

/**
 * Walks nested shadow roots to find the currently focused element.
 */
function deepActiveElement(root: DocumentOrShadowRoot): HTMLElement | null {
  let active = root.activeElement;
  while (active instanceof HTMLElement && active.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active instanceof HTMLElement ? active : null;
}

/**
 * Navigation sidebar with a persistent collapsible rail and a modal drawer.
 *
 * Import `@acme-ds/ui/sidebar` for the class, then `@acme-ds/ui/sidebar/define`
 * to register `<ds-sidebar>`. `mode="rail"` (default) renders a landmark
 * `<aside>` / `<nav>`. `mode="drawer"` uses a native `<dialog>` and
 * `showModal()`. Host apps own responsive breakpoint switching; this
 * primitive does not call `matchMedia`. `ds-request-close` is not added to
 * the global `HTMLElementEventMap` because `<ds-modal>` already declares
 * that event name with a different detail shape.
 *
 * @tagname ds-sidebar
 *
 * @slot header - Brand or title area.
 * @slot - Primary navigation items.
 * @slot footer - Footer actions.
 *
 * @csspart sidebar - Complementary landmark wrapper.
 * @csspart dialog - Native dialog used in drawer mode.
 * @csspart header - Header row.
 * @csspart nav - Navigation landmark.
 * @csspart footer - Footer wrapper.
 * @csspart toggle-button - Rail collapse toggle.
 * @csspart close-button - Drawer dismiss button.
 * @csspart backdrop - Native dialog backdrop.
 *
 * @cssprop --ds-color-bg - Sidebar surface.
 * @cssprop --ds-color-bg-subtle - Header, footer, and hover surface.
 * @cssprop --ds-color-fg - Sidebar text color.
 * @cssprop --ds-color-muted - Toggle and close button color.
 * @cssprop --ds-color-border - Sidebar border.
 * @cssprop --ds-color-backdrop - Drawer overlay backdrop color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-shadow-lg - Drawer elevation.
 * @cssprop --ds-space-1 - Nav item gap.
 * @cssprop --ds-space-2 - Compact padding.
 * @cssprop --ds-space-3 - Default gap.
 * @cssprop --ds-space-4 - Default padding.
 * @cssprop --ds-radius-md - Control radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Control size.
 * @cssprop --ds-font-weight-semibold - Header weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-motion-duration-fast - Drawer transition duration.
 * @cssprop --ds-motion-easing - Drawer transition easing.
 *
 * @fires {CustomEvent<DsSidebarOpenChangeEventDetail>} ds-open-change - Fired after the drawer `open` state changes.
 * @fires {CustomEvent<DsSidebarCollapseChangeEventDetail>} ds-collapse-change - Fired after the rail `collapsed` state changes.
 * @fires {CustomEvent<DsSidebarCloseRequestEventDetail>} ds-request-close - Fired before closing the drawer. Cancelable. `preventDefault()` keeps the drawer open.
 */
export class DsSidebar extends LitElement {
  static override styles = css`
    :host {
      display: block;
      box-sizing: border-box;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    :host([mode='rail']) {
      width: 16rem;
      max-width: 100%;
      height: 100%;
      overflow: hidden;
    }

    :host([mode='rail'][collapsed]) {
      width: 4.5rem;
    }

    :host([mode='drawer']) {
      display: contents;
    }

    .sidebar {
      display: grid;
      grid-template-rows: auto 1fr auto;
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      height: 100%;
      min-height: 16rem;
      overflow: hidden;
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
    }

    :host([mode='rail']) .sidebar {
      border-inline-end: 1px solid var(--ds-color-border, #d1d5db);
    }

    :host([mode='rail'][side='end']) .sidebar {
      border-inline-end: 0;
      border-inline-start: 1px solid var(--ds-color-border, #d1d5db);
    }

    .header,
    .footer {
      display: flex;
      align-items: center;
      gap: var(--ds-space-2, 0.5rem);
      min-width: 0;
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .header {
      justify-content: space-between;
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    .header-content,
    .footer-content,
    .nav {
      min-width: 0;
    }

    .nav {
      display: flex;
      flex-direction: column;
      gap: var(--ds-space-1, 0.25rem);
      overflow: auto;
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
    }

    .nav ::slotted(a),
    .nav ::slotted(button) {
      display: block;
      padding: var(--ds-space-2, 0.5rem);
      border-radius: var(--ds-radius-md, 0.5rem);
      color: inherit;
      text-decoration: none;
    }

    .nav ::slotted(a:hover),
    .nav ::slotted(button:hover) {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    :host([collapsed]) .header,
    :host([collapsed]) .footer,
    :host([collapsed]) .nav {
      padding-inline: var(--ds-space-2, 0.5rem);
    }

    :host([collapsed]) .header-content,
    :host([collapsed]) .footer-content,
    :host([collapsed]) .nav {
      overflow: hidden;
    }

    .nav ::slotted(*) {
      box-sizing: border-box;
      max-width: 100%;
    }

    :host([collapsed]) .nav ::slotted(*) {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    :host([mode='rail'][collapsed]) .header,
    :host([mode='rail'][collapsed]) .footer {
      justify-content: center;
    }

    :host([mode='rail'][collapsed]) .header-content {
      display: none;
    }

    .footer ::slotted(*) {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .toggle-button,
    .close-button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      margin: 0;
      border: 0;
      padding: var(--ds-space-2, 0.5rem);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: transparent;
      color: var(--ds-color-muted, #4b5563);
      font: inherit;
      font-size: var(--ds-font-size-sm, 0.875rem);
      line-height: 1;
      cursor: pointer;
    }

    .toggle-button:focus-visible,
    .close-button:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    dialog {
      box-sizing: border-box;
      width: min(20rem, 100%);
      max-width: 100%;
      height: 100%;
      max-height: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;
    }

    :host([side='start']) dialog {
      margin-inline-end: auto;
    }

    :host([side='end']) dialog {
      margin-inline-start: auto;
    }

    dialog[open] {
      display: grid;
      animation: ds-sidebar-in var(--ds-motion-duration-fast, 150ms)
        var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    :host([side='end']) dialog[open] {
      animation-name: ds-sidebar-in-end;
    }

    dialog .sidebar {
      min-height: 100%;
      box-shadow: var(--ds-shadow-lg, 0 16px 40px rgb(17 24 39 / 0.18));
    }

    dialog::backdrop {
      background: var(--ds-color-backdrop, rgb(17 24 39 / 0.5));
    }

    [hidden] {
      display: none;
    }

    @keyframes ds-sidebar-in {
      from {
        opacity: 0;
        transform: translateX(-0.75rem);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }

    @keyframes ds-sidebar-in-end {
      from {
        opacity: 0;
        transform: translateX(0.75rem);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      dialog[open] {
        animation: none;
      }
    }

    @media (forced-colors: active) {
      :host([mode='rail']) .sidebar,
      dialog .sidebar {
        border-color: CanvasText;
      }

      .toggle-button:focus-visible,
      .close-button:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  /** Persistent rail or modal drawer. Hosts own breakpoint switching. */
  @property({ reflect: true })
  mode: DsSidebarMode = 'rail';

  /** Logical inline edge. `start` follows the writing direction. */
  @property({ reflect: true })
  side: DsSidebarSide = 'start';

  /** Drawer open state. Ignored for layout in rail mode. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Shows the built-in collapse toggle in rail mode. */
  @property({ type: Boolean, reflect: true })
  collapsible = false;

  /** Rail collapsed state. */
  @property({ type: Boolean, reflect: true })
  collapsed = false;

  /** Accessible name for the nav landmark and drawer dialog. */
  @property()
  label = DEFAULT_LABEL;

  /** Allows Escape, backdrop, and close-button dismissal in drawer mode. */
  @property({ reflect: true, converter: dismissibleConverter })
  dismissible = true;

  /** Accessible name for the drawer close button. */
  @property({ attribute: 'close-label' })
  closeLabel = 'Close sidebar';

  /** Accessible name used when the rail is expanded. */
  @property({ attribute: 'collapse-label' })
  collapseLabel = 'Collapse sidebar';

  /** Accessible name used when the rail is collapsed. */
  @property({ attribute: 'expand-label' })
  expandLabel = 'Expand sidebar';

  /** @internal */
  #hasHeader = false;

  /** @internal */
  #hasFooter = false;

  /** @internal */
  #opener: HTMLElement | null = null;

  /** @internal */
  #pointerDownOnDialog = false;

  /** @internal */
  #syncing = false;

  /** @internal */
  #hydrated = false;

  /** @internal */
  #openSource: DsSidebarOpenChangeSource = 'api';

  /** @internal */
  #collapseSource: DsSidebarCollapseChangeSource = 'api';

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onDialogKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#onDialogKeyDown);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('mode') && this.mode !== 'rail' && this.mode !== 'drawer') {
      this.mode = 'rail';
    }
    if (changed.has('side') && this.side !== 'start' && this.side !== 'end') {
      this.side = 'start';
    }
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    this.#syncDialog();

    if (!this.#hydrated) {
      this.#hydrated = true;
      return;
    }

    if (changed.has('open')) {
      this.dispatchEvent(
        new CustomEvent<DsSidebarOpenChangeEventDetail>('ds-open-change', {
          bubbles: true,
          composed: true,
          detail: { open: this.open, source: this.#openSource },
        }),
      );
      this.#openSource = 'api';
    }

    if (changed.has('collapsed')) {
      this.dispatchEvent(
        new CustomEvent<DsSidebarCollapseChangeEventDetail>('ds-collapse-change', {
          bubbles: true,
          composed: true,
          detail: { collapsed: this.collapsed, source: this.#collapseSource },
        }),
      );
      this.#collapseSource = 'api';
    }
  }

  override render() {
    return this.mode === 'drawer' ? this.#renderDrawer() : this.#renderRail();
  }

  /** Opens the drawer through the same path as setting `open`. */
  show(): void {
    this.#openSource = 'api';
    this.open = true;
  }

  /** Requests close and, if allowed, closes the drawer. */
  close(): void {
    this.#requestClose('api', new Event('close'));
  }

  /** @internal */
  #accessibleLabel(): string {
    const label = this.label.trim();
    return label || DEFAULT_LABEL;
  }

  /** @internal */
  #renderRail() {
    const showToggle = this.collapsible;
    return html`
      <aside class="sidebar" part="sidebar">
        ${this.#renderHeader(showToggle, false)}
        <nav class="nav" part="nav" aria-label=${this.#accessibleLabel()}>
          <slot></slot>
        </nav>
        ${this.#renderFooter()}
      </aside>
    `;
  }

  /** @internal */
  #renderDrawer() {
    return html`
      <dialog
        part="dialog backdrop"
        aria-label=${this.#accessibleLabel()}
        @cancel=${this.#onCancel}
        @close=${this.#onNativeClose}
        @pointerdown=${this.#onPointerDown}
        @click=${this.#onClick}
      >
        <div class="sidebar" part="sidebar">
          ${this.#renderHeader(false, true)}
          <nav class="nav" part="nav" aria-label=${this.#accessibleLabel()}>
            <slot></slot>
          </nav>
          ${this.#renderFooter()}
        </div>
      </dialog>
    `;
  }

  /** @internal */
  #renderHeader(showToggle: boolean, showClose: boolean) {
    const toggleLabel = this.collapsed ? this.expandLabel : this.collapseLabel;
    const hideCollapsedRailHeader =
      this.mode === 'rail' &&
      this.collapsed &&
      !showToggle &&
      !(showClose && this.dismissible);
    return html`
      <div
        class="header"
        part="header"
        ?hidden=${hideCollapsedRailHeader ||
        (!this.#hasHeader && !showToggle && !(showClose && this.dismissible))}
      >
        <div class="header-content" ?hidden=${!this.#hasHeader}>
          <slot name="header" @slotchange=${this.#onHeaderSlotChange}></slot>
        </div>
        <button
          class="toggle-button"
          part="toggle-button"
          type="button"
          aria-expanded=${this.collapsed ? 'false' : 'true'}
          aria-label=${toggleLabel}
          ?hidden=${!showToggle}
          @click=${this.#onToggle}
        >
          ${this.collapsed ? '»' : '«'}
        </button>
        <button
          class="close-button"
          part="close-button"
          type="button"
          aria-label=${this.closeLabel}
          ?hidden=${!showClose || !this.dismissible}
          @click=${this.#onCloseButton}
        >
          ×
        </button>
      </div>
    `;
  }

  /** @internal */
  #renderFooter() {
    return html`
      <div class="footer" part="footer" ?hidden=${!this.#hasFooter}>
        <div class="footer-content">
          <slot name="footer" @slotchange=${this.#onFooterSlotChange}></slot>
        </div>
      </div>
    `;
  }

  /** @internal */
  #dialog(): DialogWithClosedBy | null {
    const dialog = this.shadowRoot?.querySelector('dialog');
    return dialog instanceof HTMLDialogElement ? dialog : null;
  }

  /** @internal */
  #syncDialog(): void {
    const dialog = this.#dialog();
    if (this.#syncing) {
      return;
    }

    if (this.mode !== 'drawer') {
      if (dialog?.open && typeof dialog.close === 'function') {
        this.#syncing = true;
        dialog.close();
        this.#syncing = false;
        this.#restoreFocus();
      }
      return;
    }

    if (!dialog) {
      return;
    }

    this.#applyClosedBy(dialog);

    if (this.open && !dialog.open) {
      if (typeof dialog.showModal !== 'function') {
        return;
      }
      this.#opener = deepActiveElement(this.ownerDocument);
      dialog.showModal();
      return;
    }

    if (!this.open && dialog.open) {
      if (typeof dialog.close !== 'function') {
        return;
      }
      dialog.close();
      this.#restoreFocus();
    }
  }

  /** @internal */
  #applyClosedBy(dialog: DialogWithClosedBy): void {
    if (!('closedBy' in dialog)) {
      return;
    }
    dialog.closedBy = this.dismissible ? 'any' : 'none';
    dialog.setAttribute('closedby', this.dismissible ? 'any' : 'none');
  }

  /** @internal */
  #requestClose(source: DsSidebarCloseRequestSource, originalEvent: Event): boolean {
    if (!this.open) {
      return false;
    }
    if (source !== 'api' && !this.dismissible) {
      originalEvent.preventDefault();
      return false;
    }

    const event = new CustomEvent<DsSidebarCloseRequestEventDetail>('ds-request-close', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { source },
    });
    this.dispatchEvent(event);
    if (event.defaultPrevented) {
      originalEvent.preventDefault();
      return false;
    }

    this.#openSource = source;
    const dialog = this.#dialog();
    if (dialog?.open && typeof dialog.close === 'function') {
      this.#syncing = true;
      dialog.close();
      this.#syncing = false;
    }
    this.open = false;
    this.#restoreFocus();
    return true;
  }

  /** @internal */
  #restoreFocus(): void {
    const opener = this.#opener;
    this.#opener = null;
    if (opener?.isConnected) {
      opener.focus();
    }
  }

  /** @internal */
  #onCancel = (event: Event): void => {
    if (!this.dismissible) {
      event.preventDefault();
      return;
    }
    const allowed = this.#requestClose('escape', event);
    if (!allowed) {
      event.preventDefault();
    }
  };

  /** @internal */
  #onNativeClose = (): void => {
    if (this.open) {
      this.#syncing = true;
      this.#openSource = this.dismissible ? 'escape' : 'api';
      this.open = false;
      this.#syncing = false;
    }
    this.#restoreFocus();
  };

  /** @internal */
  #focusableElements(): HTMLElement[] {
    const dialog = this.#dialog();
    if (!dialog) {
      return [];
    }
    const items: HTMLElement[] = [];
    this.#collectFocusable(dialog, items);
    return items;
  }

  /** @internal */
  #collectFocusable(root: ParentNode, items: HTMLElement[]): void {
    for (const child of Array.from(root.children)) {
      this.#visitFocusable(child, items);
    }
  }

  /** @internal */
  #visitFocusable(node: Element, items: HTMLElement[]): void {
    if (node instanceof HTMLSlotElement) {
      for (const assigned of node.assignedElements({ flatten: true })) {
        this.#visitFocusable(assigned, items);
      }
      return;
    }
    if (!(node instanceof HTMLElement) || node.hasAttribute('hidden') || this.#isDisabledElement(node)) {
      return;
    }
    if (this.#isTabStop(node)) {
      items.push(node);
      return;
    }
    if (node.shadowRoot) {
      this.#collectFocusable(node.shadowRoot, items);
    }
    this.#collectFocusable(node, items);
  }

  /** @internal */
  #isDisabledElement(element: HTMLElement): boolean {
    return (
      element.hasAttribute('disabled') ||
      element.getAttribute('aria-disabled') === 'true' ||
      ('disabled' in element && Boolean((element as HTMLButtonElement).disabled))
    );
  }

  /** @internal */
  #isTabStop(element: HTMLElement): boolean {
    if (element.shadowRoot?.delegatesFocus) {
      return true;
    }
    if (element.hasAttribute('tabindex') && element.tabIndex >= 0) {
      return true;
    }
    const tag = element.localName;
    if (tag === 'a') {
      return element.hasAttribute('href');
    }
    if (tag === 'button' || tag === 'select' || tag === 'textarea' || tag === 'summary') {
      return true;
    }
    return tag === 'input' && (element as HTMLInputElement).type !== 'hidden';
  }

  /** @internal */
  #focusableIndex(items: HTMLElement[], active: HTMLElement | null): number {
    if (!active) {
      return -1;
    }
    return items.findIndex(
      (item) =>
        item === active || item.contains(active) || Boolean(item.shadowRoot?.contains(active)),
    );
  }

  /** @internal */
  #onDialogKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab' || this.mode !== 'drawer' || !this.open) {
      return;
    }
    const items = this.#focusableElements();
    if (items.length === 0) {
      return;
    }
    const active = deepActiveElement(this.ownerDocument);
    const currentIndex = this.#focusableIndex(items, active);
    const lastIndex = items.length - 1;
    if (event.shiftKey) {
      if (currentIndex <= 0) {
        event.preventDefault();
        items[lastIndex]?.focus();
      }
      return;
    }
    if (currentIndex === -1 || currentIndex === lastIndex) {
      event.preventDefault();
      items[0]?.focus();
    }
  };

  /** @internal */
  #onPointerDown = (event: PointerEvent): void => {
    this.#pointerDownOnDialog = event.target === this.#dialog();
  };

  /** @internal */
  #onClick = (event: MouseEvent): void => {
    const dialog = this.#dialog();
    const clickedDialog = event.target === dialog;
    const startedOnDialog = this.#pointerDownOnDialog;
    this.#pointerDownOnDialog = false;
    if (!clickedDialog || !startedOnDialog) {
      return;
    }
    this.#requestClose('backdrop', event);
  };

  /** @internal */
  #onCloseButton = (event: MouseEvent): void => {
    event.stopPropagation();
    this.#requestClose('close-button', event);
  };

  /** @internal */
  #onToggle = (event: MouseEvent): void => {
    event.stopPropagation();
    this.#collapseSource = 'toggle';
    this.collapsed = !this.collapsed;
  };

  /** @internal */
  #onHeaderSlotChange(event: Event): void {
    this.#hasHeader = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onFooterSlotChange(event: Event): void {
    this.#hasFooter = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-sidebar': DsSidebar;
  }

  interface HTMLElementEventMap {
    'ds-open-change': CustomEvent<DsSidebarOpenChangeEventDetail>;
    'ds-collapse-change': CustomEvent<DsSidebarCollapseChangeEventDetail>;
  }
}
