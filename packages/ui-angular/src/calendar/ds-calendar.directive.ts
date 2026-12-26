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
  optionalBooleanAttribute,
  optionalNumberAttribute,
  syncHostProperty,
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
      syncHostProperty(element, 'mode', this.mode());
      syncHostProperty(element, 'months', this.months());
      syncHostProperty(element, 'min', this.min());
      syncHostProperty(element, 'max', this.max());
      syncHostProperty(element, 'minDays', this.minDays());
      syncHostProperty(element, 'maxDays', this.maxDays());
      syncHostProperty(element, 'disabledDates', this.disabledDates());
      syncHostProperty(element, 'disabledDaysOfWeek', this.disabledDaysOfWeek());
      syncHostProperty(element, 'isDateDisabled', this.isDateDisabled());
      syncHostProperty(element, 'locale', this.locale());
      syncHostProperty(
        element,
        'firstDayOfWeek',
        this.firstDayOfWeek() as DsCalendarFirstDayOfWeek | undefined,
      );
      syncHostProperty(element, 'captionLayout', this.captionLayout());
      syncHostProperty(element, 'disabled', this.disabled());
      syncHostProperty(element, 'readonly', this.readonly());
      syncHostProperty(element, 'label', this.label());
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
      syncHostProperty(element, 'value', this.value());
      syncHostProperty(element, 'startValue', this.startValue());
      syncHostProperty(element, 'endValue', this.endValue());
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
