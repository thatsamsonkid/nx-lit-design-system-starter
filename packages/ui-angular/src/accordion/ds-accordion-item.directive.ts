import {
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type {
  DsAccordionHeadingLevel,
  DsAccordionToggleEventDetail,
} from '@acme-ds/ui/accordion';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
} from '../internal/attributes.js';

interface DsAccordionItemHost extends HTMLElement {
  open: boolean;
  disabled: boolean;
  heading: string;
  headingLevel: DsAccordionHeadingLevel;
  hiddenUntilFound: boolean;
}

/**
 * Standalone directive for `<ds-accordion-item>`.
 *
 * Disclosure markup, keyboard navigation, and styles stay in `@acme-ds/ui`.
 * This directive types the host, keeps `open` in sync with `ds-toggle`, and
 * re-emits typed `dsToggle` detail so Angular callers do not cast `$event`.
 * Heading and panel content project directly into the custom element slots.
 *
 * `open` is a `model()` defaulting to `false`, so `[(open)]` stays in sync
 * after a header click. Because that model always has a boolean value, the
 * directive writes it on every render. Bind `[(open)]` (or `[open]`) when
 * Angular should own that state. A static `open` HTML attribute is
 * overwritten by the model default unless it is bound.
 *
 * `strictTemplates` rejects `[open]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so the host property is assigned in
 * `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes such as `heading="Shipping"`,
 * `heading-level="2"`, `disabled`, or `hidden-until-found`.
 *
 * Register `@acme-ds/ui/accordion/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-accordion-item',
  host: {
    '(ds-toggle)': 'onDsToggle($event)',
  },
})
export class DsAccordionItemDirective {
  readonly open = model(false);
  readonly disabled = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly heading = input<string | undefined>(undefined);
  readonly headingLevel = input(undefined, {
    transform: optionalNumberAttribute,
  });
  readonly hiddenUntilFound = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly dsToggle = output<DsAccordionToggleEventDetail>();

  readonly #host = inject<ElementRef<DsAccordionItemHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const nextOpen = asBoolean(this.open());
      if (element.open !== nextOpen) {
        element.open = nextOpen;
      }
      applyOptionalBoolean(this.disabled(), (disabled) => {
        element.disabled = disabled;
      });
      applyOptionalValue(this.heading(), (heading) => {
        element.heading = heading;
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

  onDsToggle(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsAccordionToggleEventDetail>).detail;
    if (detail && typeof detail.open === 'boolean' && this.open() !== detail.open) {
      this.open.set(detail.open);
    }
    if (detail) {
      this.dsToggle.emit(detail);
    }
  }
}

function asBoolean(value: unknown): boolean {
  return booleanAttribute(value);
}
