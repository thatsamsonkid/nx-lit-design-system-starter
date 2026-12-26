import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-calendar',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-calendar">
      <div class="demo stack">
        <ds-calendar
          id="docs-demo-calendar"
          value="2024-03-15"
          label="Stay dates"
          (ds-change)="onChange($event)"
        ></ds-calendar>
        <ds-calendar
          mode="range"
          start-value="2024-03-10"
          end-value="2024-03-14"
          months="2"
          min-days="2"
          label="Booking window"
        ></ds-calendar>
        <ds-calendar
          value="2024-03-15"
          caption-layout="dropdown"
          locale="en-US"
          label="Dropdown caption"
        ></ds-calendar>
        <ds-calendar value="2024-03-15" label="Disabled" disabled></ds-calendar>
      </div>
      <pre id="docs-calendar-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsCalendarPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (
      event as CustomEvent<{ mode: string; value: string; startValue: string; endValue: string }>
    ).detail;
    this.changeLog = `ds-change mode=${detail.mode} value=${detail.value} start=${detail.startValue} end=${detail.endValue}`;
  }
}
