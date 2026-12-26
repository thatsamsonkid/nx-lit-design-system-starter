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
  DsDrawerCloseEventDetail,
  DsDrawerClosedEventDetail,
  DsDrawerDismissAttemptEventDetail,
  DsDrawerPlacement,
  DsDrawerRole,
} from '@acme-ds/ui/drawer';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
} from '../internal/attributes.js';

interface DsDrawerHost extends HTMLElement {
  open: boolean;
  placement: DsDrawerPlacement;
  label: string;
  dismissible: boolean;
  dialogRole: DsDrawerRole;
  closeLabel: string;
}

/**
 * Standalone directive for `<ds-drawer>`.
 *
 * Dialog markup, focus trapping, and styles stay in `@acme-ds/ui`. This
 * directive types the host, keeps `open` in sync with `ds-open` / `ds-close`,
 * and re-emits typed outputs so Angular callers do not cast `$event`. Header,
 * default, and footer content project directly into the custom element slots.
 *
 * `open` is a `model()` defaulting to `false`, so `[(open)]` stays in sync
 * after Escape, backdrop, close-button, or API dismissal. Because that model
 * always has a boolean value, the directive writes it on every render. Bind
 * `[(open)]` (or `[open]`) when Angular should own that state. A static
 * `open` HTML attribute is overwritten by the model default unless it is
 * bound.
 *
 * `strictTemplates` rejects `[open]` host bindings on `ds-*` tags unless
 * `CUSTOM_ELEMENTS_SCHEMA` is present, so the host property is assigned in
 * `afterRenderEffect`. Lit property setters schedule the re-render.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes such as `placement="bottom"`,
 * `dismissible="false"`, or `dialog-role="alertdialog"`.
 *
 * `dsRequestClose` re-emits the live cancelable `CustomEvent`. Angular
 * `output()` subscribers run synchronously during the host listener, so
 * `(dsRequestClose)="$event.preventDefault()"` keeps the drawer open.
 *
 * Register `@acme-ds/ui/drawer/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-drawer',
  host: {
    '(ds-open)': 'onDsOpen($event)',
    '(ds-request-close)': 'onDsRequestClose($event)',
    '(ds-close)': 'onDsClose($event)',
    '(ds-dismiss-attempt)': 'onDsDismissAttempt($event)',
  },
})
export class DsDrawerDirective {
  readonly open = model(false);
  readonly placement = input<DsDrawerPlacement | undefined>(undefined);
  readonly label = input<string | undefined>(undefined);
  readonly dismissible = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly dialogRole = input<DsDrawerRole | undefined>(undefined);
  readonly closeLabel = input<string | undefined>(undefined);
  readonly dsOpen = output<void>();
  readonly dsRequestClose = output<CustomEvent<DsDrawerCloseEventDetail>>();
  readonly dsClose = output<DsDrawerClosedEventDetail>();
  readonly dsDismissAttempt = output<DsDrawerDismissAttemptEventDetail>();

  readonly #host = inject<ElementRef<DsDrawerHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const nextOpen = asBoolean(this.open());
      if (element.open !== nextOpen) {
        element.open = nextOpen;
      }
      applyOptionalValue(this.placement(), (placement) => {
        element.placement = placement;
      });
      applyOptionalValue(this.label(), (label) => {
        element.label = label;
      });
      applyOptionalBoolean(this.dismissible(), (dismissible) => {
        element.dismissible = dismissible;
      });
      applyOptionalValue(this.dialogRole(), (dialogRole) => {
        element.dialogRole = dialogRole;
      });
      applyOptionalValue(this.closeLabel(), (closeLabel) => {
        element.closeLabel = closeLabel;
      });
    });
  }

  onDsOpen(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    if (!this.open()) {
      this.open.set(true);
    }
    this.dsOpen.emit();
  }

  onDsRequestClose(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    this.dsRequestClose.emit(event as CustomEvent<DsDrawerCloseEventDetail>);
  }

  onDsClose(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsDrawerClosedEventDetail>).detail;
    if (this.open()) {
      this.open.set(false);
    }
    if (detail) {
      this.dsClose.emit(detail);
    }
  }

  onDsDismissAttempt(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsDrawerDismissAttemptEventDetail>)
      .detail;
    if (detail) {
      this.dsDismissAttempt.emit(detail);
    }
  }
}

function asBoolean(value: unknown): boolean {
  return booleanAttribute(value);
}
