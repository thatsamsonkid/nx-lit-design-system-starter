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
import type { DsCounterChangeEventDetail } from '@acme-ds/ui/counter';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
  readFormUiBoolean,
} from '../internal/attributes.js';

interface DsCounterHost extends HTMLElement {
  value: number;
  min: number;
  max: number | undefined;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
}

/**
 * Standalone `FormValueControl<number | null>` directive for `<ds-counter>`.
 *
 * `DsCounter.value` is a non-nullable `number` (default `0`). Angular 22.3.2
 * documents numeric Signal Forms controls as `FormValueControl<number | null>`
 * so `FormControl<number | null>` reset can store `null` without `NaN`.
 * `[formField]` binds that contract to a `number | null` model. A
 * non-nullable `number` model is a different field type; keep the model
 * nullable rather than narrowing the directive to `FormValueControl<number>`.
 *
 * `FormValueControl` forbids a `checked` property. `strictTemplates` rejects
 * `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * `<ds-counter>` is a spinbutton with decrement / increment buttons and
 * `ArrowUp` / `ArrowDown` / `Home` / `End` keys. There is no typed `<input>`.
 *
 * Optional Signal Forms `required`, `readonly`, `min`, and `max` default to
 * `undefined` so omitted bindings never overwrite static HTML attributes.
 * Angular 22.3.2 `[formField]` rejects `min` and `max` attributes on the
 * bound node (`NG8022`); schema `min()` / `max()` rules flow through these
 * inputs instead. `ds-counter` has no `invalid` or `errorMessage` property.
 */
@Directive({
  selector: 'ds-counter',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
  },
})
export class DsCounterDirective implements FormValueControl<number | null> {
  readonly value = model<number | null>(0);
  readonly disabled = input(false);
  readonly required = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly readonly = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly min = input(undefined, { transform: optionalNumberAttribute });
  readonly max = input(undefined, { transform: optionalNumberAttribute });
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<DsCounterHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const next = this.value();
      applyOptionalBoolean(readFormUiBoolean(this.required()), (required) => {
        element.required = required;
      });
      applyOptionalBoolean(readFormUiBoolean(this.readonly()), (readonly) => {
        element.readonly = readonly;
      });
      applyOptionalValue(this.min(), (min) => {
        element.min = min;
      });
      applyOptionalValue(this.max(), (max) => {
        element.max = max;
      });
      // `DsCounter.value` cannot be `null`. `#normalize()` clamps non-finite
      // numbers to `min`, so write `min` instead of `null` or `NaN`.
      element.value =
        next === null || !Number.isFinite(next)
          ? Number.isFinite(element.min)
            ? element.min
            : 0
          : next;
      element.disabled = this.disabled();
    });
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsCounterChangeEventDetail>).detail;
    const next = detail?.value;
    this.value.set(
      typeof next === 'number' && Number.isFinite(next) ? next : null,
    );
  }
}
