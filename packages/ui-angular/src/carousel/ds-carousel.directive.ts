import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type { DsCarouselSlideChangeEventDetail } from '@acme-ds/ui/carousel';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
} from '../internal/attributes.js';

interface DsCarouselHost extends HTMLElement {
  activeIndex: number;
  loop: boolean;
  label: string;
  showControls: boolean;
  showIndicators: boolean;
  showCounter: boolean;
  prevLabel: string;
  nextLabel: string;
}

/**
 * Standalone directive for `<ds-carousel>`.
 *
 * Scroll-snap, keyboard navigation, ARIA, and styles stay in `@acme-ds/ui`.
 * This directive types the host, keeps `activeIndex` in sync with
 * `ds-slide-change`, and re-emits typed `dsSlideChange` detail so Angular
 * callers do not cast `$event`. Slides project directly into the custom
 * element default slot.
 *
 * `activeIndex` is a `model()` defaulting to `0`, so `[(activeIndex)]` stays
 * in sync after prev, next, indicator, keyboard, or scroll interaction.
 * Because that model always has a number value, the directive writes it on
 * every render. Bind `[(activeIndex)]` (or `[activeIndex]`) when Angular
 * should own that state. A static `active-index` HTML attribute is
 * overwritten by the model default unless it is bound.
 *
 * `strictTemplates` rejects `[activeIndex]` host bindings on `ds-*` tags
 * unless `CUSTOM_ELEMENTS_SCHEMA` is present, so the host property is
 * assigned in `afterRenderEffect`. Lit property setters schedule the
 * re-render. The host write is skipped when `element.activeIndex` already
 * matches, so a `ds-slide-change` update does not retrigger an extra
 * scroll or a second change event.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes such as `loop`, `label="Featured"`,
 * `show-controls="false"`, or `show-indicators="false"`. `show-controls="false"`
 * yields `false`; an omitted `showControls` stays `undefined` and leaves the
 * custom element's default `true` intact.
 *
 * Register `@acme-ds/ui/carousel/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-carousel',
  host: {
    '(ds-slide-change)': 'onDsSlideChange($event)',
  },
})
export class DsCarouselDirective {
  readonly activeIndex = model(0);
  readonly loop = input(undefined, { transform: optionalBooleanAttribute });
  readonly label = input<string | undefined>(undefined);
  readonly showControls = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly showIndicators = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly showCounter = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly prevLabel = input<string | undefined>(undefined);
  readonly nextLabel = input<string | undefined>(undefined);
  readonly dsSlideChange = output<DsCarouselSlideChangeEventDetail>();

  readonly #host = inject<ElementRef<DsCarouselHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const nextIndex = asIndex(this.activeIndex());
      if (element.activeIndex !== nextIndex) {
        element.activeIndex = nextIndex;
      }
      applyOptionalBoolean(this.loop(), (loop) => {
        element.loop = loop;
      });
      applyOptionalValue(this.label(), (label) => {
        element.label = label;
      });
      applyOptionalBoolean(this.showControls(), (showControls) => {
        element.showControls = showControls;
      });
      applyOptionalBoolean(this.showIndicators(), (showIndicators) => {
        element.showIndicators = showIndicators;
      });
      applyOptionalBoolean(this.showCounter(), (showCounter) => {
        element.showCounter = showCounter;
      });
      applyOptionalValue(this.prevLabel(), (prevLabel) => {
        element.prevLabel = prevLabel;
      });
      applyOptionalValue(this.nextLabel(), (nextLabel) => {
        element.nextLabel = nextLabel;
      });
    });
  }

  onDsSlideChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsCarouselSlideChangeEventDetail>)
      .detail;
    const next = detail?.index;
    if (typeof next === 'number' && Number.isFinite(next)) {
      if (this.activeIndex() !== next) {
        this.activeIndex.set(next);
      }
    }
    if (detail) {
      this.dsSlideChange.emit(detail);
    }
  }
}

function asIndex(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
