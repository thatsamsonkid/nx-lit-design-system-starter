import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-pagination',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-pagination">
      <div class="demo stack">
        <ds-pagination
          id="docs-demo-pagination"
          page="3"
          total-pages="12"
          show-edges
          (ds-page-change)="onChange($event)"
        >
          <span slot="summary">Showing 41–60 of 240</span>
          <ds-select slot="page-size" value="20">
            <span slot="label">Rows per page</span>
            <ds-option value="20">20</ds-option>
            <ds-option value="50">50</ds-option>
          </ds-select>
        </ds-pagination>
        <ds-pagination page="5" total-pages="10"></ds-pagination>
        <ds-pagination compact page="2" total-items="80" page-size="20"></ds-pagination>
        <ds-pagination page="1" total-pages="6" disabled></ds-pagination>
      </div>
      <pre id="docs-pagination-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsPaginationPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ page: number; previousPage: number }>).detail;
    this.changeLog = `ds-page-change page=${detail.page} previousPage=${detail.previousPage}`;
  }
}
