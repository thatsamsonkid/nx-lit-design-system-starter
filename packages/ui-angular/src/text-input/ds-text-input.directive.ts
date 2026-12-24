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
import type { DsTextInputEventDetail } from '@acme-ds/ui/text-input';

interface DsTextInputHost extends HTMLElement {
  value: string;
  disabled: boolean;
}

/**
 * Standalone `FormValueControl<string>` directive for `<ds-text-input>`.
 *
 * `FormValueControl` forbids a `checked` property. `strictTemplates` rejects
 * `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Optional Lit attributes such as `label`, `readonly`, `required`, `invalid`,
 * and `error-message` stay on the custom element. They are not redeclared
 * here: Signal Forms binds optional `FormUiControl` inputs only when the
 * directive implements them, and this directive keeps the form contract to
 * `value`, `disabled`, and `touch`.
 */
@Directive({
  selector: 'ds-text-input',
  host: {
    '(ds-input)': 'onDsInput($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsTextInputDirective implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsTextInputHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.value = this.value();
      element.disabled = this.disabled();
    });
  }

  onDsInput(event: Event): void {
    const detail = (event as CustomEvent<DsTextInputEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }
}
