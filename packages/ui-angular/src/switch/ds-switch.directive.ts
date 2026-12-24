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
import type { DsSwitchChangeEventDetail } from '@acme-ds/ui/switch';
import {
  applyOptionalBoolean,
  optionalBooleanAttribute,
  readFormUiBoolean,
} from '../internal/attributes.js';

interface DsSwitchHost extends HTMLElement {
  checked: boolean;
  disabled: boolean;
  required: boolean;
}

/**
 * Standalone `FormCheckboxControl` directive for `<ds-switch>`.
 *
 * `FormCheckboxControl` forbids a `value` property even though the Lit host
 * uses `value` as the submitted switch payload. `strictTemplates` rejects
 * `[checked]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Optional Signal Forms `required` defaults to `undefined` so an omitted
 * binding never overwrites a static `required` attribute. `ds-switch` has
 * no `readonly`, `invalid`, or `errorMessage` property. `label-position`
 * and `size` stay native HTML attributes.
 */
@Directive({
  selector: 'ds-switch',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsSwitchDirective implements FormCheckboxControl {
  readonly checked = model(false);
  readonly disabled = input(false);
  readonly required = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsSwitchHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.checked = this.checked();
      element.disabled = this.disabled();
      applyOptionalBoolean(readFormUiBoolean(this.required()), (required) => {
        element.required = required;
      });
    });
  }

  onDsChange(event: Event): void {
    const detail = (event as CustomEvent<DsSwitchChangeEventDetail>).detail;
    this.checked.set(detail?.checked ?? false);
  }
}
