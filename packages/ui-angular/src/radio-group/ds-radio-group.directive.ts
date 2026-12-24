import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import type { DsRadioGroupChangeEventDetail } from '@acme-ds/ui/radio-group';

interface DsRadioGroupHost extends HTMLElement {
  value: string;
  disabled: boolean;
}

/**
 * Standalone `FormValueControl<string>` directive for `<ds-radio-group>`.
 *
 * `FormValueControl` forbids a `checked` property. Selection lives on the
 * group `value`; slotted `<ds-radio>` children stay presentational.
 * `strictTemplates` rejects `[value]` / `[disabled]` host bindings on `ds-*`
 * tags unless `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties
 * are assigned in `afterRenderEffect`. Lit property setters schedule the
 * re-render.
 *
 * Optional Lit attributes such as `orientation`, `required`, `invalid`, and
 * `name` stay on the custom element.
 */
@Directive({
  selector: 'ds-radio-group',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsRadioGroupDirective implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsRadioGroupHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.value = this.value();
      element.disabled = this.disabled();
    });
  }

  onDsChange(event: Event): void {
    const detail = (event as CustomEvent<DsRadioGroupChangeEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }
}
