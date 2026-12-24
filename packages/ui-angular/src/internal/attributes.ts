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

/** Reads a FormUiControl boolean input that may be unbound at runtime. */
export function readFormUiBoolean(value: boolean): boolean | undefined {
  return value as boolean | undefined;
}

/** Reads a FormUiControl pattern input that may be unbound at runtime. */
export function readFormUiPattern(
  value: readonly RegExp[],
): readonly RegExp[] | undefined {
  return value as readonly RegExp[] | undefined;
}

/** Reads a FormUiControl errors input that may be unbound at runtime. */
export function readFormUiErrors(
  value: readonly FormUiError[],
): readonly FormUiError[] | undefined {
  return value as readonly FormUiError[] | undefined;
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
 */
export function htmlPatternFromSignal(
  patterns: readonly RegExp[] | undefined,
): string | undefined {
  if (patterns === undefined) {
    return undefined;
  }
  if (patterns.length === 0) {
    return '';
  }
  if (patterns.length === 1) {
    return patterns[0]?.source ?? '';
  }
  return patterns.map((pattern) => `(?:${pattern.source})`).join('|');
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
    element.errorMessage = next;
    this.#wrote = true;
  }
}
