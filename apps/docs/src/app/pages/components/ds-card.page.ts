import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-card',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-card">
      <div class="demo stack">
        <ds-card>
          <h2 slot="header">Outlined</h2>
          Default surface with a header and body.
        </ds-card>
        <ds-card variant="elevated">
          <h2 slot="header">Elevated</h2>
          Raised surface for featured content.
        </ds-card>
        <ds-card variant="subtle" interactive>
          <h2 slot="header">Interactive</h2>
          Hover and focus-within styles with an inner action.
          <ds-button slot="footer">Continue</ds-button>
        </ds-card>
      </div>
    </docs-component-doc-layout>
  `,
})
export default class DsCardPage {}
