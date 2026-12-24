import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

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
          <span slot="help">Use YYYY-MM-DD.</span>
        </ds-date-picker>
        <ds-date-picker
          mode="range"
          start-value="2024-04-01"
          end-value="2024-04-05"
          label="Trip dates"
        ></ds-date-picker>
        <ds-date-picker label="Disabled" value="2024-03-15" disabled></ds-date-picker>
      </div>
      <pre id="docs-date-picker-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsDatePickerPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (
      event as CustomEvent<{ value: string; startValue: string; endValue: string }>
    ).detail;
    this.changeLog = `ds-change value=${detail.value} start=${detail.startValue} end=${detail.endValue}`;
  }
}
