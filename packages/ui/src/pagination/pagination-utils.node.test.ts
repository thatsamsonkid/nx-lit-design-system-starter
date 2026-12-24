import { describe, expect, test } from 'vitest';
import {
  clampPage,
  getEffectiveTotalPages,
  getPaginationItems,
  getVisiblePages,
} from './pagination-utils.js';

function labels(
  page: number,
  totalPages: number,
  siblingCount = 1,
  boundaryCount = 1,
): string[] {
  return getPaginationItems({ page, totalPages, siblingCount, boundaryCount }).map(
    (item) => (item.type === 'page' ? String(item.page) : '…'),
  );
}

describe('pagination-utils', () => {
  test('derives page count from totalItems and pageSize', () => {
    expect(getEffectiveTotalPages(9, 120, 20)).toBe(6);
    expect(getEffectiveTotalPages(9, 0, 20)).toBe(1);
    expect(getEffectiveTotalPages(9, 1, 20)).toBe(1);
    expect(getEffectiveTotalPages(4, undefined, 20)).toBe(4);
    expect(getEffectiveTotalPages(0, undefined, 20)).toBe(1);
    expect(getEffectiveTotalPages(3, 10, 0)).toBe(10);
  });

  test('clamps out-of-range pages without throwing', () => {
    expect(clampPage(0, 5)).toBe(1);
    expect(clampPage(9, 5)).toBe(5);
    expect(clampPage(Number.NaN, 5)).toBe(1);
    expect(clampPage(2.8, 5)).toBe(2);
  });

  test('windows small, start, middle, and end ranges', () => {
    expect(labels(1, 1)).toEqual(['1']);
    expect(labels(3, 5)).toEqual(['1', '2', '3', '4', '5']);
    expect(labels(1, 10)).toEqual(['1', '2', '3', '4', '5', '…', '10']);
    expect(labels(5, 10)).toEqual(['1', '…', '4', '5', '6', '…', '10']);
    expect(labels(10, 10)).toEqual(['1', '…', '6', '7', '8', '9', '10']);
  });

  test('honors custom siblingCount and boundaryCount', () => {
    expect(labels(10, 20, 2, 1)).toEqual([
      '1',
      '…',
      '8',
      '9',
      '10',
      '11',
      '12',
      '…',
      '20',
    ]);
    expect(labels(10, 20, 1, 2)).toEqual([
      '1',
      '2',
      '…',
      '9',
      '10',
      '11',
      '…',
      '19',
      '20',
    ]);
    expect(getVisiblePages({ page: 5, totalPages: 10, siblingCount: 1, boundaryCount: 1 })).toEqual(
      [1, 4, 5, 6, 10],
    );
  });

  test('keeps edge pages when boundaryCount is 0', () => {
    expect(labels(1, 1, 0, 0)).toEqual(['1']);
    expect(labels(2, 2, 0, 0)).toEqual(['1', '2']);
    expect(labels(10, 10, 1, 0)).toEqual(['7', '8', '9', '10']);
  });

  test('satisfies windowing invariants across page, sibling, and boundary combinations', () => {
    for (let totalPages = 1; totalPages <= 15; totalPages += 1) {
      for (const siblingCount of [0, 1, 2]) {
        for (const boundaryCount of [0, 1, 2]) {
          for (let page = 1; page <= totalPages; page += 1) {
            const items = getPaginationItems({
              page,
              totalPages,
              siblingCount,
              boundaryCount,
            });
            const pages = items
              .filter((item): item is { type: 'page'; page: number } => item.type === 'page')
              .map((item) => item.page);

            expect(pages.length).toBeGreaterThan(0);
            expect(pages).toContain(page);
            expect(pages.every((value) => value >= 1 && value <= totalPages)).toBe(true);
            for (let index = 1; index < pages.length; index += 1) {
              expect(pages[index]).toBeGreaterThan(pages[index - 1] ?? 0);
            }

            for (let index = 1; index < items.length; index += 1) {
              expect(
                items[index]?.type === 'ellipsis' && items[index - 1]?.type === 'ellipsis',
              ).toBe(false);
            }

            for (const [index, item] of items.entries()) {
              if (item.type !== 'ellipsis') {
                continue;
              }
              const previous = [...items.slice(0, index)]
                .reverse()
                .find((entry) => entry.type === 'page');
              const next = items.slice(index + 1).find((entry) => entry.type === 'page');
              expect(previous?.type).toBe('page');
              expect(next?.type).toBe('page');
              if (previous?.type === 'page' && next?.type === 'page') {
                expect(next.page - previous.page).toBeGreaterThan(2);
              }
            }

            if (boundaryCount === 0) {
              const windowStart = Math.max(1, page - siblingCount);
              const windowEnd = Math.min(totalPages, page + siblingCount);
              for (let value = windowStart; value <= windowEnd; value += 1) {
                expect(pages).toContain(value);
              }
            }
          }
        }
      }
    }
  });
});
