import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-switch',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-switch">
      <div class="demo">
        <ds-switch id="docs-demo-switch" (ds-change)="onChange($event)"
          >Airplane mode</ds-switch
        >
        <ds-switch checked>Already on</ds-switch>
        <ds-switch label-position="start">Label at start</ds-switch>
        <ds-switch disabled>Disabled</ds-switch>
        <ds-switch readonly checked>Readonly</ds-switch>
        <ds-switch invalid>Invalid</ds-switch>
      </div>
      <pre id="docs-switch-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsSwitchPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ checked: boolean }>).detail;
    this.changeLog = `ds-change checked=${String(detail.checked)}`;
  }
}
