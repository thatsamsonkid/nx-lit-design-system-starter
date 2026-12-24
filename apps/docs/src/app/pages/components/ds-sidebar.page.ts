import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-sidebar',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-sidebar">
      <div class="demo stack">
        <ds-sidebar collapsible label="Primary" style="min-height: 16rem">
          <strong slot="header">Acme</strong>
          <a href="#docs-sidebar-log">Overview</a>
          <a href="#docs-sidebar-log">Tokens</a>
          <button slot="footer" type="button">Sign out</button>
        </ds-sidebar>
        <ds-sidebar collapsed collapsible label="Collapsed">
          <strong slot="header">Acme</strong>
          <a href="#docs-sidebar-log">Overview</a>
        </ds-sidebar>
        <ds-sidebar side="end" label="End">
          <strong slot="header">Acme</strong>
          <a href="#docs-sidebar-log">Overview</a>
        </ds-sidebar>
        <div>
          <ds-button id="docs-open-sidebar" (ds-press)="openDrawer()">Open drawer</ds-button>
        </div>
        <ds-sidebar
          id="docs-demo-sidebar"
          mode="drawer"
          label="Primary"
          (ds-open-change)="onOpenChange($event)"
        >
          <strong slot="header">Acme</strong>
          <a href="#docs-sidebar-log">Overview</a>
          <a href="#docs-sidebar-log">Tokens</a>
        </ds-sidebar>
      </div>
      <pre id="docs-sidebar-log" aria-live="polite">{{ openLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsSidebarPage {
  protected openLog = 'No events yet.';

  protected openDrawer(): void {
    const sidebar = document.querySelector('#docs-demo-sidebar');
    if (sidebar && 'show' in sidebar && typeof sidebar.show === 'function') {
      sidebar.show();
    }
  }

  protected onOpenChange(event: Event): void {
    const detail = (event as CustomEvent<{ open: boolean; source: string }>).detail;
    this.openLog = `ds-open-change open=${detail.open} source=${detail.source}`;
  }
}
