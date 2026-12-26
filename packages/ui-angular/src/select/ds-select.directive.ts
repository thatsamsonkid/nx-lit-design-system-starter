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

interface DsSelectHost extends HTMLElement {
  value: string;
  disabled: boolean;
  required: boolean;
  readonly: boolean;
  invalid: boolean;
}

/**
 * Standalone `FormValueControl<string>` directive for `<ds-select>`.
 *
 * `FormValueControl` forbids a `checked` property. `strictTemplates` rejects
 * `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 * Rewriting `value` after slotted `<ds-option>` children arrive is safe:
 * `DsSelect` resyncs option state on `slotchange` and keeps the current
 * `value` once selection is locked.
 *
 * Optional Signal Forms `required`, `readonly`, and `invalid` default to
 * `undefined` so omitted bindings never overwrite static HTML attributes.
 * `ds-select` has no `errorMessage` property. `(ds-close)` marks the field
 * touched because the listbox can close without a prior `focusout`.
 */
@Directive({
  selector: 'ds-select:not([multiple])',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
    '(ds-close)': 'onDsClose($event)',
  },
})
export class DsSelectDirective implements FormValueControl<string> {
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

  readonly #host = inject<ElementRef<DsSelectHost>>(ElementRef);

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
    });
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsSelectChangeEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }

  onDsClose(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    this.touch.emit();
  }
}
