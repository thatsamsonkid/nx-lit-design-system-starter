import { describe, expect, test } from 'vitest';
import { parseIsoDate } from '../date-picker/date-utils.js';
import {
  calendarYearRange,
  clampCaptionMonth,
  clampMonths,
  getDayDisabledReason,
  getEndpointDisabledReason,
  inclusiveDayCount,
  isRangeLengthAllowed,
  monthOverlapsBounds,
  normalizeDayLimit,
  normalizeDisabledDates,
  normalizeDisabledDaysOfWeek,
  visibleMonthWindows,
} from './calendar-utils.js';

describe('calendar-utils range and disabled math', () => {
  test('counts inclusive civil days', () => {
    const start = parseIsoDate('2024-03-01')!;
    expect(inclusiveDayCount(start, start)).toBe(1);
    expect(inclusiveDayCount(start, parseIsoDate('2024-03-02')!)).toBe(2);
    expect(inclusiveDayCount(parseIsoDate('2024-03-10')!, start)).toBe(10);
  });

  test('enforces min-days and max-days as inclusive counts', () => {
    const start = parseIsoDate('2024-03-01')!;
    expect(isRangeLengthAllowed(start, parseIsoDate('2024-03-01')!, 2, undefined)).toBe(false);
    expect(isRangeLengthAllowed(start, parseIsoDate('2024-03-02')!, 2, undefined)).toBe(true);
    expect(isRangeLengthAllowed(start, parseIsoDate('2024-03-05')!, undefined, 5)).toBe(true);
    expect(isRangeLengthAllowed(start, parseIsoDate('2024-03-06')!, undefined, 5)).toBe(false);
  });

  test('clamps months and optional day limits', () => {
    expect(clampMonths(0)).toBe(1);
    expect(clampMonths(2.8)).toBe(2);
    expect(clampMonths(Number.NaN)).toBe(1);
    expect(normalizeDayLimit(undefined)).toBeUndefined();
    expect(normalizeDayLimit(0)).toBeUndefined();
    expect(normalizeDayLimit(3.2)).toBe(3);
  });

  test('builds consecutive visible month windows', () => {
    expect(visibleMonthWindows(2024, 12, 2)).toEqual([
      { year: 2024, month: 12 },
      { year: 2025, month: 1 },
    ]);
  });

  test('normalizes disabled date and weekday sets once', () => {
    expect([...normalizeDisabledDates(['2024-03-16', 'nope', '2024-03-16'])]).toEqual([
      '2024-03-16',
    ]);
    expect([...normalizeDisabledDaysOfWeek([6, 6, 9, -1])]).toEqual([6]);
  });

  test('marks bounds, blackout dates, weekdays, and predicates as endpoint-disabled', () => {
    const date = parseIsoDate('2024-03-16')!;
    expect(
      getEndpointDisabledReason(date, {
        min: parseIsoDate('2024-03-20'),
        max: null,
      }),
    ).toBe('bounds');
    expect(
      getEndpointDisabledReason(date, {
        min: null,
        max: null,
        disabledDates: ['2024-03-16'],
      }),
    ).toBe('disabled-date');
    expect(
      getEndpointDisabledReason(date, {
        min: null,
        max: null,
        disabledDaysOfWeek: [6],
      }),
    ).toBe('disabled-date');
    expect(
      getEndpointDisabledReason(date, {
        min: null,
        max: null,
        isDateDisabled: (iso) => iso === '2024-03-16',
      }),
    ).toBe('disabled-date');
    expect(
      getEndpointDisabledReason(date, {
        min: null,
        max: null,
        disabledDateSet: new Set(['2024-03-16']),
      }),
    ).toBe('disabled-date');
  });

  test('applies range-limit only while selecting the second endpoint', () => {
    const pendingStart = parseIsoDate('2024-03-10')!;
    expect(
      getDayDisabledReason(parseIsoDate('2024-03-11')!, {
        min: null,
        max: null,
        pendingStart,
        minDays: 3,
        maxDays: undefined,
        rangeSelecting: true,
      }),
    ).toBe('range-limit');
    expect(
      getDayDisabledReason(parseIsoDate('2024-03-12')!, {
        min: null,
        max: null,
        pendingStart,
        minDays: 3,
        maxDays: undefined,
        rangeSelecting: true,
      }),
    ).toBeUndefined();
    expect(
      getDayDisabledReason(parseIsoDate('2024-03-11')!, {
        min: null,
        max: null,
        pendingStart,
        minDays: 3,
        maxDays: undefined,
        rangeSelecting: false,
      }),
    ).toBeUndefined();
  });

  test('builds caption year ranges and clamps months to min/max', () => {
    expect(
      calendarYearRange({
        viewYear: 2024,
        min: parseIsoDate('2020-01-01'),
        max: parseIsoDate('2026-12-31'),
      }),
    ).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026]);
    const unbounded = calendarYearRange({ viewYear: 2024, min: null, max: null });
    expect(unbounded[0]).toBe(1924);
    expect(unbounded.at(-1)).toBe(2034);
    expect(unbounded).toContain(2024);
    expect(
      monthOverlapsBounds(2024, 2, parseIsoDate('2024-03-01'), parseIsoDate('2024-03-31')),
    ).toBe(false);
    expect(
      clampCaptionMonth(2024, 2, parseIsoDate('2024-03-01'), parseIsoDate('2024-03-31')),
    ).toEqual({ year: 2024, month: 3 });
  });
});
