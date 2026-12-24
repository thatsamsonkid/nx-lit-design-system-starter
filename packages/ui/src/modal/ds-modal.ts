import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsModalSize = 'sm' | 'md' | 'lg';
export type DsModalRole = 'dialog' | 'alertdialog';
export type DsModalCloseSource = 'escape' | 'backdrop' | 'close-button' | 'api';

export interface DsModalCloseEventDetail {
  source: DsModalCloseSource;
  returnValue: string;
}

export interface DsModalClosedEventDetail {
  returnValue: string;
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
 * A modal dialog built on the native `<dialog>` element and `showModal()`.
 *
 * Import `@acme-ds/ui/modal` for the class, then `@acme-ds/ui/modal/define`
 * to register `<ds-modal>`. Default instances keep the native `dialog` role.
 * Set `dialog-role="alertdialog"` for urgent or destructive confirmations.
 * Pair `dialog-role="alertdialog"` with `dismissible="false"` when the user
 * must choose an action; `dismissible` stays independent of the role.
 *
 * @tagname ds-modal
 *
 * @slot header - Modal title or heading. Used as the accessible name.
 * @slot - Body content.
 * @slot footer - Action buttons.
 *
 * @csspart dialog - Native dialog element.
 * @csspart backdrop - Native dialog backdrop.
 * @csspart header - Header row.
 * @csspart title - Title wrapper used for `aria-labelledby`.
 * @csspart close-button - Dismiss button.
 * @csspart body - Body content wrapper.
 * @csspart footer - Footer wrapper.
 *
 * @cssprop --ds-color-bg - Dialog surface.
 * @cssprop --ds-color-fg - Dialog text color.
 * @cssprop --ds-color-muted - Close button color.
 * @cssprop --ds-color-border - Dialog border.
 * @cssprop --ds-color-backdrop - Overlay backdrop color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-shadow-lg - Dialog elevation.
 * @cssprop --ds-space-3 - Compact padding.
 * @cssprop --ds-space-4 - Default padding.
 * @cssprop --ds-space-6 - Comfortable padding.
 * @cssprop --ds-radius-lg - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-lg - Title size.
 * @cssprop --ds-font-weight-semibold - Title weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-motion-duration-fast - Open transition duration.
 * @cssprop --ds-motion-easing - Open transition easing.
 *
 * @fires {CustomEvent<DsModalCloseEventDetail>} ds-request-close - Fired before closing. Cancelable. `preventDefault()` keeps the modal open.
 * @fires {CustomEvent<void>} ds-open - Fired after the modal opens.
 * @fires {CustomEvent<DsModalClosedEventDetail>} ds-close - Fired after the modal closes.
 */
export class DsModal extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    dialog {
      box-sizing: border-box;
      width: min(100% - 2rem, 32rem);
      max-width: calc(100% - 2rem);
      max-height: calc(100% - 2rem);
      margin: auto;
      padding: 0;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-lg, 0.75rem);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      box-shadow: var(--ds-shadow-lg, 0 16px 40px rgb(17 24 39 / 0.18));
    }

    dialog[open] {
      display: grid;
      grid-template-rows: auto 1fr auto;
      animation: ds-modal-in var(--ds-motion-duration-fast, 150ms)
        var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    :host([size='sm']) dialog {
      width: min(100% - 2rem, 24rem);
    }

    :host([size='lg']) dialog {
      width: min(100% - 2rem, 48rem);
    }

    dialog::backdrop {
      background: var(--ds-color-backdrop, rgb(17 24 39 / 0.5));
    }

    .header {
      display: flex;
      align-items: start;
      justify-content: space-between;
      gap: var(--ds-space-3, 0.75rem);
      padding: var(--ds-space-4, 1rem) var(--ds-space-6, 1.5rem) 0;
    }

    .title {
      min-width: 0;
      font-size: var(--ds-font-size-lg, 1.125rem);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    .close-button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      border: 0;
      padding: var(--ds-space-1, 0.25rem);
      background: transparent;
      color: var(--ds-color-muted, #4b5563);
      font: inherit;
      line-height: 1;
      cursor: pointer;
    }

    .close-button:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .body {
      padding: var(--ds-space-4, 1rem) var(--ds-space-6, 1.5rem);
      overflow: auto;
    }

    .footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--ds-space-3, 0.75rem);
      padding: 0 var(--ds-space-6, 1.5rem) var(--ds-space-4, 1rem);
    }

    [hidden] {
      display: none;
    }

    @keyframes ds-modal-in {
      from {
        opacity: 0;
        transform: translateY(0.5rem) scale(0.98);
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
      dialog {
        border-color: CanvasText;
      }

      .close-button:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  /** Opens or closes the native modal dialog. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Max-width preset. */
  @property({ reflect: true })
  size: DsModalSize = 'md';

  /** Accessible name used when the `header` slot is empty. */
  @property()
  label = '';

  /** Allows Escape, backdrop, and close-button dismissal. */
  @property({ reflect: true, converter: dismissibleConverter })
  dismissible = true;

  /**
   * Accessible role applied to the inner native `<dialog>`. Defaults to the
   * native `dialog` role. Set `alertdialog` for urgent confirmations. Pair
   * `dialog-role="alertdialog"` with `dismissible="false"` for required
   * confirmations; dismissal is not changed automatically.
   */
  @property({ attribute: 'dialog-role', reflect: true })
  dialogRole: DsModalRole = 'dialog';

  /** Accessible name for the close button. */
  @property({ attribute: 'close-label' })
  closeLabel = 'Close dialog';

  /** @internal */
  readonly #titleId = createId('ds-modal-title');

  /** @internal */
  readonly #bodyId = createId('ds-modal-body');

  /** @internal */
  #hasHeader = false;

  /** @internal */
  #hasBody = false;

  /** @internal */
  #hasFooter = false;

  /** @internal */
  #opener: HTMLElement | null = null;

  /** @internal */
  #returnValue = '';

  /** @internal */
  #pointerDownOnDialog = false;

  /** @internal */
  #syncing = false;

  /** @internal */
  #closeEmitted = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onDialogKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#onDialogKeyDown);
    super.disconnectedCallback();
  }

  override updated(): void {
    this.#syncDialog();
  }

  override render() {
    const labelledBy = this.#hasHeader ? this.#titleId : undefined;
    const ariaLabel = !this.#hasHeader && this.label ? this.label : undefined;
    const dialogRole = this.dialogRole === 'alertdialog' ? 'alertdialog' : undefined;
    const describedBy = this.#hasBody ? this.#bodyId : undefined;

    return html`
      <dialog
        part="dialog backdrop"
        role=${ifDefined(dialogRole)}
        aria-labelledby=${ifDefined(labelledBy)}
        aria-label=${ifDefined(ariaLabel)}
        aria-describedby=${ifDefined(describedBy)}
        @cancel=${this.#onCancel}
        @close=${this.#onNativeClose}
        @pointerdown=${this.#onPointerDown}
        @click=${this.#onClick}
      >
        <div class="header" part="header" ?hidden=${!this.#hasHeader && this.dismissible === false}>
          <div class="title" part="title" id=${this.#titleId} ?hidden=${!this.#hasHeader}>
            <slot name="header" @slotchange=${this.#onHeaderSlotChange}></slot>
          </div>
          <button
            class="close-button"
            part="close-button"
            type="button"
            aria-label=${this.closeLabel}
            ?hidden=${!this.dismissible}
            @click=${this.#onCloseButton}
          >
            ×
          </button>
        </div>
        <div class="body" part="body" id=${this.#bodyId}>
          <slot @slotchange=${this.#onBodySlotChange}></slot>
        </div>
        <div class="footer" part="footer" ?hidden=${!this.#hasFooter}>
          <slot name="footer" @slotchange=${this.#onFooterSlotChange}></slot>
        </div>
      </dialog>
    `;
  }

  /** Opens the modal through the same path as setting `open`. */
  showModal(): void {
    this.open = true;
  }

  /** Requests close and, if allowed, closes the modal. */
  close(returnValue = ''): void {
    this.#requestClose('api', returnValue, new Event('close'));
  }

  /** @internal */
  #dialog(): DialogWithClosedBy | null {
    const dialog = this.shadowRoot?.querySelector('dialog');
    return dialog instanceof HTMLDialogElement ? dialog : null;
  }

  /** @internal */
  #syncDialog(): void {
    const dialog = this.#dialog();
    if (!dialog || this.#syncing) {
      return;
    }

    this.#applyClosedBy(dialog);

    if (this.open && !dialog.open) {
      if (typeof dialog.showModal !== 'function') {
        return;
      }
      this.#opener = deepActiveElement(this.ownerDocument);
      this.#closeEmitted = false;
      dialog.showModal();
      this.dispatchEvent(
        new CustomEvent<void>('ds-open', {
          bubbles: true,
          composed: true,
        }),
      );
      return;
    }

    if (!this.open && dialog.open) {
      if (typeof dialog.close !== 'function') {
        return;
      }
      dialog.close(this.#returnValue);
      this.#emitClose();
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
  #requestClose(source: DsModalCloseSource, returnValue: string, originalEvent: Event): boolean {
    if (!this.open) {
      return false;
    }
    if (source !== 'api' && !this.dismissible) {
      originalEvent.preventDefault();
      return false;
    }

    const event = new CustomEvent<DsModalCloseEventDetail>('ds-request-close', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { source, returnValue },
    });
    this.dispatchEvent(event);
    if (event.defaultPrevented) {
      originalEvent.preventDefault();
      return false;
    }

    this.#returnValue = returnValue;
    const dialog = this.#dialog();
    if (dialog?.open && typeof dialog.close === 'function') {
      dialog.close(returnValue);
    }
    this.open = false;
    this.#emitClose();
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
  #emitClose(): void {
    if (this.#closeEmitted) {
      return;
    }
    this.#closeEmitted = true;
    const returnValue = this.#returnValue;
    this.#restoreFocus();
    this.dispatchEvent(
      new CustomEvent<DsModalClosedEventDetail>('ds-close', {
        bubbles: true,
        composed: true,
        detail: { returnValue },
      }),
    );
    this.#returnValue = '';
  }

  /** @internal */
  #onCancel = (event: Event): void => {
    if (!this.dismissible) {
      event.preventDefault();
      return;
    }
    const allowed = this.#requestClose('escape', this.#returnValue, event);
    if (!allowed) {
      event.preventDefault();
    }
  };

  /** @internal */
  #onNativeClose = (): void => {
    const dialog = this.#dialog();
    this.#returnValue = dialog?.returnValue || this.#returnValue;
    if (this.open) {
      this.#syncing = true;
      this.open = false;
      this.#syncing = false;
    }
    this.#emitClose();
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
    if (event.key !== 'Tab' || !this.open) {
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
    this.#requestClose('backdrop', this.#returnValue, event);
  };

  /** @internal */
  #onCloseButton = (event: MouseEvent): void => {
    event.stopPropagation();
    this.#requestClose('close-button', this.#returnValue, event);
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

  /** @internal */
  #onBodySlotChange(event: Event): void {
    this.#hasBody = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-modal': DsModal;
  }

  interface HTMLElementEventMap {
    'ds-request-close': CustomEvent<DsModalCloseEventDetail>;
    'ds-open': CustomEvent<void>;
    'ds-close': CustomEvent<DsModalClosedEventDetail>;
  }
}
