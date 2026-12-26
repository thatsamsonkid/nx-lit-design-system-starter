import { css, type ReactiveController, type ReactiveControllerHost } from 'lit';

/**
 * Shared native `<dialog>` overlay helpers for modal and drawer primitives.
 * Excluded from CEM via `src/internal/**`.
 */

export const dialogOverlaySharedStyles = css`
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

export interface DialogOverlayHost extends ReactiveControllerHost, HTMLElement {
  open: boolean;
  dismissible: boolean;
}

export interface DialogOverlayCloseEventDetail {
  source: DialogOverlayCloseSource;
  returnValue: string;
}

export interface DialogOverlayClosedEventDetail {
  returnValue: string;
}

/**
 * Lit boolean attributes treat a missing attribute as `false`. `dismissible`
 * defaults to `true`, so absence must stay true and `dismissible="false"`
 * blocks user dismissal.
 */
export const dismissibleConverter = {
  fromAttribute(value: string | null): boolean {
    return value !== 'false';
  },
  toAttribute(value: boolean): string | null {
    return value ? null : 'false';
  },
};

export type DialogWithClosedBy = HTMLDialogElement & {
  closedBy?: string;
};

export type DialogOverlayRole = 'dialog' | 'alertdialog';
export type DialogOverlayCloseSource = 'escape' | 'backdrop' | 'close-button' | 'api';
export type DialogDismissAttemptSource = 'escape' | 'backdrop';

export interface DialogDismissAttemptEventDetail {
  source: DialogDismissAttemptSource;
  originalEvent: Event;
}

/**
 * Emits `ds-dismiss-attempt` when a non-dismissible overlay blocks Escape or
 * a backdrop click. The overlay stays open.
 */
export function dispatchDismissAttempt(
  host: HTMLElement,
  source: DialogDismissAttemptSource,
  originalEvent: Event,
): void {
  originalEvent.preventDefault();
  host.dispatchEvent(
    new CustomEvent<DialogDismissAttemptEventDetail>('ds-dismiss-attempt', {
      bubbles: true,
      composed: true,
      detail: { source, originalEvent },
    }),
  );
}

/**
 * Walks nested shadow roots to find the currently focused element.
 */
export function deepActiveElement(root: DocumentOrShadowRoot): HTMLElement | null {
  let active = root.activeElement;
  while (active instanceof HTMLElement && active.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active instanceof HTMLElement ? active : null;
}

/**
 * Applies the `closedBy` hint used by native dialog close requests.
 * Uses `closerequest` when dismissible so Escape triggers native `cancel`
 * while backdrop clicks stay handled deterministically by pointer/click logic.
 */
export function applyDialogClosedBy(dialog: DialogWithClosedBy, dismissible: boolean): void {
  if (!('closedBy' in dialog)) {
    return;
  }
  const mode = dismissible ? 'closerequest' : 'none';
  dialog.closedBy = mode;
  dialog.setAttribute('closedby', mode);
}

/**
 * Collects tabbable elements inside a dialog, including slotted and nested
 * shadow-root controls.
 */
export function collectDialogFocusable(dialog: HTMLDialogElement): HTMLElement[] {
  const items: HTMLElement[] = [];
  const view = dialog.ownerDocument.defaultView;
  collectFocusable(dialog, items, view);
  return items;
}

function collectFocusable(
  root: ParentNode,
  items: HTMLElement[],
  view: (Window & typeof globalThis) | null,
): void {
  for (let child = root.firstElementChild; child !== null; child = child.nextElementSibling) {
    visitFocusable(child, items, view);
  }
}

function isHiddenByAttributeOrInert(element: HTMLElement): boolean {
  return element.hasAttribute('hidden') || element.hasAttribute('inert') || element.inert;
}

function isHiddenByStyle(
  element: HTMLElement,
  view: (Window & typeof globalThis) | null,
): boolean {
  const inlineDisplay = element.style.display;
  if (inlineDisplay === 'none') {
    return true;
  }
  const inlineVisibility = element.style.visibility;
  if (inlineVisibility === 'hidden') {
    return true;
  }
  if (view && typeof view.getComputedStyle === 'function') {
    const style = view.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return true;
    }
  }
  return false;
}

function visitFocusable(
  node: Element,
  items: HTMLElement[],
  view: (Window & typeof globalThis) | null,
): void {
  if (node instanceof HTMLSlotElement) {
    for (const assigned of node.assignedElements({ flatten: true })) {
      visitFocusable(assigned, items, view);
    }
    return;
  }
  if (
    !(node instanceof HTMLElement) ||
    isHiddenByAttributeOrInert(node) ||
    isDisabledElement(node)
  ) {
    return;
  }
  const tabStop = isTabStop(node);
  const hasShadow = node.shadowRoot !== null;
  const hasChildren = node.childElementCount > 0;
  // Non-tabbable leaf elements cannot contribute focus stops or descendants;
  // skip getComputedStyle() to avoid forcing style recalc across static DOM.
  if (!tabStop && !hasShadow && !hasChildren) {
    return;
  }
  if (isHiddenByStyle(node, view)) {
    return;
  }
  if (tabStop) {
    items.push(node);
    if (node.shadowRoot?.delegatesFocus) {
      return;
    }
  }
  if (hasShadow && node.shadowRoot) {
    collectFocusable(node.shadowRoot, items, view);
  }
  if (hasChildren) {
    collectFocusable(node, items, view);
  }
}

function isDisabledElement(element: HTMLElement): boolean {
  return (
    element.hasAttribute('disabled') ||
    element.getAttribute('aria-disabled') === 'true' ||
    ('disabled' in element && Boolean((element as HTMLButtonElement).disabled))
  );
}

function isTabStop(element: HTMLElement): boolean {
  if (element.hasAttribute('tabindex') && element.tabIndex < 0) {
    return false;
  }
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

function isComposedDescendant(ancestor: HTMLElement, candidate: HTMLElement): boolean {
  let current: Node | null = candidate;
  while (current) {
    if (current === ancestor) {
      return true;
    }
    if (current.parentNode) {
      current = current.parentNode;
    } else if (current instanceof ShadowRoot) {
      current = current.host;
    } else {
      return false;
    }
  }
  return false;
}

function focusableIndex(items: HTMLElement[], active: HTMLElement | null): number {
  if (!active) {
    return -1;
  }
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!;
    if (item === active || isComposedDescendant(item, active)) {
      return index;
    }
  }
  return -1;
}

/**
 * Traps Tab / Shift+Tab inside an open native dialog, including slotted
 * controls and nested shadow roots.
 */
export function handleDialogTabKey(
  event: KeyboardEvent,
  options: {
    open: boolean;
    dialog: HTMLDialogElement | null;
    ownerDocument: DocumentOrShadowRoot;
  },
): void {
  if (event.key !== 'Tab' || !options.open) {
    return;
  }
  const dialog = options.dialog;
  if (!dialog) {
    return;
  }
  const items = collectDialogFocusable(dialog);
  if (items.length === 0) {
    return;
  }
  const active = deepActiveElement(options.ownerDocument);
  const currentIndex = focusableIndex(items, active);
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
}

/**
 * Shared `<dialog>` lifecycle controller for modal and drawer overlays:
 * syncs `open`/`closedBy`, restores opener focus, traps Tab, guards backdrop
 * clicks, deduplicates Escape `ds-dismiss-attempt`, and dispatches
 * `ds-open`, cancelable `ds-request-close`, and `ds-close`.
 */
export class DialogOverlayController implements ReactiveController {
  readonly #host: DialogOverlayHost;
  #opener: HTMLElement | null = null;
  #returnValue = '';
  #pointerDownOnDialog = false;
  #syncing = false;
  #closeEmitted = false;
  #escapeAttemptEmitted = false;

  constructor(host: DialogOverlayHost) {
    this.#host = host;
    host.addController(this);
  }

  hostConnected(): void {
    this.#host.addEventListener('keydown', this.#onDialogKeyDown);
  }

  hostDisconnected(): void {
    this.#host.removeEventListener('keydown', this.#onDialogKeyDown);
  }

  hostUpdated(): void {
    this.#syncDialog();
  }

  requestClose(
    source: DialogOverlayCloseSource,
    returnValue: string,
    originalEvent: Event,
  ): boolean {
    if (!this.#host.open) {
      return false;
    }
    if (source !== 'api' && !this.#host.dismissible) {
      if (source === 'escape' || source === 'backdrop') {
        this.#emitDismissAttempt(source, originalEvent);
      } else {
        originalEvent.preventDefault();
      }
      return false;
    }

    const event = new CustomEvent<DialogOverlayCloseEventDetail>('ds-request-close', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { source, returnValue },
    });
    this.#host.dispatchEvent(event);
    if (event.defaultPrevented) {
      originalEvent.preventDefault();
      return false;
    }

    this.#returnValue = returnValue;
    const dialog = this.#dialog();
    if (dialog?.open && typeof dialog.close === 'function') {
      dialog.close(returnValue);
    }
    this.#host.open = false;
    this.#emitClose();
    return true;
  }

  onCancel = (event: Event): void => {
    if (!this.#host.dismissible) {
      this.#emitDismissAttempt('escape', event);
      return;
    }
    const allowed = this.requestClose('escape', this.#returnValue, event);
    if (!allowed) {
      event.preventDefault();
    }
  };

  onNativeClose = (): void => {
    const dialog = this.#dialog();
    this.#returnValue = dialog?.returnValue || this.#returnValue;
    if (this.#host.open) {
      this.#syncing = true;
      this.#host.open = false;
      this.#syncing = false;
    }
    this.#emitClose();
  };

  onPointerDown = (event: PointerEvent): void => {
    this.#pointerDownOnDialog = event.target === this.#dialog();
  };

  onClick = (event: MouseEvent): void => {
    const dialog = this.#dialog();
    const clickedDialog = event.target === dialog;
    const startedOnDialog = this.#pointerDownOnDialog;
    this.#pointerDownOnDialog = false;
    if (!clickedDialog || !startedOnDialog) {
      return;
    }
    this.requestClose('backdrop', this.#returnValue, event);
  };

  onCloseButton = (event: MouseEvent): void => {
    event.stopPropagation();
    this.requestClose('close-button', this.#returnValue, event);
  };

  #dialog(): DialogWithClosedBy | null {
    const dialog = this.#host.shadowRoot?.querySelector('dialog');
    return dialog instanceof HTMLDialogElement ? dialog : null;
  }

  #syncDialog(): void {
    const dialog = this.#dialog();
    if (!dialog || this.#syncing) {
      return;
    }

    applyDialogClosedBy(dialog, this.#host.dismissible);

    if (this.#host.open && !dialog.open) {
      if (!this.#host.isConnected || typeof dialog.showModal !== 'function') {
        return;
      }
      this.#opener = deepActiveElement(this.#host.ownerDocument);
      this.#closeEmitted = false;
      dialog.showModal();
      this.#host.dispatchEvent(
        new CustomEvent<void>('ds-open', {
          bubbles: true,
          composed: true,
        }),
      );
      return;
    }

    if (!this.#host.open && dialog.open) {
      if (typeof dialog.close !== 'function') {
        return;
      }
      dialog.close(this.#returnValue);
      this.#emitClose();
    }
  }

  #restoreFocus(): void {
    const opener = this.#opener;
    this.#opener = null;
    if (opener?.isConnected) {
      opener.focus();
    }
  }

  #emitClose(): void {
    if (this.#closeEmitted) {
      return;
    }
    this.#closeEmitted = true;
    const returnValue = this.#returnValue;
    this.#restoreFocus();
    this.#host.dispatchEvent(
      new CustomEvent<DialogOverlayClosedEventDetail>('ds-close', {
        bubbles: true,
        composed: true,
        detail: { returnValue },
      }),
    );
    this.#returnValue = '';
  }

  #emitDismissAttempt(
    source: DialogDismissAttemptSource,
    originalEvent: Event,
  ): void {
    if (!this.#host.open) {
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
    dispatchDismissAttempt(this.#host, source, originalEvent);
  }

  #onDialogKeyDown = (event: KeyboardEvent): void => {
    handleDialogTabKey(event, {
      open: this.#host.open,
      dialog: this.#dialog(),
      ownerDocument: this.#host.ownerDocument,
    });
    if (event.key === 'Escape' && this.#host.open && !this.#host.dismissible) {
      this.#emitDismissAttempt('escape', event);
    }
  };
}
