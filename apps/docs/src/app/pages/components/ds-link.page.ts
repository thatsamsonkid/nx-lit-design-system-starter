import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-link',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-link">
      <div class="demo">
        <ds-link id="docs-demo-link" href="#docs-press-log" (ds-press)="onPress($event)"
          >Default link</ds-link
        >
        <ds-link href="#docs-press-log" variant="subtle">Subtle</ds-link>
        <ds-link href="#docs-press-log" variant="danger">Danger</ds-link>
        <ds-link href="#docs-press-log" disabled>Disabled</ds-link>
      </div>
      <pre id="docs-press-log" aria-live="polite">{{ pressLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsLinkPage {
  protected pressLog = 'No events yet.';

  protected onPress(event: Event): void {
    event.preventDefault();
    const detail = (event as CustomEvent<{ originalEvent: Event }>).detail;
    const source =
      event.target instanceof HTMLElement ? event.target.localName : 'unknown';
    this.pressLog = `ds-press from ${source} (${detail.originalEvent.type})`;
  }
}
