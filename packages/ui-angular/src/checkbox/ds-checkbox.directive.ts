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
import type { FormCheckboxControl } from '@angular/forms/signals';
import type { DsCheckboxChangeEventDetail } from '@acme-ds/ui/checkbox';
import {
  applyOptionalBoolean,
  optionalBooleanAttribute,
  readFormUiBoolean,
} from '../internal/attributes.js';

interface DsCheckboxHost extends HTMLElement {
  checked: boolean;
  disabled: boolean;
  indeterminate: boolean;
  required: boolean;
  readonly: boolean;
  invalid: boolean;
}

/**
 * Standalone `FormCheckboxControl` directive for `<ds-checkbox>`.
 *
 * `FormCheckboxControl` forbids a `value` property even though the Lit host
 * uses `value` as the submitted checkbox payload. `strictTemplates` rejects
 * `[checked]` / `[disabled]` / `[indeterminate]` host bindings on `ds-*` tags
 * unless `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are
 * assigned in `afterRenderEffect`. Lit property setters schedule the
 * re-render.
 *
 * `indeterminate` is a `model()` so `[(indeterminate)]` stays in sync after a
 * user click or Space. Lit clears mixed state on toggle and includes
 * `detail.indeterminate` on `ds-change`. A one-way `[indeterminate]` binding
 * does not rewrite mixed state after the user clears it; flipping the input
 * back to `true` still reapplies it.
 *
 * Optional Signal Forms `required`, `readonly`, and `invalid` default to
 * `undefined` so omitted bindings never overwrite static HTML attributes.
 * `ds-checkbox` has no `errorMessage` property.
 */
@Directive({
  selector: 'ds-checkbox',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsCheckboxDirective implements FormCheckboxControl {
  readonly checked = model(false);
  readonly disabled = input(false);
  readonly indeterminate = model(false);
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

  readonly #host = inject<ElementRef<DsCheckboxHost>>(ElementRef);

  constructor() {
    let appliedIndeterminate: boolean | undefined;
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.checked = this.checked();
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
      const indeterminate = this.indeterminate();
      // Lit clears mixed state on user toggle. Rewriting a still-true
      // one-way `[indeterminate]` after `ds-change` would put it back.
      if (appliedIndeterminate !== indeterminate) {
        element.indeterminate = indeterminate;
        appliedIndeterminate = indeterminate;
      }
    });
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsCheckboxChangeEventDetail>).detail;
    this.checked.set(detail?.checked ?? false);
    this.indeterminate.set(detail?.indeterminate ?? false);
  }
}
