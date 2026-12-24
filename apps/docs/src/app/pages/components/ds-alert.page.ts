import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-alert',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-alert">
      <div class="demo stack">
        <ds-alert variant="info">A new version is available.</ds-alert>
        <ds-alert variant="success">Profile saved.</ds-alert>
        <ds-alert variant="warning">Your session expires soon.</ds-alert>
        <ds-alert variant="danger">Payment could not be processed.</ds-alert>
        <ds-alert variant="neutral" announce="off">Static page notice.</ds-alert>
        <ds-alert dismissible (ds-dismiss)="onDismiss($event)"
          >You can dismiss this alert.</ds-alert
        >
      </div>
      <pre id="docs-alert-log" aria-live="polite">{{ dismissLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsAlertPage {
  protected dismissLog = 'No events yet.';

  protected onDismiss(event: Event): void {
    this.dismissLog = `ds-dismiss defaultPrevented=${String(event.defaultPrevented)}`;
  }
}
