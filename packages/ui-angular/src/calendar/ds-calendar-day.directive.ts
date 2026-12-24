import {
  ApplicationRef,
  DestroyRef,
  Directive,
  TemplateRef,
  inject,
} from '@angular/core';
import type { DsCalendarDayContext } from '@acme-ds/ui/calendar';
import {
  CalendarDayTemplateAdapter,
  type DsCalendarDayTemplateContext,
} from '../internal/calendar-day-template.js';

/**
 * Adapts `<ng-template dsCalendarDay let-day>` into `<ds-calendar>`
 * `renderDay`. Parent `DsCalendarDirective` and `DsDatePickerDirective`
 * pick this template up through `contentChild`.
 *
 * Sparse `slot="day-YYYY-MM-DD"` projection still works when this template
 * is absent. Returning `null` from `renderDay` is unused here: every visible
 * cell is rendered through the cached embedded view.
 *
 * Import day context types from `@acme-ds/ui/calendar`. Do not import
 * `@acme-ds/ui/calendar/define` from this module.
 */
@Directive({
  selector: 'ng-template[dsCalendarDay]',
})
export class DsCalendarDayDirective {
  readonly templateRef =
    inject<TemplateRef<DsCalendarDayTemplateContext>>(TemplateRef);

  readonly #adapter = new CalendarDayTemplateAdapter(
    this.templateRef,
    inject(ApplicationRef),
  );

  readonly renderDay = (context: DsCalendarDayContext) =>
    this.#adapter.render(context);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.#adapter.destroy();
    });
  }

  static ngTemplateContextGuard(
    _directive: DsCalendarDayDirective,
    _context: unknown,
  ): _context is DsCalendarDayTemplateContext {
    return true;
  }
}
