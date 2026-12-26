import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
} from '../internal/attributes.js';

interface DsTabHost extends HTMLElement {
  name: string;
  disabled: boolean;
}

/**
 * Minimal typed element directive for slotted `<ds-tab>` children.
 *
 * The parent `<ds-tabs>` owns selection and tabindex. `name` and `disabled`
 * default to `undefined` so an omitted binding does not overwrite a static
 * HTML attribute such as `name="profile"` or `disabled`.
 */
@Directive({
  selector: 'ds-tab',
})
export class DsTabDirective {
  readonly name = input<string | undefined>(undefined);
  readonly disabled = input(undefined, { transform: optionalBooleanAttribute });

  readonly #host = inject<ElementRef<DsTabHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      applyOptionalValue(this.name(), (name) => {
        element.name = name;
      });
      applyOptionalBoolean(this.disabled(), (disabled) => {
        element.disabled = disabled;
      });
    });
  }
}
