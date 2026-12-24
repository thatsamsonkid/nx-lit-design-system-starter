/**
 * Pure helpers for `<ds-pagination>` page counts, clamping, and ellipsis
 * ranges. Kept free of DOM APIs so Node tests can cover the math.
 */

export type DsPaginationItem =
  | { type: 'page'; page: number }
  | { type: 'ellipsis'; key: 'start' | 'end' };

export interface DsPaginationRangeOptions {
  page: number;
  totalPages: number;
  siblingCount: number;
  boundaryCount: number;
}

function toInteger(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.trunc(value);
}

function range(start: number, end: number): number[] {
  const items: number[] = [];
  for (let index = start; index <= end; index += 1) {
    items.push(index);
  }
  return items;
}

/**
 * Effective page count.
 *
 * When `totalItems` is a finite number `>= 0`, pages are derived as
 * `Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)))`.
 * Otherwise the explicit `totalPages` value is used, floored at `1`.
 */
export function getEffectiveTotalPages(
  totalPages: number,
  totalItems: number | undefined,
  pageSize: number,
): number {
  const size = Math.max(1, toInteger(pageSize, 20));
  if (totalItems !== undefined && Number.isFinite(totalItems) && totalItems >= 0) {
    return Math.max(1, Math.ceil(totalItems / size));
  }
  return Math.max(1, toInteger(totalPages, 1));
}

/** Clamp a 1-indexed page into `[1, totalPages]` without throwing. */
export function clampPage(page: number, totalPages: number): number {
  const total = Math.max(1, toInteger(totalPages, 1));
  const next = toInteger(page, 1);
  return Math.min(total, Math.max(1, next));
}

export function normalizeCount(value: number, fallback: number): number {
  return Math.max(0, toInteger(value, fallback));
}

function fillSinglePageGaps(pages: number[]): number[] {
  const filled: number[] = [];
  for (const value of pages) {
    const previous = filled[filled.length - 1];
    if (previous !== undefined && value - previous === 2) {
      filled.push(previous + 1);
    }
    filled.push(value);
  }
  return filled;
}

/**
 * Build the visible page / ellipsis sequence.
 *
 * The sequence matches the common sibling + boundary pattern: pinned pages at
 * the start and end, a sliding range around `page`, and ellipsis markers
 * when a gap remains. `boundaryCount === 0` still keeps the active page and
 * any edge page reached by the sibling range.
 */
export function getPaginationItems(
  options: DsPaginationRangeOptions,
): DsPaginationItem[] {
  const totalPages = Math.max(1, toInteger(options.totalPages, 1));
  const page = clampPage(options.page, totalPages);
  const siblingCount = normalizeCount(options.siblingCount, 1);
  const boundaryCount = normalizeCount(options.boundaryCount, 1);

  const startPages = range(1, Math.min(boundaryCount, totalPages));
  const endPages =
    boundaryCount > 0
      ? range(Math.max(totalPages - boundaryCount + 1, boundaryCount + 1), totalPages)
      : [];

  const leftBound = boundaryCount > 0 ? boundaryCount + 2 : 1;
  const rightBound =
    boundaryCount > 0 && endPages.length > 0 ? (endPages[0] ?? totalPages) - 2 : totalPages;

  const siblingsStart = Math.max(
    Math.min(page - siblingCount, totalPages - boundaryCount - siblingCount * 2 - 1),
    leftBound,
  );
  const siblingsEnd = Math.min(
    Math.max(page + siblingCount, boundaryCount + siblingCount * 2 + 2),
    rightBound,
  );

  const visible = new Set<number>([page, ...startPages, ...endPages]);
  const rangeStart = Math.max(1, Math.min(siblingsStart, totalPages));
  const rangeEnd = Math.min(totalPages, Math.max(siblingsEnd, 1));
  if (rangeStart <= rangeEnd) {
    for (const value of range(rangeStart, rangeEnd)) {
      visible.add(value);
    }
  }

  if (boundaryCount > 0) {
    if (siblingsStart <= boundaryCount + 2 && boundaryCount + 1 <= totalPages) {
      visible.add(boundaryCount + 1);
    }
    if (siblingsEnd >= totalPages - boundaryCount - 1 && totalPages - boundaryCount >= 1) {
      visible.add(totalPages - boundaryCount);
    }
  }

  const pages = fillSinglePageGaps([...visible].sort((left, right) => left - right));
  const items: DsPaginationItem[] = [];
  let ellipsisCount = 0;

  for (const [index, value] of pages.entries()) {
    const previous = pages[index - 1];
    if (previous !== undefined && value - previous > 1) {
      items.push({ type: 'ellipsis', key: ellipsisCount === 0 ? 'start' : 'end' });
      ellipsisCount += 1;
    }
    items.push({ type: 'page', page: value });
  }

  return items;
}

/** Visible page numbers only, in render order. */
export function getVisiblePages(options: DsPaginationRangeOptions): number[] {
  return getPaginationItems(options)
    .filter((item): item is { type: 'page'; page: number } => item.type === 'page')
    .map((item) => item.page);
}
