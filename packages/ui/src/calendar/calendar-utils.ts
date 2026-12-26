/**
 * Calendar selection, disabled-date, and range-limit helpers.
 * Civil-date arithmetic comes from the timezone-safe date-picker utilities.
 */

import {
  compareCivilDates,
  daysFromCivil,
  daysInMonth,
  formatIsoDate,
  isOutOfBounds,
  parseIsoDate,
  weekday,
  type CivilDate,
} from '../date-picker/date-utils.js';

export type DsCalendarDisabledReason = 'bounds' | 'disabled-date' | 'range-limit';

export interface CalendarDisableOptions {
  min: CivilDate | null;
  max: CivilDate | null;
  disabledDates?: readonly string[];
  disabledDaysOfWeek?: readonly number[];
  isDateDisabled?: (isoDate: string) => boolean;
  disabledDateSet?: ReadonlySet<string>;
  disabledWeekdaySet?: ReadonlySet<number>;
}

/** Inclusive civil-day count. Same day = 1; consecutive days = 2. */
export function inclusiveDayCount(start: CivilDate, end: CivilDate): number {
  const from = compareCivilDates(start, end) <= 0 ? start : end;
  const to = compareCivilDates(start, end) <= 0 ? end : start;
  return daysFromCivil(to.year, to.month, to.day) - daysFromCivil(from.year, from.month, from.day) + 1;
}

const MAX_MONTHS = 12;

export function clampMonths(value: number): number {
  if (!Number.isFinite(value)) {
    return 1;
  }
  return Math.min(MAX_MONTHS, Math.max(1, Math.floor(value)));
}

export function normalizeDayLimit(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) {
    return undefined;
  }
  const parsed = Math.floor(value);
  return parsed >= 1 ? parsed : undefined;
}

export function isRangeLengthAllowed(
  start: CivilDate,
  end: CivilDate,
  minDays: number | undefined,
  maxDays: number | undefined,
): boolean {
  const count = inclusiveDayCount(start, end);
  if (minDays !== undefined && count < minDays) {
    return false;
  }
  if (maxDays !== undefined && count > maxDays) {
    return false;
  }
  return true;
}

export function visibleMonthWindows(
  year: number,
  month: number,
  months: number,
): Array<{ year: number; month: number }> {
  const count = clampMonths(months);
  const windows: Array<{ year: number; month: number }> = [];
  let cursorYear = year;
  let cursorMonth = month;
  for (let index = 0; index < count; index += 1) {
    windows.push({ year: cursorYear, month: cursorMonth });
    cursorMonth += 1;
    if (cursorMonth > 12) {
      cursorMonth = 1;
      cursorYear += 1;
    }
  }
  return windows;
}

export function monthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

export function isDateInVisibleMonths(
  date: CivilDate,
  year: number,
  month: number,
  months: number,
): boolean {
  const start = monthIndex(year, month);
  const end = start + clampMonths(months) - 1;
  const current = monthIndex(date.year, date.month);
  return current >= start && current <= end;
}

export function normalizeDisabledDates(
  disabledDates: readonly string[] | undefined,
): Set<string> {
  const values = new Set<string>();
  for (const value of disabledDates ?? []) {
    const parsed = parseIsoDate(value);
    if (parsed) {
      values.add(formatIsoDate(parsed));
    }
  }
  return values;
}

export function normalizeDisabledDaysOfWeek(
  disabledDaysOfWeek: readonly number[] | undefined,
): Set<number> {
  const values = new Set<number>();
  for (const value of disabledDaysOfWeek ?? []) {
    if (Number.isInteger(value) && value >= 0 && value <= 6) {
      values.add(value);
    }
  }
  return values;
}

/**
 * Why a date cannot be chosen as a start, end, or single value.
 * Blackout dates may still sit inside a committed range.
 */
