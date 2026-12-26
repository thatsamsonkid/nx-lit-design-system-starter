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

interface DsTabPanelHost extends HTMLElement {
  name: string;
  hiddenUntilFound: boolean;
}

/**
 * Minimal typed element directive for slotted `<ds-tab-panel>` children.
 *
 * The parent `<ds-tabs>` owns active and hidden state. `name` and
 * `hiddenUntilFound` default to `undefined` so an omitted binding does not
 * overwrite a static HTML attribute such as `name="profile"` or
 * `hidden-until-found`.
 */
@Directive({
  selector: 'ds-tab-panel',
})
export class DsTabPanelDirective {
  readonly name = input<string | undefined>(undefined);
  readonly hiddenUntilFound = input(undefined, {
    transform: optionalBooleanAttribute,
  });

  readonly #host = inject<ElementRef<DsTabPanelHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      applyOptionalValue(this.name(), (name) => {
        element.name = name;
      });
      applyOptionalBoolean(this.hiddenUntilFound(), (hiddenUntilFound) => {
        element.hiddenUntilFound = hiddenUntilFound;
      });
    });
  }
}
