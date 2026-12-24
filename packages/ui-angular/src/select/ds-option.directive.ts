import {
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
} from '@angular/core';

interface DsOptionHost extends HTMLElement {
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
 * Minimal typed element directive for slotted `<ds-option>` children.
 *
 * This is not a form control. The parent `<ds-select>` owns `selected` and
 * `data-active`. `value` and `disabled` default to `undefined` so an omitted
 * binding does not overwrite a static HTML attribute such as `value="a"` or
 * `disabled`. `[value]="item.value"` and `value="a"` both assign the host
 * property once the Angular input is defined.
 *
 * Import option types from `@acme-ds/ui/select`. There is no separate
 * `./option` subpath.
 */
@Directive({
  selector: 'ds-option',
})
export class DsOptionDirective {
  readonly value = input<string | undefined>(undefined);
  readonly disabled = input(undefined, { transform: optionalBooleanAttribute });

  readonly #host = inject<ElementRef<DsOptionHost>>(ElementRef);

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
