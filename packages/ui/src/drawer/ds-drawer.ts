import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  applyDialogClosedBy,
  deepActiveElement,
  dispatchDismissAttempt,
  dismissibleConverter,
  handleDialogTabKey,
  type DialogWithClosedBy,
} from '../internal/dialog-overlay.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsDrawerPlacement = 'bottom' | 'end' | 'start';
export type DsDrawerRole = 'dialog' | 'alertdialog';
export type DsDrawerCloseSource = 'escape' | 'backdrop' | 'close-button' | 'api';
export type DsDrawerDismissAttemptSource = 'escape' | 'backdrop';

export interface DsDrawerDismissAttemptEventDetail {
  source: DsDrawerDismissAttemptSource;
  originalEvent: Event;
}

export interface DsDrawerCloseEventDetail {
  source: DsDrawerCloseSource;
  returnValue: string;
}

export interface DsDrawerClosedEventDetail {
  returnValue: string;
}

/**
 * A modal drawer / sheet built on the native `<dialog>` element and
 * `showModal()`. Host apps choose when to render `<ds-drawer>` versus
 * `<ds-modal>`; this primitive does not switch at a breakpoint.
 *
 * Import `@acme-ds/ui/drawer` for the class, then `@acme-ds/ui/drawer/define`
 * to register `<ds-drawer>`. Default instances keep the native `dialog` role.
 * Set `dialog-role="alertdialog"` for urgent or destructive confirmations.
 * Pair `dialog-role="alertdialog"` with `dismissible="false"` when the user
 * must choose an action; `dismissible` stays independent of the role.
 *
 * `ds-request-close` is not added to the global `HTMLElementEventMap` because
 * `<ds-modal>` already declares that event name with a different detail type.
 *
 * @tagname ds-drawer
 *
 * @slot header - Drawer title or heading. Used as the accessible name.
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
 * @cssprop --ds-color-bg - Drawer surface.
 * @cssprop --ds-color-fg - Drawer text color.
 * @cssprop --ds-color-muted - Close button color.
 * @cssprop --ds-color-border - Drawer border.
 * @cssprop --ds-color-backdrop - Overlay backdrop color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-shadow-lg - Drawer elevation.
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
 * @fires {CustomEvent<DsDrawerCloseEventDetail>} ds-request-close - Fired before closing. Cancelable. `preventDefault()` keeps the drawer open.
 * @fires {CustomEvent<void>} ds-open - Fired after the drawer opens.
 * @fires {CustomEvent<DsDrawerClosedEventDetail>} ds-close - Fired after the drawer closes.
 * @fires {CustomEvent<DsDrawerDismissAttemptEventDetail>} ds-dismiss-attempt - Fired when Escape or a backdrop click is blocked because `dismissible` is `false`.
 */
export class DsDrawer extends LitElement {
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

