import {
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
} from '@angular/core';

interface DsRadioHost extends HTMLElement {
  value: string;
  disabled: boolean;
}

function optionalBooleanAttribute(value: unknown): boolean | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  return booleanAttribute(value);
}

/**
 * Minimal typed element directive for slotted `<ds-radio>` children.
 *
 * This is not a form control. The parent `<ds-radio-group>` owns `checked`
 * and `tabIndex`. `value` and `disabled` default to `undefined` so an omitted
 * binding does not overwrite a static HTML attribute such as `value="a"` or
 * `disabled`. `[value]="item.value"` and `value="a"` both assign the host
 * property once the Angular input is defined.
 */
@Directive({
  selector: 'ds-radio',
})
export class DsRadioDirective {
  readonly value = input<string | undefined>(undefined);
  readonly disabled = input(undefined, { transform: optionalBooleanAttribute });

  readonly #host = inject<ElementRef<DsRadioHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const value = this.value();
      if (value !== undefined) {
        element.value = value;
      }
      const disabled = this.disabled();
      if (disabled !== undefined) {
        element.disabled = disabled;
      }
    });
  }
}
