import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type {
  FormValueControl,
  ValidationError,
} from '@angular/forms/signals';
import type { DsTextInputEventDetail } from '@acme-ds/ui/text-input';
import {
  ErrorMessageBinding,
  applyOptionalBoolean,
  applyOptionalValue,
  htmlPatternFromSignal,
  optionalBooleanAttribute,
} from '../internal/attributes.js';

interface DsTextInputHost extends HTMLElement {
  value: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  minlength: number | undefined;
  maxlength: number | undefined;
  pattern: string | undefined;
  errorMessage: string;
}

/**
 * Standalone `FormValueControl<string>` directive for `<ds-text-input>`.
 *
 * `FormValueControl` forbids a `checked` property. `strictTemplates` rejects
 * `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Optional Signal Forms `FormUiControl` inputs default to `undefined` so
 * omitted bindings never overwrite static HTML attributes such as
 * `required`, `readonly`, `invalid`, `minlength`, `maxlength`, `pattern`,
 * or `error-message`. `<ds-text-input>` has no `min` / `max` properties.
 */
@Directive({
  selector: 'ds-text-input',
  host: {
    '(ds-input)': 'onDsInput($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsTextInputDirective implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly required = input(undefined, { transform: optionalBooleanAttribute });
  readonly readonly = input(undefined, { transform: optionalBooleanAttribute });
  readonly invalid = input(undefined, { transform: optionalBooleanAttribute });
  readonly minLength = input<number | undefined>(undefined);
  readonly maxLength = input<number | undefined>(undefined);
  readonly pattern = input<readonly RegExp[] | undefined>(undefined);
  readonly errors = input<
    readonly ValidationError.WithOptionalFieldTree[] | undefined
  >(undefined);
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsTextInputHost>>(ElementRef);
  readonly #errorMessage = new ErrorMessageBinding();

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.value = this.value();
      element.disabled = this.disabled();
      applyOptionalBoolean(this.required(), (required) => {
        element.required = required;
      });
      applyOptionalBoolean(this.readonly(), (readonly) => {
        element.readonly = readonly;
      });
      applyOptionalBoolean(this.invalid(), (invalid) => {
        element.invalid = invalid;
      });
      applyOptionalValue(this.minLength(), (minLength) => {
        element.minlength = minLength;
      });
      applyOptionalValue(this.maxLength(), (maxLength) => {
        element.maxlength = maxLength;
      });
      const pattern = htmlPatternFromSignal(this.pattern());
      if (pattern !== undefined) {
        element.pattern = pattern.length > 0 ? pattern : undefined;
      }
      this.#errorMessage.apply(element, this.errors());
    });
  }

  onDsInput(event: Event): void {
    const detail = (event as CustomEvent<DsTextInputEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }
}
