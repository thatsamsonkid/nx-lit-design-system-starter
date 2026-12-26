import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
  type InputSignal,
  type InputSignalWithTransform,
} from '@angular/core';
import type {
  FormValueControl,
  ValidationError,
} from '@angular/forms/signals';
import type { DsTextareaEventDetail } from '@acme-ds/ui/textarea';
import {
  ErrorMessageBinding,
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
  readFormUiBoolean,
  readFormUiErrors,
} from '../internal/attributes.js';

interface DsTextareaHost extends HTMLElement {
  value: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  minlength: number | undefined;
  maxlength: number | undefined;
  errorMessage: string;
}

/**
 * Standalone `FormValueControl<string>` directive for `<ds-textarea>`.
 *
 * `FormValueControl` forbids a `checked` property. `strictTemplates` rejects
 * `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Optional Signal Forms `FormUiControl` inputs default to `undefined` so
 * omitted bindings never overwrite static HTML attributes such as
 * `required`, `readonly`, `invalid`, `minlength`, `maxlength`,
 * or `error-message`. `<ds-textarea>` has no `min` / `max` / `pattern`
 * properties.
 */
@Directive({
  selector: 'ds-textarea',
  host: {
    '(ds-input)': 'onDsInput($event)',
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsTextareaDirective implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly required = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly readonly = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly invalid = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly minLength = input(undefined, {
    transform: optionalNumberAttribute,
  });
  readonly maxLength = input(undefined, {
    transform: optionalNumberAttribute,
  });
  readonly errors = input<
    readonly ValidationError.WithOptionalFieldTree[] | undefined
  >(undefined) as unknown as InputSignal<
    readonly ValidationError.WithOptionalFieldTree[]
  >;
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsTextareaHost>>(ElementRef);
  readonly #errorMessage = new ErrorMessageBinding();

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.value = this.value();
      element.disabled = this.disabled();
      applyOptionalBoolean(readFormUiBoolean(this.required()), (required) => {
        element.required = required;
      });
      applyOptionalBoolean(readFormUiBoolean(this.readonly()), (readonly) => {
        element.readonly = readonly;
      });
      applyOptionalBoolean(readFormUiBoolean(this.invalid()), (invalid) => {
        element.invalid = invalid;
      });
      applyOptionalValue(this.minLength(), (minLength) => {
        element.minlength = minLength;
      });
      applyOptionalValue(this.maxLength(), (maxLength) => {
        element.maxlength = maxLength;
      });
      this.#errorMessage.apply(element, readFormUiErrors(this.errors()));
    });
  }

  onDsInput(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsTextareaEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsTextareaEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }
}
