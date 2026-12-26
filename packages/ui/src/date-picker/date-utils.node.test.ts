import { describe, expect, test } from 'vitest';
import {
  addDays,
  addMonths,
  addYears,
  buildMonthGrid,
  civilFromDays,
  compareCivilDates,
  daysFromCivil,
  daysInMonth,
  endOfWeek,
  formatDayAriaLabel,
  formatIsoDate,
  formatIsoRange,
  formatLocaleDate,
  formatLocaleRange,
  formatMonthLong,
  formatMonthYear,
  formatWeekdayLong,
  formatWeekdayShort,
  isLeapYear,
  isOutOfBounds,
  localeDatePattern,
  localeDatePlaceholder,
  parseIsoDate,
  parseIsoRange,
  parseLocaleDate,
  parseLocaleRange,
  resolveLocale,
  seedViewDate,
  SSR_FALLBACK_DATE,
  startOfWeek,
  weekday,
  weekdayOrder,
} from './date-utils.js';

describe('date-utils civil calendar math', () => {
  test('identifies leap years including century rules', () => {
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2023)).toBe(false);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
  });

  test('parses and formats strict YYYY-MM-DD without UTC shifts', () => {
    expect(parseIsoDate('2024-01-01')).toEqual({ year: 2024, month: 1, day: 1 });
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(formatIsoDate({ year: 2024, month: 1, day: 1 })).toBe('2024-01-01');
    expect(formatIsoDate(parseIsoDate('1999-12-31')!)).toBe('1999-12-31');

    const utcParsed = new Date('2024-01-01');
    const localDay = utcParsed.getDate();
    const civil = parseIsoDate('2024-01-01');
    expect(civil?.day).toBe(1);
    expect(civil?.month).toBe(1);
    // Native UTC parsing can land on the previous local day; civil parsing must not.
    if (utcParsed.getUTCFullYear() === 2024 && localDay !== 1) {
      expect(civil?.day).not.toBe(localDay);
    }
  });

  test('rejects invalid ISO strings and impossible civil dates', () => {
    expect(parseIsoDate('')).toBeNull();
    expect(parseIsoDate('2024-1-01')).toBeNull();
    expect(parseIsoDate('2024-01-1')).toBeNull();
    expect(parseIsoDate('24-01-01')).toBeNull();
    expect(parseIsoDate('2024/01/01')).toBeNull();
    expect(parseIsoDate('2024-13-01')).toBeNull();
    expect(parseIsoDate('2024-00-10')).toBeNull();
    expect(parseIsoDate('2023-02-29')).toBeNull();
    expect(parseIsoDate('1900-02-29')).toBeNull();
    expect(parseIsoDate('2000-02-29')).toEqual({ year: 2000, month: 2, day: 29 });
    expect(parseIsoDate('2024-04-31')).toBeNull();
    expect(parseIsoDate('2024-01-01T00:00:00Z')).toBeNull();
  });

  test('rolls months and years across boundaries', () => {
    expect(addDays({ year: 2024, month: 1, day: 31 }, 1)).toEqual({
      year: 2024,
      month: 2,
      day: 1,
    });
    expect(addDays({ year: 2024, month: 3, day: 1 }, -1)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(addDays({ year: 2023, month: 3, day: 1 }, -1)).toEqual({
      year: 2023,
      month: 2,
      day: 28,
    });
    expect(addDays({ year: 2024, month: 12, day: 31 }, 1)).toEqual({
      year: 2025,
      month: 1,
      day: 1,
    });
    expect(addDays({ year: 2024, month: 1, day: 1 }, -1)).toEqual({
      year: 2023,
      month: 12,
      day: 31,
    });
    expect(addMonths({ year: 2024, month: 1, day: 31 }, 1)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(addMonths({ year: 2023, month: 1, day: 31 }, 1)).toEqual({
      year: 2023,
      month: 2,
      day: 28,
    });
    expect(addMonths({ year: 2024, month: 12, day: 15 }, 1)).toEqual({
      year: 2025,
      month: 1,
      day: 15,
    });
    expect(addYears({ year: 2024, month: 2, day: 29 }, 1)).toEqual({
      year: 2025,
      month: 2,
      day: 28,
    });
    expect(addYears({ year: 2024, month: 2, day: 29 }, 4)).toEqual({
      year: 2028,
      month: 2,
      day: 29,
    });
  });

  test('round-trips civil days through the epoch helpers', () => {
    const samples = [
      { year: 1900, month: 1, day: 1 },
      { year: 1900, month: 2, day: 28 },
      { year: 2000, month: 2, day: 29 },
      { year: 2024, month: 2, day: 29 },
      { year: 2024, month: 12, day: 31 },
      { year: 1970, month: 1, day: 1 },
    ];
    for (const sample of samples) {
      expect(civilFromDays(daysFromCivil(sample.year, sample.month, sample.day))).toEqual(
        sample,
      );
    }
  });

  test('computes weekdays and firstDayOfWeek offsets', () => {
    expect(weekday({ year: 1970, month: 1, day: 1 })).toBe(4);
    expect(weekday({ year: 2024, month: 3, day: 15 })).toBe(5);
    expect(weekday({ year: 2000, month: 1, day: 1 })).toBe(6);
    expect(weekday({ year: 1900, month: 1, day: 1 })).toBe(1);

    expect(weekdayOrder(0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(weekdayOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);

    const marchFirst = { year: 2024, month: 3, day: 1 };
    expect(weekday(marchFirst)).toBe(5);

    const sundayGrid = buildMonthGrid(2024, 3, 0);
    expect(sundayGrid).toHaveLength(6);
    expect(sundayGrid[0]?.[0]).toEqual({ year: 2024, month: 2, day: 25 });
    expect(sundayGrid[0]?.[5]).toEqual({ year: 2024, month: 3, day: 1 });

    const mondayGrid = buildMonthGrid(2024, 3, 1);
    expect(mondayGrid[0]?.[0]).toEqual({ year: 2024, month: 2, day: 26 });
    expect(mondayGrid[0]?.[4]).toEqual({ year: 2024, month: 3, day: 1 });

    const midweek = { year: 2024, month: 3, day: 15 };
    expect(startOfWeek(midweek, 0)).toEqual({ year: 2024, month: 3, day: 10 });
    expect(endOfWeek(midweek, 0)).toEqual({ year: 2024, month: 3, day: 16 });
    expect(startOfWeek(midweek, 1)).toEqual({ year: 2024, month: 3, day: 11 });
    expect(endOfWeek(midweek, 1)).toEqual({ year: 2024, month: 3, day: 17 });
  });

  test('compares dates and applies min/max bounds', () => {
    const min = parseIsoDate('2024-03-10');
    const max = parseIsoDate('2024-03-20');
    expect(min).not.toBeNull();
    expect(max).not.toBeNull();
    expect(compareCivilDates({ year: 2024, month: 3, day: 9 }, min!)).toBeLessThan(0);
    expect(isOutOfBounds({ year: 2024, month: 3, day: 9 }, min, max)).toBe(true);
    expect(isOutOfBounds({ year: 2024, month: 3, day: 10 }, min, max)).toBe(false);
    expect(isOutOfBounds({ year: 2024, month: 3, day: 20 }, min, max)).toBe(false);
    expect(isOutOfBounds({ year: 2024, month: 3, day: 21 }, min, max)).toBe(true);
    expect(isOutOfBounds({ year: 2024, month: 3, day: 15 }, null, null)).toBe(false);
  });

  test('parses and formats ISO ranges with auto-swap', () => {
    expect(parseIsoRange('2024-03-20/2024-03-10')).toEqual({
      start: { year: 2024, month: 3, day: 10 },
      end: { year: 2024, month: 3, day: 20 },
    });
    expect(formatIsoRange(
      { year: 2024, month: 3, day: 20 },
      { year: 2024, month: 3, day: 10 },
    )).toBe('2024-03-10/2024-03-20');
    expect(parseIsoRange('2024-03-10')).toBeNull();
    expect(parseIsoRange('2024-03-10/2024-02-30')).toBeNull();
  });

  test('formats and parses locale numeric dates with an ISO fallback', () => {
    const march = { year: 2024, month: 3, day: 15 };
    expect(formatLocaleDate(march, 'en-US')).toBe('03/15/2024');
    expect(formatLocaleDate(march, 'de-DE')).toBe('15.03.2024');
    expect(localeDatePlaceholder('en-US')).toBe('MM/DD/YYYY');
    expect(localeDatePlaceholder('de-DE')).toBe('DD.MM.YYYY');
    expect(parseLocaleDate('03/15/2024', 'en-US')).toEqual(march);
    expect(parseLocaleDate('15.03.2024', 'de-DE')).toEqual(march);
    expect(parseLocaleDate('2024-03-15', 'de-DE')).toEqual(march);
    expect(parseLocaleDate('02/30/2024', 'en-US')).toBeNull();
    expect(parseLocaleDate('30.02.2024', 'de-DE')).toBeNull();
    expect(formatLocaleRange(march, { year: 2024, month: 3, day: 20 }, 'en-US')).toBe(
      '03/15/2024 – 03/20/2024',
    );
    expect(parseLocaleRange('03/20/2024 – 03/15/2024', 'en-US')).toEqual({
      start: march,
      end: { year: 2024, month: 3, day: 20 },
    });
    expect(parseLocaleRange('2024-03-15/2024-03-20', 'de-DE')).toEqual({
      start: march,
      end: { year: 2024, month: 3, day: 20 },
    });
    expect(formatMonthLong(3, 'en-US')).toBe('March');
    expect(formatMonthLong(3, 'de-DE')).toBe('März');
  });

  test('seeds a deterministic SSR fallback month', () => {
    expect(seedViewDate({})).toEqual(SSR_FALLBACK_DATE);
    expect(seedViewDate({ value: '2024-06-15' })).toEqual({
      year: 2024,
      month: 6,
      day: 15,
    });
    expect(seedViewDate({ startValue: '2024-07-01' })).toEqual({
      year: 2024,
      month: 7,
      day: 1,
    });
    expect(seedViewDate({ min: '2024-08-01' })).toEqual({
      year: 2024,
      month: 8,
      day: 1,
    });
  });

  test('caches locale formatting cleanly and protects cached patterns from mutation', () => {
    expect(resolveLocale('en_INVALID')).toBe('en-US');
    expect(resolveLocale('en-us')).toBe('en-US');
    expect(formatMonthYear(2024, 3, 'en-US')).toBe('March 2024');
    expect(formatDayAriaLabel({ year: 2024, month: 3, day: 15 }, 'en-US')).toContain('March 15, 2024');
    expect(formatWeekdayShort(0, 'en-US')).toBe('Sun');
    expect(formatWeekdayShort(7, 'en-US')).toBe('Sun');
    expect(formatWeekdayLong(1, 'en-US')).toBe('Monday');

    const firstPattern = localeDatePattern('en-US');
    firstPattern.order.reverse();
    firstPattern.literals.push('mutated');
    const secondPattern = localeDatePattern('en-US');
    expect(secondPattern.order).toEqual(['month', 'day', 'year']);
    expect(secondPattern.literals).toEqual(['/', '/']);
  });
});
