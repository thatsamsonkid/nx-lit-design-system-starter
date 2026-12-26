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
