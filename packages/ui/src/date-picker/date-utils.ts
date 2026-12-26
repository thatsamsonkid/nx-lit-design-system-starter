/**
 * Timezone-safe civil-date helpers for `<ds-date-picker>`.
 *
 * All arithmetic uses integer `(year, month, day)` values. ISO strings are
 * parsed with a strict `YYYY-MM-DD` pattern and never passed to
 * `new Date('YYYY-MM-DD')`, which would interpret the value as UTC midnight
 * and shift the civil day in negative-offset timezones.
 */

export interface CivilDate {
  year: number;
  month: number;
  day: number;
}

export interface IsoRange {
  start: CivilDate;
  end: CivilDate;
}

export const DEFAULT_LOCALE = 'en-US';

/** Deterministic SSR fallback month when no value, start, min, or client today is available. */
export const SSR_FALLBACK_DATE: CivilDate = { year: 2000, month: 1, day: 1 };

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_RANGE_PATTERN = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/;

const DAYS_IN_MONTH = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return DAYS_IN_MONTH[month] ?? 0;
}

export function isValidCivilDate(date: CivilDate): boolean {
  if (
    !Number.isInteger(date.year) ||
    !Number.isInteger(date.month) ||
    !Number.isInteger(date.day)
  ) {
    return false;
  }
  if (date.month < 1 || date.month > 12) {
    return false;
  }
  const maxDay = daysInMonth(date.year, date.month);
  return date.day >= 1 && date.day <= maxDay;
}

export function cloneCivilDate(date: CivilDate): CivilDate {
  return { year: date.year, month: date.month, day: date.day };
}

export function compareCivilDates(left: CivilDate, right: CivilDate): number {
  if (left.year !== right.year) {
    return left.year - right.year;
  }
  if (left.month !== right.month) {
    return left.month - right.month;
  }
  return left.day - right.day;
}

export function civilDatesEqual(left: CivilDate, right: CivilDate): boolean {
  return compareCivilDates(left, right) === 0;
}

export function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function formatIsoDate(date: CivilDate): string {
  const year =
    date.year < 0
      ? `-${String(Math.abs(date.year)).padStart(4, '0')}`
      : String(date.year).padStart(4, '0');
  return `${year}-${pad2(date.month)}-${pad2(date.day)}`;
}

export function parseIsoDate(value: string): CivilDate | null {
  const match = ISO_DATE_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  const date: CivilDate = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
  return isValidCivilDate(date) ? date : null;
}

export function formatIsoRange(start: CivilDate, end: CivilDate): string {
  if (compareCivilDates(start, end) <= 0) {
    return `${formatIsoDate(start)}/${formatIsoDate(end)}`;
  }
  return `${formatIsoDate(end)}/${formatIsoDate(start)}`;
}

export function parseIsoRange(value: string): IsoRange | null {
  const match = ISO_RANGE_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  const start = parseIsoDate(match[1] ?? '');
  const end = parseIsoDate(match[2] ?? '');
  if (!start || !end) {
    return null;
  }
  if (compareCivilDates(start, end) <= 0) {
    return { start, end };
  }
  return { start: end, end: start };
}

/**
 * Days since 1970-01-01 using the civil-from-days algorithm.
 * Independent of local timezone and DST.
 */
