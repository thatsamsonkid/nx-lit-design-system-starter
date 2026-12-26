import {
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type { DsPageChangeDetail } from '@acme-ds/ui/pagination';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
  optionalNumberAttribute,
} from '../internal/attributes.js';

interface DsPaginationHost extends HTMLElement {
  page: number;
  totalPages: number;
  totalItems: number | undefined;
  pageSize: number;
  siblingCount: number;
  boundaryCount: number;
  showEdges: boolean;
  disabled: boolean;
  label: string;
  compact: boolean;
}

/**
 * Standalone directive for `<ds-pagination>`.
 *
 * Pagination markup, windowing, and styles stay in `@acme-ds/ui`. This
 * directive only types the host, keeps `page` in sync with `ds-page-change`,
 * and re-emits typed `dsPageChange` detail so Angular callers do not cast
 * `$event`.
 *
 * `strictTemplates` rejects `[page]` / `[disabled]` host bindings on `ds-*`
 * tags unless `CUSTOM_ELEMENTS_SCHEMA` is present, so those host properties
 * are assigned in `afterRenderEffect`. Lit property setters schedule the
 * re-render.
 *
 * Optional configuration inputs default to `undefined` so omitted bindings
 * never overwrite static HTML attributes such as `total-pages="12"` or
 * `show-edges`. Number inputs coerce static attribute strings and leave
 * omitted values `undefined` rather than `NaN`.
 *
 * Register `@acme-ds/ui/pagination/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-pagination',
  host: {
    '(ds-page-change)': 'onDsPageChange($event)',
  },
})
export class DsPaginationDirective {
  readonly page = model(1);
  readonly totalPages = input(undefined, { transform: optionalNumberAttribute });
  readonly totalItems = input(undefined, { transform: optionalNumberAttribute });
  readonly pageSize = input(undefined, { transform: optionalNumberAttribute });
  readonly siblingCount = input(undefined, {
    transform: optionalNumberAttribute,
  });
  readonly boundaryCount = input(undefined, {
    transform: optionalNumberAttribute,
  });
  readonly showEdges = input(undefined, { transform: optionalBooleanAttribute });
  readonly disabled = input(undefined, { transform: optionalBooleanAttribute });
  readonly label = input<string | undefined>(undefined);
  readonly compact = input(undefined, { transform: optionalBooleanAttribute });
  readonly dsPageChange = output<DsPageChangeDetail>();

  readonly #host = inject<ElementRef<DsPaginationHost>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      element.page = asPage(this.page());
      applyOptionalValue(this.totalPages(), (totalPages) => {
        element.totalPages = totalPages;
      });
      applyOptionalValue(this.totalItems(), (totalItems) => {
        element.totalItems = totalItems;
      });
      applyOptionalValue(this.pageSize(), (pageSize) => {
        element.pageSize = pageSize;
      });
      applyOptionalValue(this.siblingCount(), (siblingCount) => {
        element.siblingCount = siblingCount;
      });
      applyOptionalValue(this.boundaryCount(), (boundaryCount) => {
        element.boundaryCount = boundaryCount;
      });
      applyOptionalBoolean(this.showEdges(), (showEdges) => {
        element.showEdges = showEdges;
      });
      applyOptionalBoolean(this.disabled(), (disabled) => {
        element.disabled = disabled;
      });
      applyOptionalValue(this.label(), (label) => {
        element.label = label;
      });
      applyOptionalBoolean(this.compact(), (compact) => {
        element.compact = compact;
      });
    });
  }

  onDsPageChange(event: Event): void {
    if (event.target !== this.#host.nativeElement) {
      return;
    }
    const detail = (event as CustomEvent<DsPageChangeDetail>).detail;
    const next = detail?.page;
    if (typeof next === 'number' && Number.isFinite(next)) {
      this.page.set(next);
    }
    if (detail) {
      this.dsPageChange.emit(detail);
    }
  }
}

function asPage(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 1;
}
