import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
  type InputSignalWithTransform,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import type { DsDatePickerChangeEventDetail } from '@acme-ds/ui/date-picker';
import {
  applyOptionalBoolean,
  optionalBooleanAttribute,
  readFormUiBoolean,
} from '../internal/attributes.js';

interface DsDatePickerHost extends HTMLElement {
  mode: string;
  value: string;
  startValue: string;
  endValue: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

/**
 * Standalone `FormValueControl<string>` directive for `<ds-date-picker>`.
 *
 * `mode="single"` reads and writes `element.value` (`YYYY-MM-DD`).
 * `mode="range"` ignores `element.value` and uses `startValue` / `endValue`.
 * The form `value` is the single source of truth: `''` or
 * `YYYY-MM-DD/YYYY-MM-DD`. Competing `startValue` / `endValue` inputs would
 * fight that string and desync Signal, Reactive, and Template-Driven forms.
 *
 * `FormValueControl` forbids a `checked` property. `strictTemplates` rejects
 * `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Template-Driven `ngModel` can write `null` into `value` before the bound
 * string arrives. Coerce that to `''` so `DsDatePicker` never parses `null`.
 *
 * Optional Signal Forms `required`, `readonly`, and `invalid` default to
 * `undefined` so omitted bindings never overwrite static HTML attributes.
 * Date-picker `min` / `max` are ISO strings. Signal Forms `min()` / `max()`
 * apply to number fields, and `minDate()` / `maxDate()` apply to `Date`
 * fields, so those limits stay HTML attributes on Reactive, Template-Driven,
 * and unbound hosts. `[formField]` already rejects `min` / `max` attributes
 * on the bound node (`NG8022`). `ds-date-picker` has no `errorMessage`
 * property.
 *
 * `(ds-close)` marks the field touched because the calendar can close
 * without a prior `focusout`.
 */
@Directive({
  selector: 'ds-date-picker',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
    '(ds-close)': 'touch.emit()',
  },
})
export class DsDatePickerDirective implements FormValueControl<string> {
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
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsDatePickerHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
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
      const next = asDatePickerValue(this.value());
      if (element.mode === 'range') {
        applyRangeValue(element, next);
        return;
      }
      element.value = next;
    });
  }

  onDsChange(event: Event): void {
    const detail = (event as CustomEvent<DsDatePickerChangeEventDetail>).detail;
    if (this.#host.nativeElement.mode === 'range') {
      const start = detail?.startValue ?? '';
      const end = detail?.endValue ?? '';
      this.value.set(start && end ? `${start}/${end}` : '');
      return;
    }
    this.value.set(detail?.value ?? '');
  }
}

function asDatePickerValue(value: string | null | undefined): string {
  return typeof value === 'string' ? value : '';
}

function applyRangeValue(element: DsDatePickerHost, value: string): void {
  if (value === '') {
    element.startValue = '';
    element.endValue = '';
    return;
  }
  const separator = value.indexOf('/');
  if (separator <= 0 || separator !== value.lastIndexOf('/')) {
    return;
  }
  const start = value.slice(0, separator);
  const end = value.slice(separator + 1);
  if (!start || !end) {
    return;
  }
  element.startValue = start;
  element.endValue = end;
}
