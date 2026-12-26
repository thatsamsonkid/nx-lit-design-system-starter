import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-select',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-select">
      <div class="demo">
        <ds-select
          id="docs-demo-select"
          name="fruit"
          value="apple"
          placeholder="Choose a fruit"
          (ds-change)="onChange($event)"
        >
          <span slot="label">Fruit</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option value="pear">Pear</ds-option>
          <ds-option value="plum" disabled>Plum</ds-option>
        </ds-select>
        <ds-select placeholder="Choose a size" size="sm">
          <span slot="label">Small</span>
          <ds-option value="sm">Small</ds-option>
          <ds-option value="md">Medium</ds-option>
        </ds-select>
        <ds-select disabled value="apple">
          <span slot="label">Disabled</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option value="pear">Pear</ds-option>
        </ds-select>
        <ds-select readonly value="apple">
          <span slot="label">Readonly</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option value="pear">Pear</ds-option>
        </ds-select>
        <ds-select placeholder="Choose produce" (ds-change)="onChange($event)">
          <span slot="label">Grouped produce</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option-group label="Citrus">
            <ds-option value="lemon">Lemon</ds-option>
            <ds-option value="lime">Lime</ds-option>
          </ds-option-group>
          <ds-option-group label="Unavailable" disabled>
            <ds-option value="kiwi">Kiwi</ds-option>
          </ds-option-group>
        </ds-select>
        <ds-select multiple placeholder="Choose toppings" (ds-change)="onChange($event)">
          <span slot="label">Toppings</span>
          <ds-option value="cheese">Cheese</ds-option>
          <ds-option value="olives">Olives</ds-option>
          <ds-option value="pepper">Pepper</ds-option>
        </ds-select>
      </div>
      <pre id="docs-select-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
})
export default class DsSelectPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ value: string; values: string[] }>).detail;
    this.changeLog = `ds-change value=${detail.value} values=${detail.values.join(',')}`;
  }
}
