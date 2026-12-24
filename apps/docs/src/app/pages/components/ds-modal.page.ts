import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-modal',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-modal">
      <div class="demo">
        <ds-button id="docs-open-modal" (ds-press)="openModal()">Open modal</ds-button>
        <ds-modal id="docs-demo-modal" (ds-close)="onClose($event)">
          <h2 slot="header">Confirm changes</h2>
          Save the current documentation settings?
          <ds-button slot="footer" variant="secondary" (ds-press)="closeModal()">Cancel</ds-button>
          <ds-button slot="footer" (ds-press)="closeModal()">Save</ds-button>
        </ds-modal>
      </div>
      <pre id="docs-modal-log" aria-live="polite">{{ closeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsModalPage {
  protected closeLog = 'No events yet.';

  protected openModal(): void {
    const modal = document.querySelector('#docs-demo-modal');
    if (modal && 'showModal' in modal && typeof modal.showModal === 'function') {
      modal.showModal();
    }
  }

  protected closeModal(): void {
    const modal = document.querySelector('#docs-demo-modal');
    if (modal && 'close' in modal && typeof modal.close === 'function') {
      modal.close();
    }
  }

  protected onClose(event: Event): void {
    const detail = (event as CustomEvent<{ returnValue: string }>).detail;
    this.closeLog = `ds-close returnValue=${detail.returnValue}`;
  }
}
