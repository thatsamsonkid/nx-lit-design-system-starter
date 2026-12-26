/**
 * Shared native `<dialog>` overlay helpers for modal and drawer primitives.
 * Excluded from CEM via `src/internal/**`.
 */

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
 * Applies the `closedBy` hint used by native dialog light-dismiss.
 */
export function applyDialogClosedBy(dialog: DialogWithClosedBy, dismissible: boolean): void {
  if (!('closedBy' in dialog)) {
    return;
  }
  dialog.closedBy = dismissible ? 'any' : 'none';
  dialog.setAttribute('closedby', dismissible ? 'any' : 'none');
}

/**
 * Collects tabbable elements inside a dialog, including slotted and nested
 * shadow-root controls.
 */
export function collectDialogFocusable(dialog: HTMLDialogElement): HTMLElement[] {
  const items: HTMLElement[] = [];
  collectFocusable(dialog, items);
  return items;
}

function collectFocusable(root: ParentNode, items: HTMLElement[]): void {
  for (const child of Array.from(root.children)) {
    visitFocusable(child, items);
  }
}

function visitFocusable(node: Element, items: HTMLElement[]): void {
  if (node instanceof HTMLSlotElement) {
    for (const assigned of node.assignedElements({ flatten: true })) {
      visitFocusable(assigned, items);
    }
    return;
  }
  if (!(node instanceof HTMLElement) || node.hasAttribute('hidden') || isDisabledElement(node)) {
    return;
  }
  if (isTabStop(node)) {
    items.push(node);
    return;
  }
  if (node.shadowRoot) {
    collectFocusable(node.shadowRoot, items);
  }
  collectFocusable(node, items);
}

function isDisabledElement(element: HTMLElement): boolean {
  return (
    element.hasAttribute('disabled') ||
    element.getAttribute('aria-disabled') === 'true' ||
    ('disabled' in element && Boolean((element as HTMLButtonElement).disabled))
  );
}

function isTabStop(element: HTMLElement): boolean {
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

function focusableIndex(items: HTMLElement[], active: HTMLElement | null): number {
  if (!active) {
    return -1;
  }
  return items.findIndex(
    (item) =>
      item === active || item.contains(active) || Boolean(item.shadowRoot?.contains(active)),
  );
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
