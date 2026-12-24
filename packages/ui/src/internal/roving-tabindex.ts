export interface RovingItem {
  disabled: boolean;
}

/**
 * Index of the item that should be in the tab order.
 * Prefers the selected enabled item, otherwise the first enabled item.
 * Returns `-1` when every item is disabled or the list is empty.
 */
export function getTabStopIndex(
  items: readonly RovingItem[],
  selectedIndex: number,
): number {
  if (
    selectedIndex >= 0 &&
    selectedIndex < items.length &&
    items[selectedIndex] &&
    !items[selectedIndex].disabled
  ) {
    return selectedIndex;
  }
  return items.findIndex((item) => !item.disabled);
}

/**
 * Next enabled index in `direction` (`1` or `-1`), wrapping around the list.
 * Returns `-1` when every item is disabled or the list is empty.
 */
export function getNextEnabledIndex(
  items: readonly RovingItem[],
  currentIndex: number,
  direction: 1 | -1,
): number {
  const count = items.length;
  if (count === 0) {
    return -1;
  }

  const start = currentIndex >= 0 && currentIndex < count ? currentIndex : 0;
  let index = start;
  for (let step = 0; step < count; step += 1) {
    index = (index + direction + count) % count;
    if (items[index] && !items[index].disabled) {
      return index;
    }
  }
  return -1;
}

/** `0` for the current tab stop, otherwise `-1`. */
export function tabindexFor(itemIndex: number, tabStopIndex: number): 0 | -1 {
  return itemIndex === tabStopIndex ? 0 : -1;
}
