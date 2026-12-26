import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-accordion',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-accordion">
      <div class="demo stack">
        <ds-accordion id="docs-demo-accordion" (ds-toggle)="onToggle($event)">
          <ds-accordion-item heading="Shipping" open>
            Ships in 2–3 business days.
          </ds-accordion-item>
          <ds-accordion-item heading="Returns">
            Returns accepted within 30 days.
          </ds-accordion-item>
        </ds-accordion>
        <ds-accordion multiple heading-level="2">
          <ds-accordion-item heading="Multiple">
            More than one section can stay open.
          </ds-accordion-item>
          <ds-accordion-item heading="Also open" open>
            This section starts expanded.
          </ds-accordion-item>
        </ds-accordion>
        <ds-accordion hidden-until-found>
          <ds-accordion-item heading="Find in page" open>
            Closed panels can stay searchable.
          </ds-accordion-item>
          <ds-accordion-item heading="Hidden until found">
            Search for “return window” to expand this section.
          </ds-accordion-item>
        </ds-accordion>
      </div>
      <pre id="docs-accordion-log" aria-live="polite">{{ toggleLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsAccordionPage {
  protected toggleLog = 'No events yet.';

  protected onToggle(event: Event): void {
    const detail = (event as CustomEvent<{ open: boolean }>).detail;
    this.toggleLog = `ds-toggle open=${detail.open}`;
  }
}
