import {
  Directive,
  ElementRef,
  afterRenderEffect,
  contentChild,
  inject,
  input,
  model,
  output,
  type InputSignalWithTransform,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import type {
  DsCalendarCaptionLayout,
  DsDatePickerChangeEventDetail,
  DsDatePickerDayContext,
  DsDatePickerDayRenderResult,
  DsDatePickerFirstDayOfWeek,
} from '@acme-ds/ui/date-picker';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
  readFormUiBoolean,
} from '../internal/attributes.js';
import { applyCalendarRenderDay } from '../internal/calendar-day-template.js';
import { DsCalendarDayDirective } from '../calendar/ds-calendar-day.directive.js';

interface DsDatePickerHost extends HTMLElement {
  mode: string;
  value: string;
  startValue: string;
  endValue: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  months: number;
  minDays: number | undefined;
  maxDays: number | undefined;
  disabledDates: readonly string[] | undefined;
  disabledDaysOfWeek: readonly number[] | undefined;
  isDateDisabled: ((isoDate: string) => boolean) | undefined;
  locale: string;
  firstDayOfWeek: DsDatePickerFirstDayOfWeek;
  captionLayout: DsCalendarCaptionLayout;
  clearable: boolean;
  clearLabel: string;
  renderDay:
    | ((context: DsDatePickerDayContext) => DsDatePickerDayRenderResult)
    | undefined;
}

/**
 * Standalone `FormValueControl<string>` directive for `<ds-date-picker>`.
 *
 * `mode="single"` reads and writes `element.value` (`YYYY-MM-DD`).
 * `mode="range"` ignores `element.value` and uses `startValue` / `endValue`.
 * The form `value` is the single source of truth: `''` or
 * `YYYY-MM-DD/YYYY-MM-DD`. Competing `startValue` / `endValue` inputs would
 * fight that string and desync Signal, Reactive, and Template-Driven forms.
 *
 * `FormValueControl` forbids a `checked` property. `strictTemplates` rejects
 * `[value]` / `[disabled]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties are assigned
 * in `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Template-Driven `ngModel` can write `null` into `value` before the bound
 * string arrives. Coerce that to `''` so `DsDatePicker` never parses `null`.
 *
 * Optional Signal Forms `required`, `readonly`, and `invalid` default to
 * `undefined` so omitted bindings never overwrite static HTML attributes.
 * Date-picker `min` / `max` are ISO strings. Signal Forms `min()` / `max()`
 * apply to number fields, and `minDate()` / `maxDate()` apply to `Date`
 * fields, so those limits stay HTML attributes on Reactive, Template-Driven,
 * and unbound hosts. `[formField]` already rejects `min` / `max` attributes
 * on the bound node (`NG8022`). `ds-date-picker` has no `errorMessage`
 * property.
 *
 * Forwarded calendar inputs (`months`, `minDays`, `maxDays`, blackout
 * dates, `locale`, `firstDayOfWeek`, `captionLayout`, `renderDay`) and
 * optional `clearable` / `clearLabel` also default to `undefined` so
 * omitted bindings never clobber static HTML attributes. Typed display
 * follows `locale`; form values stay ISO `YYYY-MM-DD`.
 * Custom day cells use projected `slot="day-YYYY-MM-DD"` content or
 * `<ng-template dsCalendarDay let-day>`. An explicit `[renderDay]` binding
 * takes precedence over the template.
 *
 * `(ds-close)` marks the field touched because the calendar can close
 * without a prior `focusout`.
 */
