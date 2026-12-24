import { Component, input, type OnDestroy } from '@angular/core';

/**
 * Fixture-only probe that records how many custom day views Angular created
 * and destroyed. Browser tests use the counts to prove the calendar day
 * template adapter does not leak embedded views.
 */
@Component({
  selector: 'app-calendar-day-probe',
  template: `<span class="custom-day" [attr.data-iso]="date()">{{
    label()
  }}</span>`,
})
export class CalendarDayProbe implements OnDestroy {
  static created = 0;
  static destroyed = 0;

  readonly date = input.required<string>();
  readonly label = input.required<string>();

  constructor() {
    CalendarDayProbe.created += 1;
  }

  ngOnDestroy(): void {
    CalendarDayProbe.destroyed += 1;
  }

  static reset(): void {
    CalendarDayProbe.created = 0;
    CalendarDayProbe.destroyed = 0;
  }

  static live(): number {
    return CalendarDayProbe.created - CalendarDayProbe.destroyed;
  }
}
