import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type {
  DsTabChangeEventDetail,
  DsTabsActivation,
  DsTabsOrientation,
} from '@acme-ds/ui/tabs';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
} from '../internal/attributes.js';

interface DsTabsHost extends HTMLElement {
  activeTab: string;
  orientation: DsTabsOrientation;
  activation: DsTabsActivation;
  label: string;
  hiddenUntilFound: boolean;
}

/**
 * Standalone directive for `<ds-tabs>`.
 *
 * Tab semantics, overflow scrolling, and styles stay in `@acme-ds/ui`. This
 * directive types the host, keeps `activeTab` in sync with `ds-tab-change`,
 * and re-emits typed `dsTabChange` detail so Angular callers do not cast
 * `$event`. Tabs and panels project directly into the custom element slots.
 *
 * `activeTab` is a `model()` defaulting to `''`, so `[(activeTab)]` stays in
 * sync after click or keyboard selection. An empty model value skips the
 * host write so a static `active-tab` HTML attribute stays intact until
 * Angular binds a name. Bind `[(activeTab)]` when Angular should own that
 * state.
 *
 * `strictTemplates` rejects `[activeTab]` host bindings on `ds-*` tags
 * unless `CUSTOM_ELEMENTS_SCHEMA` is present, so the host property is
 * assigned in `afterRenderEffect`. Lit property setters schedule the
 * re-render. The host write is skipped when `element.activeTab` already
 * matches.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes such as `orientation="vertical"`,
 * `activation="manual"`, or `hidden-until-found`.
 *
 * Register `@acme-ds/ui/tabs/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-tabs',
  host: {
    '(ds-tab-change)': 'onDsTabChange($event)',
  },
})
export class DsTabsDirective {
  readonly activeTab = model('');
  readonly orientation = input<DsTabsOrientation | undefined>(undefined);
  readonly activation = input<DsTabsActivation | undefined>(undefined);
  readonly label = input<string | undefined>(undefined);
  readonly hiddenUntilFound = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly dsTabChange = output<DsTabChangeEventDetail>();

  readonly #host = inject<ElementRef<DsTabsHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      const next = this.activeTab();
      if (next && element.activeTab !== next) {
        element.activeTab = next;
      }
      applyOptionalValue(this.orientation(), (orientation) => {
        element.orientation = orientation;
      });
      applyOptionalValue(this.activation(), (activation) => {
        element.activation = activation;
      });
      applyOptionalValue(this.label(), (label) => {
        element.label = label;
      });
      applyOptionalBoolean(this.hiddenUntilFound(), (hiddenUntilFound) => {
        element.hiddenUntilFound = hiddenUntilFound;
      });
    });
  }

  onDsTabChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsTabChangeEventDetail>).detail;
    const next = detail?.name;
    if (typeof next === 'string' && this.activeTab() !== next) {
      this.activeTab.set(next);
    }
    if (detail) {
      this.dsTabChange.emit(detail);
    }
  }
}
