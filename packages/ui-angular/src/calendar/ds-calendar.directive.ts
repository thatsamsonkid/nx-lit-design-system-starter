import {
  Directive,
  ElementRef,
  afterRenderEffect,
  contentChild,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type {
  DsCalendarCaptionLayout,
  DsCalendarChangeEventDetail,
  DsCalendarDayContext,
  DsCalendarDayRenderResult,
  DsCalendarFirstDayOfWeek,
  DsCalendarMode,
  DsCalendarMonthChangeEventDetail,
} from '@acme-ds/ui/calendar';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
} from '../internal/attributes.js';
import { applyCalendarRenderDay } from '../internal/calendar-day-template.js';
import { DsCalendarDayDirective } from './ds-calendar-day.directive.js';

interface DsCalendarHost extends HTMLElement {
  mode: DsCalendarMode;
  value: string;
  startValue: string;
  endValue: string;
  months: number;
  min: string;
  max: string;
  minDays: number | undefined;
  maxDays: number | undefined;
  disabledDates: readonly string[] | undefined;
  disabledDaysOfWeek: readonly number[] | undefined;
  isDateDisabled: ((isoDate: string) => boolean) | undefined;
  locale: string;
  firstDayOfWeek: DsCalendarFirstDayOfWeek;
  captionLayout: DsCalendarCaptionLayout;
  disabled: boolean;
  readonly: boolean;
  label: string;
  renderDay:
    | ((context: DsCalendarDayContext) => DsCalendarDayRenderResult)
    | undefined;
}

/**
 * Standalone directive for `<ds-calendar>`.
 *
 * Calendar grid rendering, range selection, and keyboard navigation stay in
 * `@acme-ds/ui`. This directive types the host, syncs optional inputs in
 * `afterRenderEffect`, and re-emits typed `dsChange` / `dsMonthChange`
 * detail so Angular callers do not cast `$event`.
 *
 * `mode="single"` uses `value`. `mode="range"` uses `startValue` and
 * `endValue`. Those three fields are `model()`s so `[(value)]` /
 * `[(startValue)]` / `[(endValue)]` stay in sync after a user commit.
 * They default to `undefined` so omitted bindings never overwrite static
 * HTML attributes such as `value="2024-03-15"`.
 *
 * `strictTemplates` rejects `[value]` / `[disabled]` host bindings on
 * `ds-*` tags unless `CUSTOM_ELEMENTS_SCHEMA` is present, so those host
 * properties are assigned in `afterRenderEffect`. Lit property setters
 * schedule the re-render.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes. Number inputs coerce static
 * attribute strings and leave omitted values `undefined` rather than `NaN`.
 *
 * Custom day cells use projected `slot="day-YYYY-MM-DD"` content or
 * `<ng-template dsCalendarDay let-day>`. An explicit `[renderDay]` binding
 * takes precedence over the template. When neither is provided, `renderDay`
 * is left unset so named slots keep working.
 *
 * Register `@acme-ds/ui/calendar/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-calendar',
  host: {
    '(ds-change)': 'onDsChange($event)',
    '(ds-month-change)': 'onDsMonthChange($event)',
  },
})
export class DsCalendarDirective {
  readonly mode = input<DsCalendarMode | undefined>(undefined);
  readonly value = model<string | undefined>(undefined);
  readonly startValue = model<string | undefined>(undefined);
  readonly endValue = model<string | undefined>(undefined);
  readonly months = input(undefined, { transform: optionalNumberAttribute });
  readonly min = input<string | undefined>(undefined);
  readonly max = input<string | undefined>(undefined);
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
  readonly disabled = input(undefined, { transform: optionalBooleanAttribute });
  readonly readonly = input(undefined, { transform: optionalBooleanAttribute });
  readonly label = input<string | undefined>(undefined);
  readonly renderDay = input<
    | ((context: DsCalendarDayContext) => DsCalendarDayRenderResult)
    | undefined
  >(undefined);
  readonly dsChange = output<DsCalendarChangeEventDetail>();
  readonly dsMonthChange = output<DsCalendarMonthChangeEventDetail>();

  readonly dayTemplate = contentChild(DsCalendarDayDirective);

  readonly #host = inject<ElementRef<DsCalendarHost>>(ElementRef);
  readonly #renderDayBinding = { wrote: false };

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      applyOptionalValue(this.mode(), (mode) => {
        if (element.mode !== mode) {
          element.mode = mode;
        }
      });
      applyOptionalValue(this.months(), (months) => {
        if (element.months !== months) {
          element.months = months;
        }
      });
      applyOptionalValue(this.min(), (min) => {
        if (element.min !== min) {
          element.min = min;
        }
      });
      applyOptionalValue(this.max(), (max) => {
        if (element.max !== max) {
          element.max = max;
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
        const next = firstDayOfWeek as DsCalendarFirstDayOfWeek;
        if (element.firstDayOfWeek !== next) {
          element.firstDayOfWeek = next;
        }
      });
      applyOptionalValue(this.captionLayout(), (captionLayout) => {
        if (element.captionLayout !== captionLayout) {
          element.captionLayout = captionLayout;
        }
      });
      applyOptionalBoolean(this.disabled(), (disabled) => {
        if (element.disabled !== disabled) {
          element.disabled = disabled;
        }
      });
      applyOptionalBoolean(this.readonly(), (readonly) => {
        if (element.readonly !== readonly) {
          element.readonly = readonly;
        }
      });
      applyOptionalValue(this.label(), (label) => {
        if (element.label !== label) {
          element.label = label;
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
      applyOptionalValue(this.value(), (value) => {
        if (element.value !== value) {
          element.value = value;
        }
      });
      applyOptionalValue(this.startValue(), (startValue) => {
        if (element.startValue !== startValue) {
          element.startValue = startValue;
        }
      });
      applyOptionalValue(this.endValue(), (endValue) => {
        if (element.endValue !== endValue) {
          element.endValue = endValue;
        }
      });
    });
  }

  onDsChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsCalendarChangeEventDetail>).detail;
    if (!detail) {
      return;
    }
    if (detail.mode === 'range') {
      this.startValue.set(detail.startValue);
      this.endValue.set(detail.endValue);
      this.value.set('');
    } else {
      this.value.set(detail.value);
      this.startValue.set('');
      this.endValue.set('');
    }
    this.dsChange.emit(detail);
  }

  onDsMonthChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsCalendarMonthChangeEventDetail>)
      .detail;
    if (detail) {
      this.dsMonthChange.emit(detail);
    }
  }
}
