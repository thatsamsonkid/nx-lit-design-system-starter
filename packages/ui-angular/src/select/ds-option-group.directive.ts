import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';
import { optionalBooleanAttribute } from '../internal/attributes.js';

interface DsOptionGroupHost extends HTMLElement {
  label: string;
  disabled: boolean;
}

/**
 * Minimal typed element directive for slotted `<ds-option-group>` children.
 *
 * This is not a form control. The parent `<ds-select>` owns option discovery
 * and selection. `label` and `disabled` default to `undefined` so an omitted
 * binding does not overwrite a static HTML attribute such as `label="Citrus"`
 * or `disabled`.
 */
@Directive({
  selector: 'ds-option-group',
})
export class DsOptionGroupDirective {
  readonly label = input<string | undefined>(undefined);
  readonly disabled = input(undefined, { transform: optionalBooleanAttribute });

  readonly #host = inject<ElementRef<DsOptionGroupHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const label = this.label();
      if (label !== undefined) {
        element.label = label;
      }
      const disabled = this.disabled();
      if (disabled !== undefined) {
        element.disabled = disabled;
      }
    });
  }
}
