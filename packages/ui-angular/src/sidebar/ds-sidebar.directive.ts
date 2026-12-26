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
  DsSidebarCloseRequestEventDetail,
  DsSidebarCollapseChangeEventDetail,
  DsSidebarMode,
  DsSidebarOpenChangeEventDetail,
  DsSidebarSide,
} from '@acme-ds/ui/sidebar';
import {
  optionalBooleanAttribute,
  syncHostProperty,
} from '../internal/attributes.js';

interface DsSidebarHost extends HTMLElement {
  mode: DsSidebarMode;
  side: DsSidebarSide;
  open: boolean;
  collapsible: boolean;
  collapsed: boolean;
  label: string;
  dismissible: boolean;
  closeLabel: string;
  collapseLabel: string;
  expandLabel: string;
}

/**
 * Standalone directive for `<ds-sidebar>`.
 *
 * Rail layout, drawer dialog behavior, focus trapping, and styles stay in
 * `@acme-ds/ui`. This directive types the host, keeps `open` and `collapsed`
 * in sync with `ds-open-change` / `ds-collapse-change`, and re-emits typed
 * outputs so Angular callers do not cast `$event`. Header, default, and
 * footer content project directly into the custom element slots.
 *
 * `open` and `collapsed` are `model()`s defaulting to `false`, so `[(open)]`
 * and `[(collapsed)]` stay in sync after Escape, backdrop, close-button, or
 * rail-toggle interaction. Because those models always have a boolean value,
 * the directive writes them on every render. Bind `[(open)]` / `[(collapsed)]`
 * (or `[open]` / `[collapsed]`) when Angular should own that state. A static
 * `open` or `collapsed` HTML attribute is overwritten by the model default
 * unless it is bound.
 *
 * `strictTemplates` rejects `[open]` / `[collapsed]` host bindings on `ds-*`
 * tags unless `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties
 * are assigned in `afterRenderEffect`. Lit property setters schedule the
 * re-render.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes such as `mode="drawer"`,
 * `side="end"`, `collapsible`, or `dismissible="false"`. `dismissible="false"`
 * yields `false`; an omitted `dismissible` stays `undefined` and leaves the
 * custom element's default `true` intact.
 *
 * `dsRequestClose` re-emits the live cancelable `CustomEvent`. Angular
 * `output()` subscribers run synchronously during the host listener, so
 * `(dsRequestClose)="$event.preventDefault()"` keeps the drawer open.
 *
 * Register `@acme-ds/ui/sidebar/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-sidebar',
  host: {
    '(ds-open-change)': 'onDsOpenChange($event)',
    '(ds-collapse-change)': 'onDsCollapseChange($event)',
    '(ds-request-close)': 'onDsRequestClose($event)',
  },
})
export class DsSidebarDirective {
  readonly open = model(false);
  readonly collapsed = model(false);
  readonly mode = input<DsSidebarMode | undefined>(undefined);
  readonly side = input<DsSidebarSide | undefined>(undefined);
  readonly collapsible = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly label = input<string | undefined>(undefined);
  readonly dismissible = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly closeLabel = input<string | undefined>(undefined);
  readonly collapseLabel = input<string | undefined>(undefined);
  readonly expandLabel = input<string | undefined>(undefined);
  readonly dsOpenChange = output<DsSidebarOpenChangeEventDetail>();
  readonly dsCollapseChange = output<DsSidebarCollapseChangeEventDetail>();
  readonly dsRequestClose =
    output<CustomEvent<DsSidebarCloseRequestEventDetail>>();

  readonly #host = inject<ElementRef<DsSidebarHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      syncHostProperty(element, 'open', booleanAttribute(this.open()));
      syncHostProperty(
        element,
        'collapsed',
        booleanAttribute(this.collapsed()),
      );
      syncHostProperty(element, 'mode', this.mode());
      syncHostProperty(element, 'side', this.side());
      syncHostProperty(element, 'collapsible', this.collapsible());
      syncHostProperty(element, 'label', this.label());
      syncHostProperty(element, 'dismissible', this.dismissible());
      syncHostProperty(element, 'closeLabel', this.closeLabel());
      syncHostProperty(element, 'collapseLabel', this.collapseLabel());
      syncHostProperty(element, 'expandLabel', this.expandLabel());
    });
  }

  onDsOpenChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsSidebarOpenChangeEventDetail>)
      .detail;
    if (detail && typeof detail.open === 'boolean') {
      this.open.set(detail.open);
    }
    if (detail) {
      this.dsOpenChange.emit(detail);
    }
  }

  onDsCollapseChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsSidebarCollapseChangeEventDetail>)
      .detail;
    if (detail && typeof detail.collapsed === 'boolean') {
      this.collapsed.set(detail.collapsed);
    }
    if (detail) {
      this.dsCollapseChange.emit(detail);
    }
  }

  onDsRequestClose(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    this.dsRequestClose.emit(
      event as CustomEvent<DsSidebarCloseRequestEventDetail>,
    );
  }
}
