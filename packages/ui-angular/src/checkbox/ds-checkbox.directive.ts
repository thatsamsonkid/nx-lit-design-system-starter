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
import type { DsCheckboxChangeEventDetail } from '@acme-ds/ui/checkbox';

interface DsCheckboxHost extends HTMLElement {
  checked: boolean;
  disabled: boolean;
  indeterminate: boolean;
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
 * Optional Lit attributes such as `required` and `invalid` stay on the custom
 * element. `ds-checkbox` has no `readonly` property.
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
  readonly indeterminate = input(false);
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsCheckboxHost>>(ElementRef);

  constructor() {
    let appliedIndeterminate: boolean | undefined;
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.checked = this.checked();
      element.disabled = this.disabled();
      const indeterminate = this.indeterminate();
      // Lit clears mixed state on user toggle. Rewriting the still-true
      // Angular input after `ds-change` would put `indeterminate` back.
      if (appliedIndeterminate !== indeterminate) {
        element.indeterminate = indeterminate;
        appliedIndeterminate = indeterminate;
      }
    });
  }

  onDsChange(event: Event): void {
    const detail = (event as CustomEvent<DsCheckboxChangeEventDetail>).detail;
    this.checked.set(detail?.checked ?? false);
  }
}
