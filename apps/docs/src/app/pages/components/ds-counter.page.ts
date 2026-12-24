import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-counter',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-counter">
      <div class="demo">
        <ds-counter
          id="docs-demo-counter"
          name="qty"
          label="Quantity"
          value="2"
          min="0"
          max="9"
          (ds-change)="onChange($event)"
        >
          <span slot="help">Choose a quantity from 0 to 9.</span>
        </ds-counter>
        <ds-counter label="Small" size="sm" value="1" min="0" max="5"></ds-counter>
        <ds-counter label="Disabled" value="3" disabled></ds-counter>
      </div>
      <pre id="docs-counter-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsCounterPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ value: number }>).detail;
    this.changeLog = `ds-change value=${detail.value}`;
  }
}
