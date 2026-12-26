import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-drawer',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-drawer">
      <div class="demo">
        <ds-button id="docs-open-drawer-end" (ds-press)="openDrawer('end')">Open end drawer</ds-button>
        <ds-button id="docs-open-drawer-start" (ds-press)="openDrawer('start')">Open start drawer</ds-button>
        <ds-button id="docs-open-drawer-bottom" (ds-press)="openDrawer('bottom')">Open bottom sheet</ds-button>
        <ds-drawer id="docs-demo-drawer" [attr.placement]="placement" (ds-close)="onClose($event)">
          <h2 slot="header">Filters</h2>
          Narrow the current documentation results.
          <ds-button slot="footer" variant="secondary" (ds-press)="closeDrawer()">Cancel</ds-button>
          <ds-button slot="footer" (ds-press)="closeDrawer()">Apply</ds-button>
        </ds-drawer>
        <ds-button id="docs-open-required-drawer" (ds-press)="openRequiredDrawer()">
          Open required drawer
        </ds-button>
        <ds-drawer
          id="docs-required-drawer"
          dismissible="false"
          label="Unsaved filters"
          (ds-dismiss-attempt)="onDismissAttempt($event)"
        >
          <h2 slot="header">Unsaved filters</h2>
          Escape and backdrop clicks stay blocked and fire ds-dismiss-attempt.
          <ds-button slot="footer" (ds-press)="closeRequiredDrawer()">Keep editing</ds-button>
        </ds-drawer>
      </div>
      <pre id="docs-drawer-log" aria-live="polite">{{ closeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsDrawerPage {
  protected closeLog = 'No events yet.';
  protected placement: 'bottom' | 'end' | 'start' = 'end';

  protected openDrawer(placement: 'bottom' | 'end' | 'start'): void {
    this.placement = placement;
    const drawer = document.querySelector('#docs-demo-drawer');
    if (drawer instanceof HTMLElement) {
      drawer.setAttribute('placement', placement);
    }
    if (drawer && 'showModal' in drawer && typeof drawer.showModal === 'function') {
      drawer.showModal();
    }
  }

  protected closeDrawer(): void {
    const drawer = document.querySelector('#docs-demo-drawer');
    if (drawer && 'close' in drawer && typeof drawer.close === 'function') {
      drawer.close();
    }
  }

  protected openRequiredDrawer(): void {
    const drawer = document.querySelector('#docs-required-drawer');
    if (drawer && 'showModal' in drawer && typeof drawer.showModal === 'function') {
      drawer.showModal();
    }
  }

  protected closeRequiredDrawer(): void {
    const drawer = document.querySelector('#docs-required-drawer');
    if (drawer && 'close' in drawer && typeof drawer.close === 'function') {
      drawer.close();
    }
  }

  protected onClose(event: Event): void {
    const detail = (event as CustomEvent<{ returnValue: string }>).detail;
    this.closeLog = `ds-close returnValue=${detail.returnValue}`;
  }

  protected onDismissAttempt(event: Event): void {
    const detail = (event as CustomEvent<{ source: string }>).detail;
    this.closeLog = `ds-dismiss-attempt source=${detail.source}`;
  }
}
