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
  requestUpdate?: () => void;
}

/**
 * Fixture-only `FormValueControl<string>` directive for `<ds-text-input>`.
 * Production directives belong in `@acme-ds/ui-angular` follow-up PRs.
 *
 * Property writes assign the host properties inside `afterRenderEffect`, then
 * call `requestUpdate()` on a microtask so Lit re-renders. `strictTemplates`
 * rejects `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present. Event sync uses host listeners and
 * writes back to `model()`.
 */
@Directive({
  selector: 'ds-text-input',
  host: {
    '(ds-input)': 'onDsInput($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class FixtureDsTextInputDirective implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsTextInputHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.value = this.value();
      element.disabled = this.disabled();
      queueMicrotask(() => {
        element.requestUpdate?.();
      });
    });
  }

  onDsInput(event: Event): void {
    const detail = (event as CustomEvent<DsTextInputEventDetail>).detail;
    this.value.set(detail?.value ?? '');
  }
}