@Directive({
  selector: 'ds-date-picker',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(focusout)': 'touch.emit()',
    '(ds-close)': 'onDsClose($event)',
  },
})
export class DsDatePickerDirective implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly required = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly readonly = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly invalid = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly months = input(undefined, { transform: optionalNumberAttribute });
  readonly minDays = input(undefined, { transform: optionalNumberAttribute });
  readonly maxDays = input(undefined, { transform: optionalNumberAttribute });
  readonly disabledDates = input<readonly string[] | undefined>(undefined);
  readonly disabledDaysOfWeek = input<readonly number[] | undefined>(undefined);
  readonly isDateDisabled = input<
    ((isoDate: string) => boolean) | undefined
  >(undefined);
  readonly locale = input<string | undefined>(undefined);
  readonly firstDayOfWeek = input(undefined, {
    transform: optionalNumberAttribute,
  });
  readonly captionLayout = input<DsCalendarCaptionLayout | undefined>(undefined);
  readonly clearable = input(undefined, {
    transform: optionalBooleanAttribute,
  }) as unknown as InputSignalWithTransform<boolean, unknown>;
  readonly clearLabel = input<string | undefined>(undefined);
  readonly renderDay = input<
    | ((context: DsDatePickerDayContext) => DsDatePickerDayRenderResult)
    | undefined
  >(undefined);
  readonly touch = output<void>();

  readonly dayTemplate = contentChild(DsCalendarDayDirective);

  readonly #host = inject<ElementRef<DsDatePickerHost>>(ElementRef);
  readonly #renderDayBinding = { wrote: false };

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const disabled = this.disabled();
      if (element.disabled !== disabled) {
        element.disabled = disabled;
      }
      applyOptionalBoolean(readFormUiBoolean(this.required()), (required) => {
        if (element.required !== required) {
          element.required = required;
        }
      });
      applyOptionalBoolean(readFormUiBoolean(this.readonly()), (readonly) => {
        if (element.readonly !== readonly) {
          element.readonly = readonly;
        }
      });
      applyOptionalBoolean(readFormUiBoolean(this.invalid()), (invalid) => {
        if (element.invalid !== invalid) {
          element.invalid = invalid;
        }
      });
      applyOptionalValue(this.months(), (months) => {
        if (element.months !== months) {
          element.months = months;
        }
      });
      applyOptionalValue(this.minDays(), (minDays) => {
        if (element.minDays !== minDays) {
          element.minDays = minDays;
        }
      });
      applyOptionalValue(this.maxDays(), (maxDays) => {
        if (element.maxDays !== maxDays) {
          element.maxDays = maxDays;
        }
      });
      applyOptionalValue(this.disabledDates(), (disabledDates) => {
        if (element.disabledDates !== disabledDates) {
          element.disabledDates = disabledDates;
        }
      });
      applyOptionalValue(this.disabledDaysOfWeek(), (disabledDaysOfWeek) => {
        if (element.disabledDaysOfWeek !== disabledDaysOfWeek) {
          element.disabledDaysOfWeek = disabledDaysOfWeek;
        }
      });
      applyOptionalValue(this.isDateDisabled(), (isDateDisabled) => {
        if (element.isDateDisabled !== isDateDisabled) {
          element.isDateDisabled = isDateDisabled;
        }
      });
      applyOptionalValue(this.locale(), (locale) => {
        if (element.locale !== locale) {
          element.locale = locale;
        }
      });
      applyOptionalValue(this.firstDayOfWeek(), (firstDayOfWeek) => {
        const next = firstDayOfWeek as DsDatePickerFirstDayOfWeek;
        if (element.firstDayOfWeek !== next) {
          element.firstDayOfWeek = next;
        }
      });
      applyOptionalValue(this.captionLayout(), (captionLayout) => {
        if (element.captionLayout !== captionLayout) {
          element.captionLayout = captionLayout;
        }
      });
      applyOptionalBoolean(readFormUiBoolean(this.clearable()), (clearable) => {
        if (element.clearable !== clearable) {
          element.clearable = clearable;
        }
      });
      applyOptionalValue(this.clearLabel(), (clearLabel) => {
        if (element.clearLabel !== clearLabel) {
          element.clearLabel = clearLabel;
        }
      });
    });

    afterRenderEffect(() => {
      applyCalendarRenderDay(
        this.#host.nativeElement,
        this.renderDay(),
        this.dayTemplate()?.renderDay,
        this.#renderDayBinding,
      );
    });

    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const next = asDatePickerValue(this.value());
      if (isRangeMode(element)) {
        applyRangeValue(element, next);
        return;
      }
      if (element.value !== next) {
        element.value = next;
      }
    });
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsDatePickerChangeEventDetail>).detail;
    if (isRangeMode(this.#host.nativeElement)) {
      const start = detail?.startValue ?? '';
      const end = detail?.endValue ?? '';
      this.value.set(start && end ? `${start}/${end}` : '');
      return;
    }
    this.value.set(detail?.value ?? '');
  }

  onDsClose(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    this.touch.emit();
  }
}

function isRangeMode(element: DsDatePickerHost): boolean {
  return (element.mode ?? element.getAttribute('mode')) === 'range';
}

function asDatePickerValue(value: string | null | undefined): string {
  return typeof value === 'string' ? value : '';
}

function applyRangeValue(element: DsDatePickerHost, value: string): void {
  if (value === '') {
    element.startValue = '';
    element.endValue = '';
    return;
  }
  const separator = value.indexOf('/');
  if (separator <= 0 || separator !== value.lastIndexOf('/')) {
    return;
  }
  const start = value.slice(0, separator);
  const end = value.slice(separator + 1);
  if (!start || !end) {
    return;
  }
  element.startValue = start;
  element.endValue = end;
}
