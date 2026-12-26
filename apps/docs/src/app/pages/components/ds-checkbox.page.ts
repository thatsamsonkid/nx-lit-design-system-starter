import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-checkbox',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-checkbox">
      <div class="demo">
        <ds-checkbox id="docs-demo-checkbox" (ds-change)="onChange($event)"
          >Accept terms</ds-checkbox
        >
        <ds-checkbox checked>Already checked</ds-checkbox>
        <ds-checkbox disabled>Disabled</ds-checkbox>
        <ds-checkbox readonly checked>Readonly</ds-checkbox>
        <ds-checkbox invalid>Invalid</ds-checkbox>
      </div>
      <pre id="docs-checkbox-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsCheckboxPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ checked: boolean }>).detail;
    this.changeLog = `ds-change checked=${String(detail.checked)}`;
  }
}
