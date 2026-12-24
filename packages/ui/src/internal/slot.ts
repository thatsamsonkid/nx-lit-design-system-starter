/**
 * Returns whether a slot has assigned text or element content.
 * Used by form-control slotchange handlers; excluded from CEM via `src/internal/**`.
 */
export function slotHasContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return Boolean(node.textContent?.trim());
    }
    return true;
  });
}
