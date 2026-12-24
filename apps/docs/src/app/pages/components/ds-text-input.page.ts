import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-text-input',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-text-input">
      <div class="demo">
        <ds-text-input
          id="docs-demo-text-input"
          label="Email"
          type="email"
          placeholder="name@example.com"
          (ds-input)="onInput($event)"
        >
          <span slot="help">We’ll never share your email.</span>
        </ds-text-input>
        <ds-text-input label="Disabled" value="Locked" disabled></ds-text-input>
      </div>
      <pre id="docs-input-log" aria-live="polite">{{ inputLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsTextInputPage {
  protected inputLog = 'No events yet.';

  protected onInput(event: Event): void {
    const detail = (event as CustomEvent<{ value: string }>).detail;
    this.inputLog = `ds-input value=${detail.value}`;
  }
}
