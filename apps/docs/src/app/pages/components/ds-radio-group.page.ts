import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-radio-group',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-radio-group">
      <div class="demo">
        <ds-radio-group
          id="docs-demo-radio-group"
          name="plan"
          value="starter"
          (ds-change)="onChange($event)"
        >
          <span slot="label">Plan</span>
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
          <ds-radio value="team">Team</ds-radio>
        </ds-radio-group>
        <ds-radio-group orientation="horizontal" value="pro">
          <span slot="label">Horizontal</span>
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
        <ds-radio-group disabled value="starter">
          <span slot="label">Disabled</span>
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
        <ds-radio-group readonly value="starter">
          <span slot="label">Readonly</span>
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
      </div>
      <pre id="docs-radio-group-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsRadioGroupPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ value: string }>).detail;
    this.changeLog = `ds-change value=${detail.value}`;
  }
}
