import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-progress',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-progress">
      <div class="demo stack">
        <ds-progress value="42" show-value>
          <span slot="label">Upload</span>
        </ds-progress>
        <ds-progress indeterminate>
          <span slot="label">Loading</span>
        </ds-progress>
        <ds-progress variant="ring" value="70">
          <span slot="label">Storage</span>
        </ds-progress>
        <ds-progress tone="success" value="100" show-value>
          <span slot="label">Complete</span>
        </ds-progress>
      </div>
    </docs-component-doc-layout>
  `,
})
export default class DsProgressPage {}
