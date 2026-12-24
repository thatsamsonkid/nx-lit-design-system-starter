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
  requestUpdate?: () => void;
}

/**
 * Fixture-only `FormCheckboxControl` directive for `<ds-checkbox>`.
 * Production directives belong in `@acme-ds/ui-angular` follow-up PRs.
 *
 * `FormCheckboxControl` forbids a `value` property on this directive even
 * though the Lit host uses `value` as the submitted checkbox payload.
 *
 * Property writes assign the host properties inside `afterRenderEffect`, then
 * call `requestUpdate()` on a microtask so Lit re-renders. `strictTemplates`
 * rejects `[checked]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present.
 */
@Directive({
  selector: 'ds-checkbox',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class FixtureDsCheckboxDirective implements FormCheckboxControl {
  readonly checked = model(false);
  readonly disabled = input(false);
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsCheckboxHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.checked = this.checked();
      element.disabled = this.disabled();
      queueMicrotask(() => {
        element.requestUpdate?.();
      });
    });
  }

  onDsChange(event: Event): void {
    const detail = (event as CustomEvent<DsCheckboxChangeEventDetail>).detail;
    this.checked.set(detail?.checked ?? false);
  }
}
