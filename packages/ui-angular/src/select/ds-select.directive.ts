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
import type { DsSelectChangeEventDetail } from '@acme-ds/ui/select';

interface DsSelectHost extends HTMLElement {
  value: string;
  disabled: boolean;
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
 * Optional Lit attributes such as `placeholder`, `size`, `label`, `required`,
 * `invalid`, and `name` stay on the custom element. `(ds-close)` marks the
 * field touched because the listbox can close without a prior `focusout`.
 */
@Directive({
  selector: 'ds-select',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
    '(ds-close)': 'touch.emit()',
  },
})
export class DsSelectDirective implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsSelectHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.value = this.value();
      element.disabled = this.disabled();
    });
  }

  onDsChange(event: Event): void {
    const detail = (event as CustomEvent<DsSelectChangeEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }
}
