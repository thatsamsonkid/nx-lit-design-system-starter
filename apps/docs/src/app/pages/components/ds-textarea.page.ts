import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-textarea',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-textarea">
      <div class="demo">
        <ds-textarea
          id="docs-demo-textarea"
          label="Notes"
          placeholder="Write a short note"
          (ds-input)="onInput($event)"
        >
          <span slot="help">Keep it under 200 characters.</span>
        </ds-textarea>
        <ds-textarea label="Disabled" value="Locked" disabled></ds-textarea>
      </div>
      <pre id="docs-textarea-log" aria-live="polite">{{ inputLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsTextareaPage {
  protected inputLog = 'No events yet.';

  protected onInput(event: Event): void {
    const detail = (event as CustomEvent<{ value: string }>).detail;
    this.inputLog = `ds-input value=${detail.value}`;
  }
}
