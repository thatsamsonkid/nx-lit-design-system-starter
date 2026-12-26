import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-tooltip',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-tooltip">
      <div class="demo">
        <ds-tooltip content="Saves the current documentation settings">
          <ds-button>Save</ds-button>
        </ds-tooltip>
        <ds-tooltip content="Opens below the trigger" placement="bottom">
          <ds-button variant="secondary">More</ds-button>
        </ds-tooltip>
        <ds-tooltip mode="label" content="Close dialog">
          <button type="button">
            <span aria-hidden="true">×</span>
          </button>
        </ds-tooltip>
      </div>
    </docs-component-doc-layout>
  `,
})
export default class DsTooltipPage {}
