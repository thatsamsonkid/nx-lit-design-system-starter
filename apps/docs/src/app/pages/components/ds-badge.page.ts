import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-badge',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-badge">
      <div class="demo">
        <ds-badge>Neutral</ds-badge>
        <ds-badge variant="accent">Accent</ds-badge>
        <ds-badge variant="success">Success</ds-badge>
        <ds-badge variant="warning">Warning</ds-badge>
        <ds-badge variant="danger">Danger</ds-badge>
        <ds-badge variant="info">Info</ds-badge>
        <ds-badge variant="success" subtle="false">Solid success</ds-badge>
        <ds-badge variant="warning" pill>Pill warning</ds-badge>
      </div>
    </docs-component-doc-layout>
  `,
})
export default class DsBadgePage {}
