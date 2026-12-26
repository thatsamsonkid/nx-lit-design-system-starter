import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-button',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-button">
      <div class="demo">
        <ds-button id="docs-demo-button" (ds-press)="onPress($event)">Press me</ds-button>
        <ds-button variant="secondary">Secondary</ds-button>
        <ds-button disabled>Disabled</ds-button>
        <ds-tooltip content="Available after the form is saved">
          <ds-button disabled focusable-when-disabled>Publish</ds-button>
        </ds-tooltip>
      </div>
      <pre id="docs-press-log" aria-live="polite">{{ pressLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsButtonPage {
  protected pressLog = 'No events yet.';

  protected onPress(event: Event): void {
    const detail = (event as CustomEvent<{ originalEvent: Event }>).detail;
    const source =
      event.target instanceof HTMLElement ? event.target.localName : 'unknown';
    this.pressLog = `ds-press from ${source} (${detail.originalEvent.type})`;
  }
}
