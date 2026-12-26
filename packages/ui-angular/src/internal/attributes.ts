import { booleanAttribute } from '@angular/core';

/**
 * Coerces an optional Angular boolean input without treating an omitted
 * binding as `false`. `undefined` and `null` stay `undefined` so directives
 * can skip host writes and leave static HTML attributes intact.
 */
export function optionalBooleanAttribute(
  value: unknown,
): boolean | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  return booleanAttribute(value);
}

/**
 * Coerces optional numeric inputs, including static HTML attributes such as
 * `min="0"`. Omitted values stay `undefined`.
 */
export function optionalNumberAttribute(
  value: unknown,
): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Accepts Signal Forms `RegExp[]` or a static HTML `pattern` string.
 * Omitted values stay `undefined`. Invalid regex strings also stay
 * `undefined` so template setup does not throw; native `<input pattern>`
 * ignores those values instead of crashing.
 */
export function optionalPatternAttribute(
  value: unknown,
): readonly RegExp[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (Array.isArray(value)) {
    return value as readonly RegExp[];
  }
  if (typeof value === 'string') {
    if (value.length === 0) {
      return [];
    }
    try {
      return [new RegExp(value)];
    } catch (error) {
      if (error instanceof SyntaxError) {
        return undefined;
      }
      throw error;
    }
  }
  return undefined;
}

/** Reads a FormUiControl boolean input that may be unbound at runtime. */
export function readFormUiBoolean(value: boolean): boolean | undefined {
  return value as boolean | undefined;
}

/** Reads a FormUiControl pattern input that may be unbound at runtime. */
export function readFormUiPattern(
  value: readonly RegExp[] | string | undefined,
): readonly RegExp[] | undefined {
  return optionalPatternAttribute(value);
}

/** Reads a FormUiControl errors input that may be unbound at runtime. */
export function readFormUiErrors(
  value: readonly FormUiError[] | undefined,
): readonly FormUiError[] | undefined {
  return Array.isArray(value) ? value : undefined;
}

/** Writes a boolean host property only when the Angular input is defined. */
export function applyOptionalBoolean(
  value: boolean | undefined,
  write: (next: boolean) => void,
): void {
  if (value !== undefined) {
    write(value);
  }
}

/** Writes a host property only when the Angular input is defined. */
export function applyOptionalValue<T>(
  value: T | undefined,
  write: (next: T) => void,
): void {
  if (value !== undefined) {
    write(value);
  }
}

/**
 * Writes a host property only when the Angular input is defined and differs
 * from the host's current value.
 */
export function syncHostProperty<T extends object, K extends keyof T>(
  element: T,
  key: K,
  value: T[K] | undefined,
): void {
  if (value !== undefined && element[key] !== value) {
    element[key] = value;
  }
}

export interface FormUiError {
  readonly kind: string;
  readonly message?: string;
}

/**
 * Maps Signal Forms `errors` onto a single Lit `errorMessage` string.
 * `undefined` means the directive input is unbound and the host must stay
 * untouched. An empty array clears a previously written message.
 */
export function errorMessageFromErrors(
  errors: readonly FormUiError[] | undefined,
): string | undefined {
  if (errors === undefined) {
    return undefined;
  }
  const first = errors[0];
  if (!first) {
    return '';
  }
  return first.message && first.message.length > 0 ? first.message : first.kind;
}

/** True when the host has projected `<slot name="error">` content. */
export function hostHasErrorSlot(element: HTMLElement): boolean {
  return element.querySelector(':scope > [slot="error"]') !== null;
}

/**
 * Converts Signal Forms `pattern: readonly RegExp[]` into the string
 * `pattern` property used by `<ds-text-input>`.
 *
 * A single pattern is forwarded. An empty array clears a previously written
 * value. Multiple patterns return `undefined` so the directive skips the
 * host write: Signal Forms AND-combines those rules, while native
 * `<input pattern>` would treat a `|` join as OR. Multi-pattern schemas
 * stay enforced by Signal Forms. Leaving the host unset is enough because
 * Signal Forms does not mutate pattern lists dynamically.
 */
export function htmlPatternFromSignal(
  patterns: readonly RegExp[] | undefined,
): string | undefined {
  if (patterns === undefined) {
    return undefined;
  }
  if (!Array.isArray(patterns)) {
    return typeof patterns === 'string' ? patterns : undefined;
  }
  if (patterns.length === 0) {
    return '';
  }
  if (patterns.length === 1) {
    return patterns[0]?.source ?? '';
  }
  return undefined;
}

/**
 * Tracks whether this directive wrote `errorMessage`, so clearing Signal
 * Forms errors can restore a consumer's original static message.
 */
export class ErrorMessageBinding {
  #wrote = false;
  #original = '';

  apply(
    element: HTMLElement & { errorMessage: string },
    errors: readonly FormUiError[] | undefined,
  ): void {
    const next = errorMessageFromErrors(errors);
    if (next === undefined) {
      return;
    }
    if (hostHasErrorSlot(element)) {
      return;
    }
    if (!this.#wrote) {
      this.#original = element.errorMessage;
    }
    if (next.length === 0) {
      if (this.#wrote) {
        element.errorMessage = this.#original;
        this.#wrote = false;
      }
      return;
    }
    // Keep a consumer's static `error-message` when the host already had one
    // before this directive wrote. Signal Forms hosts start empty, so schema
    // errors still surface there.
    if (!this.#wrote && this.#original.length > 0) {
      return;
    }
    element.errorMessage = next;
    this.#wrote = true;
  }
}
