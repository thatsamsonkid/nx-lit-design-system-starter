import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-list',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-list">
      <div class="demo stack">
        <ds-list variant="divided" (ds-item-select)="onSelect($event)">
          <ds-list-item>
            <span slot="leading">●</span>
            Inbox
            <span slot="description">Primary mailbox</span>
            <span slot="trailing">12</span>
          </ds-list-item>
          <ds-list-item href="#docs-list-log">Sent</ds-list-item>
          <ds-list-item interactive>Archive</ds-list-item>
        </ds-list>
        <ds-list ordered variant="bordered">
          <ds-list-item>First step</ds-list-item>
          <ds-list-item>Second step</ds-list-item>
        </ds-list>
      </div>
      <pre id="docs-list-log" aria-live="polite">{{ selectLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsListPage {
  protected selectLog = 'No events yet.';

  protected onSelect(): void {
    this.selectLog = 'ds-item-select';
  }
}
