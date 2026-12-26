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
import type { DsTextInputEventDetail } from '@acme-ds/ui/text-input';
import {
  ErrorMessageBinding,
  applyOptionalBoolean,
  applyOptionalValue,
  htmlPatternFromSignal,
  optionalBooleanAttribute,
  optionalNumberAttribute,
  optionalPatternAttribute,
  readFormUiBoolean,
  readFormUiErrors,
  readFormUiPattern,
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
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsTextInputDirective implements FormValueControl<string> {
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
  readonly pattern = input(undefined, {
    transform: optionalPatternAttribute,
  }) as unknown as InputSignalWithTransform<readonly RegExp[], unknown>;
  readonly errors = input<
    readonly ValidationError.WithOptionalFieldTree[] | undefined
  >(undefined) as unknown as InputSignal<
    readonly ValidationError.WithOptionalFieldTree[]
  >;
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsTextInputHost>>(ElementRef);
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
      const pattern = htmlPatternFromSignal(readFormUiPattern(this.pattern()));
      if (pattern !== undefined) {
        element.pattern = pattern.length > 0 ? pattern : undefined;
      }
      this.#errorMessage.apply(element, readFormUiErrors(this.errors()));
    });
  }

  onDsInput(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsTextInputEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsTextInputEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }
}
