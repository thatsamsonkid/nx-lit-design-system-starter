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
import type { DsTooltipMode } from '@acme-ds/ui/tooltip';

type DsTooltipPlacementInput = 'top' | 'bottom' | 'start' | 'end';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
} from '../internal/attributes.js';

interface DsTooltipHost extends HTMLElement {
  open: boolean;
  content: string;
  placement: DsTooltipPlacementInput;
  mode: DsTooltipMode;
  disabled: boolean;
  delay: number;
  hideDelay: number;
}

/**
 * Standalone directive for `<ds-tooltip>`.
 *
 * Positioning, delays, and styles stay in `@acme-ds/ui`. This directive
 * types the host, keeps `open` in sync with `ds-show` / `ds-hide`, and
 * re-emits typed outputs so Angular callers do not cast `$event`. The
 * trigger projects directly into the custom element default slot.
 *
 * `open` is a `model()` defaulting to `false`, so `[(open)]` stays in sync
 * after hover, focus, or Escape. Because that model always has a boolean
 * value, the directive writes it on every render. Bind `[(open)]` (or
 * `[open]`) when Angular should own that state. A static `open` HTML
 * attribute is overwritten by the model default unless it is bound.
 *
 * `strictTemplates` rejects `[open]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so the host property is assigned in
 * `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes such as `content="Save"`,
 * `placement="bottom"`, `mode="label"`, or `delay="0"`.
 *
 * Register `@acme-ds/ui/tooltip/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-tooltip',
  host: {
    '(ds-show)': 'onDsShow($event)',
    '(ds-hide)': 'onDsHide($event)',
  },
})
export class DsTooltipDirective {
  readonly open = model(false);
  readonly content = input<string | undefined>(undefined);
  readonly placement = input<DsTooltipPlacementInput | undefined>(undefined);
  readonly mode = input<DsTooltipMode | undefined>(undefined);
  readonly disabled = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly delay = input(undefined, { transform: optionalNumberAttribute });
  readonly hideDelay = input(undefined, { transform: optionalNumberAttribute });
  readonly dsShow = output<void>();
  readonly dsHide = output<void>();

  readonly #host = inject<ElementRef<DsTooltipHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const nextOpen = asBoolean(this.open());
      if (element.open !== nextOpen) {
        element.open = nextOpen;
      }
      applyOptionalValue(this.content(), (content) => {
        element.content = content;
      });
      applyOptionalValue(this.placement(), (placement) => {
        element.placement = placement;
      });
      applyOptionalValue(this.mode(), (mode) => {
        element.mode = mode;
      });
      applyOptionalBoolean(this.disabled(), (disabled) => {
        element.disabled = disabled;
      });
      applyOptionalValue(this.delay(), (delay) => {
        element.delay = delay;
      });
      applyOptionalValue(this.hideDelay(), (hideDelay) => {
        element.hideDelay = hideDelay;
      });
    });
  }

  onDsShow(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    if (!this.open()) {
      this.open.set(true);
    }
    this.dsShow.emit();
  }

  onDsHide(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    if (this.open()) {
      this.open.set(false);
    }
    this.dsHide.emit();
  }
}

function asBoolean(value: unknown): boolean {
  return booleanAttribute(value);
}