export function getEndpointDisabledReason(
  date: CivilDate,
  options: CalendarDisableOptions,
): DsCalendarDisabledReason | undefined {
  if (isOutOfBounds(date, options.min, options.max)) {
    return 'bounds';
  }
  const iso = formatIsoDate(date);
  const disabledDates = options.disabledDateSet ?? normalizeDisabledDates(options.disabledDates);
  if (disabledDates.has(iso)) {
    return 'disabled-date';
  }
  const disabledWeekdays =
    options.disabledWeekdaySet ?? normalizeDisabledDaysOfWeek(options.disabledDaysOfWeek);
  if (disabledWeekdays.has(weekday(date))) {
    return 'disabled-date';
  }
  if (options.isDateDisabled?.(iso)) {
    return 'disabled-date';
  }
  return undefined;
}

export function getRangeLimitReason(
  date: CivilDate,
  pendingStart: CivilDate | null,
  minDays: number | undefined,
  maxDays: number | undefined,
): DsCalendarDisabledReason | undefined {
  if (!pendingStart) {
    return undefined;
  }
  if (!isRangeLengthAllowed(pendingStart, date, minDays, maxDays)) {
    return 'range-limit';
  }
  return undefined;
}

const UNBOUNDED_YEARS_BEFORE = 100;
const UNBOUNDED_YEARS_AFTER = 10;

/** True when any civil day in the month sits inside optional min/max bounds. */
export function monthOverlapsBounds(
  year: number,
  month: number,
  min: CivilDate | null,
  max: CivilDate | null,
): boolean {
  const start: CivilDate = { year, month, day: 1 };
  const end: CivilDate = { year, month, day: daysInMonth(year, month) };
  if (min && compareCivilDates(end, min) < 0) {
    return false;
  }
  if (max && compareCivilDates(start, max) > 0) {
    return false;
  }
  return true;
}

/**
 * Years offered by caption dropdowns. `min` / `max` bound the list when set;
 * otherwise the range is 100 years before and 10 years after the view year.
 * The active view year is always included.
 */
export function calendarYearRange(options: {
  viewYear: number;
  min: CivilDate | null;
  max: CivilDate | null;
}): number[] {
  let start = options.min?.year ?? options.viewYear - UNBOUNDED_YEARS_BEFORE;
  let end = options.max?.year ?? options.viewYear + UNBOUNDED_YEARS_AFTER;
  if (options.min) {
    start = Math.max(start, options.min.year);
  }
  if (options.max) {
    end = Math.min(end, options.max.year);
  }
  if (start > end) {
    return [options.viewYear];
  }
  const years: number[] = [];
  for (let year = start; year <= end; year += 1) {
    years.push(year);
  }
  if (options.viewYear < start) {
    years.unshift(options.viewYear);
  } else if (options.viewYear > end) {
    years.push(options.viewYear);
  }
  return years;
}

/** Clamps a requested caption month so it still overlaps min/max when possible. */
export function clampCaptionMonth(
  year: number,
  month: number,
  min: CivilDate | null,
  max: CivilDate | null,
): { year: number; month: number } {
  if (monthOverlapsBounds(year, month, min, max)) {
    return { year, month };
  }
  if (min && compareCivilDates({ year, month, day: daysInMonth(year, month) }, min) < 0) {
    return { year: min.year, month: min.month };
  }
  if (max && compareCivilDates({ year, month, day: 1 }, max) > 0) {
    return { year: max.year, month: max.month };
  }
  return { year, month };
}

export function getDayDisabledReason(
  date: CivilDate,
  options: CalendarDisableOptions & {
    pendingStart: CivilDate | null;
    minDays: number | undefined;
    maxDays: number | undefined;
    rangeSelecting: boolean;
  },
): DsCalendarDisabledReason | undefined {
  const endpoint = getEndpointDisabledReason(date, options);
  if (endpoint) {
    return endpoint;
  }
  if (options.rangeSelecting) {
    return getRangeLimitReason(date, options.pendingStart, options.minDays, options.maxDays);
  }
  return undefined;
}
