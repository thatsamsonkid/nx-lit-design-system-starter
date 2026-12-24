import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import type { DsSwitchChangeEventDetail } from '@acme-ds/ui/switch';

interface DsSwitchHost extends HTMLElement {
  checked: boolean;
  disabled: boolean;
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
 * Optional Lit attributes such as `label-position`, `size`, `required`, and
 * `name` stay on the custom element. Redeclaring `labelPosition` here would
 * overwrite a static `label-position="start"` attribute when the Angular
 * input is omitted.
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
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsSwitchHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.checked = this.checked();
      element.disabled = this.disabled();
    });
  }

  onDsChange(event: Event): void {
    const detail = (event as CustomEvent<DsSwitchChangeEventDetail>).detail;
    this.checked.set(detail?.checked ?? false);
  }
}
