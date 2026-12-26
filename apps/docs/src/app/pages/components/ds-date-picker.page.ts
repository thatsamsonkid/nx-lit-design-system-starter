import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  afterNextRender,
  viewChild,
} from '@angular/core';
import type { ElementRef } from '@angular/core';
import type { DsDatePicker } from '@acme-ds/ui/date-picker';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-date-picker',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-date-picker">
      <div class="demo">
        <ds-date-picker
          id="docs-demo-date-picker"
          name="start"
          value="2024-03-15"
          label="Start date"
          (ds-change)="onChange($event)"
        >
          <span slot="help">Type a locale date or YYYY-MM-DD.</span>
        </ds-date-picker>
        <ds-date-picker
          value="2024-03-15"
          locale="en-US"
          clearable
          caption-layout="dropdown"
          label="Clearable date"
        ></ds-date-picker>
        <ds-date-picker
          locale="de-DE"
          label="German date"
        ></ds-date-picker>
        <ds-date-picker
          mode="range"
          start-value="2024-04-01"
          end-value="2024-04-05"
          months="2"
          min-days="2"
          label="Trip dates"
        >
          <span slot="day-2024-04-03">Hold</span>
        </ds-date-picker>
        <ds-date-picker
          #booking
          mode="range"
          start-value="2024-03-10"
          end-value="2024-03-16"
          label="Booking window"
        ></ds-date-picker>
        <ds-date-picker label="Disabled" value="2024-03-15" disabled></ds-date-picker>
      </div>
      <pre id="docs-date-picker-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsDatePickerPage {
  protected changeLog = 'No events yet.';
  private readonly booking = viewChild<ElementRef<DsDatePicker>>('booking');

  constructor() {
    afterNextRender(() => {
      const picker = this.booking()?.nativeElement;
      if (picker) {
        picker.disabledDates = ['2024-03-12', '2024-03-13'];
      }
    });
  }

  protected onChange(event: Event): void {
    const detail = (
      event as CustomEvent<{ value: string; startValue: string; endValue: string }>
    ).detail;
    this.changeLog = `ds-change value=${detail.value} start=${detail.startValue} end=${detail.endValue}`;
  }
}