export function daysFromCivil(year: number, month: number, day: number): number {
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor((shiftedYear >= 0 ? shiftedYear : shiftedYear - 399) / 400);
  const yearOfEra = shiftedYear - era * 400;
  const monthPrime = month + (month > 2 ? -3 : 9);
  const dayOfYear = Math.floor((153 * monthPrime + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

export function civilFromDays(days: number): CivilDate {
  const shifted = days + 719468;
  const era = Math.floor((shifted >= 0 ? shifted : shifted - 146096) / 146097);
  const dayOfEra = shifted - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  let year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthPrime = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthPrime + 2) / 5) + 1;
  const month = monthPrime + (monthPrime < 10 ? 3 : -9);
  year += month <= 2 ? 1 : 0;
  return { year, month, day };
}

export function addDays(date: CivilDate, amount: number): CivilDate {
  return civilFromDays(daysFromCivil(date.year, date.month, date.day) + amount);
}

export function clampDay(year: number, month: number, day: number): CivilDate {
  const maxDay = daysInMonth(year, month);
  return { year, month, day: Math.min(Math.max(day, 1), maxDay) };
}

export function addMonths(date: CivilDate, amount: number): CivilDate {
  const total = date.year * 12 + (date.month - 1) + amount;
  const year = Math.floor(total / 12);
  const month = (total % 12 + 12) % 12 + 1;
  return clampDay(year, month, date.day);
}

export function addYears(date: CivilDate, amount: number): CivilDate {
  return clampDay(date.year + amount, date.month, date.day);
}

/** Sunday = 0 … Saturday = 6. 1970-01-01 was a Thursday. */
export function weekday(date: CivilDate): number {
  const days = daysFromCivil(date.year, date.month, date.day);
  return ((days % 7) + 7 + 4) % 7;
}

export function normalizeFirstDayOfWeek(value: number): number {
  if (!Number.isInteger(value)) {
    return 0;
  }
  return ((value % 7) + 7) % 7;
}

export function startOfWeek(date: CivilDate, firstDayOfWeek: number): CivilDate {
  const first = normalizeFirstDayOfWeek(firstDayOfWeek);
  const offset = (weekday(date) - first + 7) % 7;
  return addDays(date, -offset);
}

export function endOfWeek(date: CivilDate, firstDayOfWeek: number): CivilDate {
  return addDays(startOfWeek(date, firstDayOfWeek), 6);
}

export function weekdayOrder(firstDayOfWeek: number): number[] {
  const first = normalizeFirstDayOfWeek(firstDayOfWeek);
  return Array.from({ length: 7 }, (_, index) => (first + index) % 7);
}

export function buildMonthGrid(
  year: number,
  month: number,
  firstDayOfWeek: number,
): CivilDate[][] {
  const first: CivilDate = { year, month, day: 1 };
  const leading = (weekday(first) - normalizeFirstDayOfWeek(firstDayOfWeek) + 7) % 7;
  let cursor = addDays(first, -leading);
  const weeks: CivilDate[][] = [];
  for (let weekIndex = 0; weekIndex < 6; weekIndex += 1) {
    const week: CivilDate[] = [];
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      week.push(cursor);
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

export function isBefore(date: CivilDate, bound: CivilDate): boolean {
  return compareCivilDates(date, bound) < 0;
}

export function isAfter(date: CivilDate, bound: CivilDate): boolean {
  return compareCivilDates(date, bound) > 0;
}

export function isOutOfBounds(
  date: CivilDate,
  min: CivilDate | null,
  max: CivilDate | null,
): boolean {
  if (min && isBefore(date, min)) {
    return true;
  }
  if (max && isAfter(date, max)) {
    return true;
  }
  return false;
}

export function isDateInRange(
  date: CivilDate,
  start: CivilDate | null,
  end: CivilDate | null,
): boolean {
  if (!start || !end) {
    return false;
  }
  const from = compareCivilDates(start, end) <= 0 ? start : end;
  const to = compareCivilDates(start, end) <= 0 ? end : start;
  return compareCivilDates(date, from) >= 0 && compareCivilDates(date, to) <= 0;
}

const MAX_CACHE_ENTRIES = 64;

function setBounded<K, V>(cache: Map<K, V>, key: K, value: V): V {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) {
      cache.delete(oldest);
    }
  }
  cache.set(key, value);
  return value;
}

const resolvedLocaleCache = new Map<string, string>();
const monthYearFormatters = new Map<string, Intl.DateTimeFormat>();
const dayAriaFormatters = new Map<string, Intl.DateTimeFormat>();
const localeDateFormatters = new Map<string, Intl.DateTimeFormat>();
const weekdayShortCache = new Map<string, readonly string[]>();
const weekdayLongCache = new Map<string, readonly string[]>();
const monthLongCache = new Map<string, readonly string[]>();
const localeDatePatternCache = new Map<string, LocaleDatePattern>();

export function resolveLocale(locale: string): string {
  const trimmed = locale.trim();
  if (trimmed.length === 0) {
    return DEFAULT_LOCALE;
  }
  const cached = resolvedLocaleCache.get(trimmed);
  if (cached !== undefined) {
    return cached;
  }
  let resolved = DEFAULT_LOCALE;
  try {
    const canonical = Intl.getCanonicalLocales(trimmed)[0];
    if (canonical) {
      resolved = canonical;
    }
  } catch {
    resolved = DEFAULT_LOCALE;
  }
  return setBounded(resolvedLocaleCache, trimmed, resolved);
}

function utcDate(date: CivilDate): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day));
}