    dialog {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      border: 1px solid var(--ds-color-border, #d1d5db);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      box-shadow: var(--ds-shadow-lg, 0 16px 40px rgb(17 24 39 / 0.18));
    }

    :host(:not([placement='start']):not([placement='bottom'])) dialog {
      inset-block: 0;
      inset-inline-end: 0;
      inset-inline-start: auto;
      width: min(100%, 28rem);
      max-width: 100%;
      height: 100vh;
      height: 100dvh;
      max-height: 100vh;
      max-height: 100dvh;
      margin-inline-start: auto;
      margin-inline-end: 0;
      border-inline-end: 0;
      border-start-start-radius: var(--ds-radius-lg, 0.75rem);
      border-end-start-radius: var(--ds-radius-lg, 0.75rem);
      border-start-end-radius: 0;
      border-end-end-radius: 0;
    }

    :host([placement='start']) dialog {
      inset-block: 0;
      inset-inline-start: 0;
      inset-inline-end: auto;
      width: min(100%, 28rem);
      max-width: 100%;
      height: 100vh;
      height: 100dvh;
      max-height: 100vh;
      max-height: 100dvh;
      margin-inline-end: auto;
      margin-inline-start: 0;
      border-inline-start: 0;
      border-start-end-radius: var(--ds-radius-lg, 0.75rem);
      border-end-end-radius: var(--ds-radius-lg, 0.75rem);
      border-start-start-radius: 0;
      border-end-start-radius: 0;
    }

    :host([placement='bottom']) dialog {
      inset-inline: 0;
      inset-block-end: 0;
      inset-block-start: auto;
      width: 100%;
      max-width: 100%;
      height: auto;
      max-height: min(85vh, 40rem);
      max-height: min(85dvh, 40rem);
      margin-block-start: auto;
      margin-block-end: 0;
      padding-block-end: env(safe-area-inset-bottom, 0px);
      border-block-end: 0;
      border-start-start-radius: var(--ds-radius-lg, 0.75rem);
      border-start-end-radius: var(--ds-radius-lg, 0.75rem);
      border-end-start-radius: 0;
      border-end-end-radius: 0;
    }

    dialog[open] {
      display: grid;
      grid-template-rows: auto 1fr auto;
      animation: ds-drawer-in-end var(--ds-motion-duration-fast, 150ms)
        var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    :host([placement='start']) dialog[open] {
      animation-name: ds-drawer-in-start;
    }

    :host([placement='bottom']) dialog[open] {
      animation-name: ds-drawer-in-bottom;
    }

    :host(:dir(rtl):not([placement='start']):not([placement='bottom'])) dialog[open] {
      animation-name: ds-drawer-in-start;
    }

    :host(:dir(rtl)[placement='start']) dialog[open] {
      animation-name: ds-drawer-in-end;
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

    @keyframes ds-drawer-in-end {
      from {
        transform: translateX(100%);
      }
      to {
        transform: none;
      }
    }

    @keyframes ds-drawer-in-start {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: none;
      }
    }

    @keyframes ds-drawer-in-bottom {
      from {
        transform: translateY(100%);
      }
      to {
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

  /** Opens or closes the native modal drawer. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Dock edge. `end` and `start` follow the writing direction. */
  @property({ reflect: true })
  placement: DsDrawerPlacement = 'end';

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
  dialogRole: DsDrawerRole = 'dialog';

  /** Accessible name for the close button. */
  @property({ attribute: 'close-label' })
  closeLabel = 'Close drawer';

  /** @internal */
  readonly #titleId = createId('ds-drawer-title');

  /** @internal */
  readonly #bodyId = createId('ds-drawer-body');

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

  /** @internal */
  #escapeAttemptEmitted = false;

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

  /** Opens the drawer through the same path as setting `open`. */
  showModal(): void {
    this.open = true;
  }

  /** Requests close and, if allowed, closes the drawer. */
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

    applyDialogClosedBy(dialog, this.dismissible);

    if (this.open && !dialog.open) {
      if (!this.isConnected || typeof dialog.showModal !== 'function') {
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
  #requestClose(source: DsDrawerCloseSource, returnValue: string, originalEvent: Event): boolean {
    if (!this.open) {
      return false;
    }
    if (source !== 'api' && !this.dismissible) {
      if (source === 'escape' || source === 'backdrop') {
        this.#emitDismissAttempt(source, originalEvent);
      } else {
        originalEvent.preventDefault();
      }
      return false;
    }

    const event = new CustomEvent<DsDrawerCloseEventDetail>('ds-request-close', {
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
      new CustomEvent<DsDrawerClosedEventDetail>('ds-close', {
        bubbles: true,
        composed: true,
        detail: { returnValue },
      }),
    );
    this.#returnValue = '';
  }

  /** @internal */
  #emitDismissAttempt(source: DsDrawerDismissAttemptSource, originalEvent: Event): void {
    if (!this.open) {
      originalEvent.preventDefault();
      return;
    }
    if (source === 'escape') {
      if (this.#escapeAttemptEmitted) {
        originalEvent.preventDefault();
        return;
      }
      this.#escapeAttemptEmitted = true;
      queueMicrotask(() => {
        this.#escapeAttemptEmitted = false;
      });
    }
    dispatchDismissAttempt(this, source, originalEvent);
  }

  /** @internal */
  #onCancel = (event: Event): void => {
    if (!this.dismissible) {
      this.#emitDismissAttempt('escape', event);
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
  #onDialogKeyDown = (event: KeyboardEvent): void => {
    handleDialogTabKey(event, {
      open: this.open,
      dialog: this.#dialog(),
      ownerDocument: this.ownerDocument,
    });
    if (event.key === 'Escape' && this.open && !this.dismissible) {
      this.#emitDismissAttempt('escape', event);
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
    'ds-drawer': DsDrawer;
  }
}
