const EMPTY_VALIDITY: ValidityState = {
  badInput: false,
  customError: false,
  patternMismatch: false,
  rangeOverflow: false,
  rangeUnderflow: false,
  stepMismatch: false,
  tooLong: false,
  tooShort: false,
  typeMismatch: false,
  valid: true,
  valueMissing: false,
};

export type FormValue = File | string | FormData | null;

/**
 * Copies native constraint flags without the derived `valid` bit so
 * `ElementInternals.setValidity()` can recompute overall validity.
 */
export function validityFlagsFrom(validity: ValidityState): ValidityStateFlags {
  return {
    badInput: validity.badInput,
    customError: validity.customError,
    patternMismatch: validity.patternMismatch,
    rangeOverflow: validity.rangeOverflow,
    rangeUnderflow: validity.rangeUnderflow,
    stepMismatch: validity.stepMismatch,
    tooLong: validity.tooLong,
    tooShort: validity.tooShort,
    typeMismatch: validity.typeMismatch,
    valueMissing: validity.valueMissing,
  };
}

/**
 * Reusable `ElementInternals` helper for form-associated custom elements.
 *
 * Call `attachInternals()` through this helper in the host constructor.
 * Missing `attachInternals` (Node SSR shims) is treated as a no-op.
 */
export class FormAssociatedController {
  /** @internal */
  readonly #internals: ElementInternals | undefined;

  /** @internal */
  #nativeFlags: ValidityStateFlags = {};

  /** @internal */
  #nativeMessage = '';

  /** @internal */
  #anchor: HTMLElement | undefined;

  /** @internal */
  #customValidity = '';

  constructor(host: HTMLElement) {
    this.#internals =
      typeof host.attachInternals === 'function' ? host.attachInternals() : undefined;
  }

  /** Current constraint validation state, or a valid empty state under SSR. */
  get validity(): ValidityState {
    return this.#internals?.validity ?? EMPTY_VALIDITY;
  }

  /** Current validation message, or an empty string under SSR. */
  get validationMessage(): string {
    return this.#internals?.validationMessage ?? '';
  }

  /** Whether a custom validity message is currently applied. */
  get hasCustomValidity(): boolean {
    return this.#customValidity.length > 0;
  }

  setFormValue(value: FormValue, state?: FormValue): void {
    this.#internals?.setFormValue(value, state);
  }

  /**
   * Toggles a dashed custom state on the host so Shadow CSS can match
   * `:host(:state(--name))` without mutating author-owned attributes.
   */
  setCustomState(name: string, enabled: boolean): void {
    const states = this.#internals?.states;
    if (!states) {
      return;
    }
    if (enabled) {
      states.add(name);
    } else {
      states.delete(name);
    }
  }

  /**
   * Records native constraint flags and reapplies them together with any
   * active custom validity message.
   */
  setValidity(
    flags: ValidityStateFlags,
    message = '',
    anchor?: HTMLElement,
  ): void {
    this.#nativeFlags = { ...flags };
    this.#nativeMessage = message;
    this.#anchor = anchor;
    this.#applyValidity();
  }

  /**
   * Sets a custom validation message. Passing an empty string clears the
   * custom error and restores the last native constraint flags.
   */
  setCustomValidity(message: string): void {
    this.#customValidity = message;
    this.#applyValidity();
  }

  checkValidity(): boolean {
    return this.#internals?.checkValidity() ?? true;
  }

  reportValidity(): boolean {
    return this.#internals?.reportValidity() ?? true;
  }

  /** @internal */
  #applyValidity(): void {
    if (!this.#internals) {
      return;
    }

    if (this.#customValidity) {
      this.#internals.setValidity(
        { ...this.#nativeFlags, customError: true },
        this.#customValidity,
        this.#anchor,
      );
      return;
    }

    const flags = { ...this.#nativeFlags };
    delete flags.customError;
    this.#internals.setValidity(flags, this.#nativeMessage, this.#anchor);
  }
}
