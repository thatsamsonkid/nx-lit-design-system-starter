import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-spinner',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-spinner">
      <div class="demo">
        <ds-spinner size="xs" tone="accent"></ds-spinner>
        <ds-spinner size="sm" tone="accent"></ds-spinner>
        <ds-spinner size="md" tone="accent"></ds-spinner>
        <ds-spinner size="lg" tone="accent"></ds-spinner>
        <ds-spinner tone="success" label="Saved"></ds-spinner>
        <ds-button>
          <ds-spinner size="xs" tone="current" label="Saving"></ds-spinner>
          Saving
        </ds-button>
      </div>
    </docs-component-doc-layout>
  `,
})
export default class DsSpinnerPage {}
