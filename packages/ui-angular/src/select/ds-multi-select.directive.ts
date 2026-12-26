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
import type { DsSelectChangeEventDetail } from '@acme-ds/ui/select';
import {
  applyOptionalBoolean,
  optionalBooleanAttribute,
  readFormUiBoolean,
} from '../internal/attributes.js';

interface DsMultiSelectHost extends HTMLElement {
  values: string[];
  disabled: boolean;
  required: boolean;
  readonly: boolean;
  invalid: boolean;
}

/**
 * Standalone `FormValueControl<string[]>` directive for `<ds-select multiple>`.
 *
 * Signal Forms bind `value` as `string[]`. The host select keeps `value:
 * string` for single-select compatibility and stores the multi-select source
 * of truth on the JS-only `values` property. This directive writes
 * `element.values` and reads `detail.values` from `ds-change`.
 *
 * `FormValueControl` forbids a `checked` property. Host properties are
 * assigned in `afterRenderEffect` so `strictTemplates` stays valid without
 * `CUSTOM_ELEMENTS_SCHEMA`.
 */
@Directive({
  selector: 'ds-select[multiple]',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
    '(ds-close)': 'onDsClose($event)',
  },
})
export class DsMultiSelectDirective implements FormValueControl<string[]> {
  readonly value = model<string[]>([]);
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

  readonly #host = inject<ElementRef<DsMultiSelectHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.values = [...this.value()];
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
    });
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsSelectChangeEventDetail>).detail;
    this.value.set([...(detail?.values ?? [])]);
  }

  onDsClose(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    this.touch.emit();
  }
}