function getMonthYearFormatter(locale: string): Intl.DateTimeFormat {
  const resolved = resolveLocale(locale);
  const cached = monthYearFormatters.get(resolved);
  if (cached) {
    return cached;
  }
  return setBounded(
    monthYearFormatters,
    resolved,
    new Intl.DateTimeFormat(resolved, {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  );
}

function getDayAriaFormatter(locale: string): Intl.DateTimeFormat {
  const resolved = resolveLocale(locale);
  const cached = dayAriaFormatters.get(resolved);
  if (cached) {
    return cached;
  }
  return setBounded(
    dayAriaFormatters,
    resolved,
    new Intl.DateTimeFormat(resolved, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }),
  );
}

function getWeekdayLabels(
  cache: Map<string, readonly string[]>,
  style: 'short' | 'long',
  locale: string,
): readonly string[] {
  const resolved = resolveLocale(locale);
  const cached = cache.get(resolved);
  if (cached) {
    return cached;
  }
  const formatter = new Intl.DateTimeFormat(resolved, {
    weekday: style,
    timeZone: 'UTC',
  });
  // 2024-01-07 is a Sunday in UTC civil terms.
  const labels = Array.from({ length: 7 }, (_, index) =>
    formatter.format(utcDate({ year: 2024, month: 1, day: 7 + index })),
  );
  return setBounded(cache, resolved, labels);
}

export function formatMonthYear(year: number, month: number, locale: string): string {
  return getMonthYearFormatter(locale).format(utcDate({ year, month, day: 1 }));
}

export function formatWeekdayShort(weekdayIndex: number, locale: string): string {
  const labels = getWeekdayLabels(weekdayShortCache, 'short', locale);
  const normalized = ((Math.trunc(weekdayIndex) % 7) + 7) % 7;
  return labels[normalized]!;
}

export function formatWeekdayLong(weekdayIndex: number, locale: string): string {
  const labels = getWeekdayLabels(weekdayLongCache, 'long', locale);
  const normalized = ((Math.trunc(weekdayIndex) % 7) + 7) % 7;
  return labels[normalized]!;
}

export function formatDayAriaLabel(date: CivilDate, locale: string): string {
  return getDayAriaFormatter(locale).format(utcDate(date));
}

export type LocaleDatePart = 'year' | 'month' | 'day';

export interface LocaleDatePattern {
  order: LocaleDatePart[];
  literals: string[];
}

const RANGE_DISPLAY_SEPARATOR = ' – ';

function localeDateFormatter(locale: string): Intl.DateTimeFormat {
  const resolved = resolveLocale(locale);
  const cached = localeDateFormatters.get(resolved);
  if (cached) {
    return cached;
  }
  return setBounded(
    localeDateFormatters,
    resolved,
    new Intl.DateTimeFormat(resolved, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC',
    }),
  );
}

function stripBidiMarks(value: string): string {
  return value.replace(/[\u200e\u200f\u061c]/g, '');
}

/** Locale date-part order and separators derived from `formatToParts`. */
export function localeDatePattern(locale: string): LocaleDatePattern {
  const resolved = resolveLocale(locale);
  const cached = localeDatePatternCache.get(resolved);
  if (cached) {
    return { order: [...cached.order], literals: [...cached.literals] };
  }
  const parts = localeDateFormatter(resolved).formatToParts(
    utcDate({ year: 2024, month: 1, day: 2 }),
  );
  const order: LocaleDatePart[] = [];
  const literals: string[] = [];
  let pendingLiteral = '';
  for (const part of parts) {
    if (part.type === 'year' || part.type === 'month' || part.type === 'day') {
      if (order.length > 0) {
        literals.push(pendingLiteral);
      }
      order.push(part.type);
      pendingLiteral = '';
      continue;
    }
    if (part.type === 'literal') {
      pendingLiteral += part.value;
    }
  }
  setBounded(localeDatePatternCache, resolved, { order, literals });
  return { order: [...order], literals: [...literals] };
}

/** Formats a civil date with the locale numeric pattern, such as `03/15/2024`. */
export function formatLocaleDate(date: CivilDate, locale: string): string {
  return stripBidiMarks(localeDateFormatter(locale).format(utcDate(date)));
}

/** Formats a committed range for the typed field, keeping ISO values internal. */
export function formatLocaleRange(start: CivilDate, end: CivilDate, locale: string): string {
  const from = compareCivilDates(start, end) <= 0 ? start : end;
  const to = compareCivilDates(start, end) <= 0 ? end : start;
  return `${formatLocaleDate(from, locale)}${RANGE_DISPLAY_SEPARATOR}${formatLocaleDate(to, locale)}`;
}

