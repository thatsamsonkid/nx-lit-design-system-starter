import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';
import type { DsAccordionHeadingLevel } from '@acme-ds/ui/accordion';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
} from '../internal/attributes.js';

interface DsAccordionHost extends HTMLElement {
  multiple: boolean;
  headingLevel: DsAccordionHeadingLevel;
  hiddenUntilFound: boolean;
}

/**
 * Minimal typed element directive for `<ds-accordion>`.
 *
 * Disclosure coordination stays in `@acme-ds/ui`. Optional `multiple`,
 * `headingLevel`, and `hiddenUntilFound` default to `undefined` so omitted
 * bindings never overwrite static HTML attributes such as `multiple`,
 * `heading-level="2"`, or `hidden-until-found`.
 *
 * Register `@acme-ds/ui/accordion/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-accordion',
})
export class DsAccordionDirective {
  readonly multiple = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly headingLevel = input(undefined, {
    transform: optionalNumberAttribute,
  });
  readonly hiddenUntilFound = input(undefined, {
    transform: optionalBooleanAttribute,
  });

  readonly #host = inject<ElementRef<DsAccordionHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      applyOptionalBoolean(this.multiple(), (multiple) => {
        element.multiple = multiple;
      });
      applyOptionalValue(this.headingLevel(), (headingLevel) => {
        if (
          headingLevel === 2 ||
          headingLevel === 3 ||
          headingLevel === 4 ||
          headingLevel === 5 ||
          headingLevel === 6
        ) {
          element.headingLevel = headingLevel;
        }
      });
      applyOptionalBoolean(this.hiddenUntilFound(), (hiddenUntilFound) => {
        element.hiddenUntilFound = hiddenUntilFound;
      });
    });
  }
}
