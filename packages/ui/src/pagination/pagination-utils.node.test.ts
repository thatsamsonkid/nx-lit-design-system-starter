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
});