/** Placeholder hint matching the locale numeric pattern, such as `MM/DD/YYYY`. */
export function localeDatePlaceholder(locale: string): string {
  const pattern = localeDatePattern(locale);
  const tokens: Record<LocaleDatePart, string> = {
    year: 'YYYY',
    month: 'MM',
    day: 'DD',
  };
  return pattern.order
    .map((part, index) => `${tokens[part]}${pattern.literals[index] ?? ''}`)
    .join('');
}

export function localeRangePlaceholder(locale: string): string {
  const single = localeDatePlaceholder(locale);
  return `${single}${RANGE_DISPLAY_SEPARATOR}${single}`;
}

function parseLocaleDateParts(value: string, locale: string): CivilDate | null {
  const numbers = stripBidiMarks(value)
    .trim()
    .match(/\d+/g);
  if (!numbers || numbers.length !== 3) {
    return null;
  }
  const order = localeDatePattern(locale).order;
  if (order.length !== 3) {
    return null;
  }
  const assigned: Partial<Record<LocaleDatePart, number>> = {};
  for (let index = 0; index < 3; index += 1) {
    const part = order[index];
    const raw = numbers[index];
    if (!part || raw === undefined) {
      return null;
    }
    if (part === 'year' && raw.length !== 4) {
      return null;
    }
    assigned[part] = Number(raw);
  }
  const date: CivilDate = {
    year: assigned.year ?? 0,
    month: assigned.month ?? 0,
    day: assigned.day ?? 0,
  };
  return isValidCivilDate(date) ? date : null;
}

/**
 * Parses typed text as ISO `YYYY-MM-DD` first, then as the locale numeric
 * pattern. Impossible civil dates such as February 30 are rejected.
 */
export function parseLocaleDate(value: string, locale: string): CivilDate | null {
  const trimmed = stripBidiMarks(value).trim();
  return parseIsoDate(trimmed) ?? parseLocaleDateParts(trimmed, locale);
}

function splitLocaleRange(value: string): [string, string] | null {
  const separators = [RANGE_DISPLAY_SEPARATOR, ' - ', ' — '];
  for (const separator of separators) {
    const index = value.indexOf(separator);
    if (index <= 0) {
      continue;
    }
    const start = value.slice(0, index).trim();
    const end = value.slice(index + separator.length).trim();
    if (start && end) {
      return [start, end];
    }
  }
  return null;
}

/**
 * Parses a typed range. ISO `YYYY-MM-DD/YYYY-MM-DD` remains a fallback.
 * Locale endpoints may be separated by ` – `, ` - `, or ` — `.
 */
export function parseLocaleRange(value: string, locale: string): IsoRange | null {
  const trimmed = stripBidiMarks(value).trim();
  const iso = parseIsoRange(trimmed);
  if (iso) {
    return iso;
  }
  const parts = splitLocaleRange(trimmed);
  if (!parts) {
    return null;
  }
  const start = parseLocaleDate(parts[0], locale);
  const end = parseLocaleDate(parts[1], locale);
  if (!start || !end) {
    return null;
  }
  if (compareCivilDates(start, end) <= 0) {
    return { start, end };
  }
  return { start: end, end: start };
}

/** Localized long month name for caption dropdowns. */
export function formatMonthLong(month: number, locale: string): string {
  const resolved = resolveLocale(locale);
  let labels = monthLongCache.get(resolved);
  if (!labels) {
    const formatter = new Intl.DateTimeFormat(resolved, {
      month: 'long',
      timeZone: 'UTC',
    });
    labels = setBounded(
      monthLongCache,
      resolved,
      Array.from({ length: 12 }, (_, index) =>
        formatter.format(utcDate({ year: 2024, month: index + 1, day: 1 })),
      ),
    );
  }
  if (Number.isInteger(month) && month >= 1 && month <= 12) {
    return labels[month - 1]!;
  }
  return new Intl.DateTimeFormat(resolved, {
    month: 'long',
    timeZone: 'UTC',
  }).format(utcDate({ year: 2024, month, day: 1 }));
}

/**
 * Local civil "today". Call only from client lifecycle such as `firstUpdated()`.
 * Uses local getters so the civil day matches the user's calendar, not UTC.
 */
export function todayCivilDate(): CivilDate {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

export function seedViewDate(options: {
  value?: string;
  startValue?: string;
  min?: string;
  today?: CivilDate | null;
}): CivilDate {
  return (
    parseIsoDate(options.value ?? '') ??
    parseIsoDate(options.startValue ?? '') ??
    parseIsoDate(options.min ?? '') ??
    options.today ??
    SSR_FALLBACK_DATE
  );
}
