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
  DsDataTableColumn,
  DsDataTableDensity,
  DsDataTableRow,
  DsDataTableSelectable,
  DsDataTableSelectionChangeDetail,
  DsDataTableSortChangeDetail,
  DsDataTableSortingState,
} from '@acme-ds/ui/data-table';
import {
  applyOptionalBoolean,
  applyOptionalValue,
  optionalBooleanAttribute,
} from '../internal/attributes.js';

interface DsDataTableHost<T extends DsDataTableRow = DsDataTableRow>
  extends HTMLElement {
  columns: Array<DsDataTableColumn<T>>;
  rows: T[];
  sorting: DsDataTableSortingState;
  selectedRowIds: string[];
  rowIdKey?: string;
  getRowId?: (row: T, index: number) => string;
  caption: string;
  label: string;
  selectable: DsDataTableSelectable;
  stickyHeader: boolean;
  striped: boolean;
  density: DsDataTableDensity;
  loading: boolean;
  manualSorting: boolean;
  emptyText: string;
}

/**
 * Standalone generic directive for `<ds-data-table>`.
 *
 * Table markup, TanStack sorting, row selection, and styles stay in
 * `@acme-ds/ui`. This directive types the host, assigns JS-only
 * `columns` / `rows` / `getRowId` properties, keeps `sorting` and
 * `selectedRowIds` in sync with `ds-sort-change` / `ds-selection-change`,
 * and re-emits typed detail so Angular callers do not cast `$event`.
 * Toolbar, caption, empty, and loading content project directly onto the
 * custom element slots.
 *
 * `sorting` and `selectedRowIds` are `model()`s defaulting to `[]` (same
 * convention as `DsCarouselDirective.activeIndex`), so omitted bindings
 * still write those defaults. Bind `[(sorting)]` and `[(selectedRowIds)]`
 * when Angular should own that state. Host writes are skipped when the
 * element already matches (`sameSorting` / `sameStringArray`), so a
 * change event does not retrigger a second `ds-sort-change` or
 * `ds-selection-change`.
 *
 * `columns`, `rows`, `rowIdKey`, and `getRowId` are JS-only property
 * inputs defaulting to `undefined` so omitted bindings never overwrite
 * imperatively assigned values or the custom element's defaults.
 *
 * Optional configuration inputs default to `undefined` so omitted
 * bindings never overwrite static HTML attributes such as `striped`,
 * `sticky-header`, `manual-sorting`, `selectable="multi"`,
 * `density="compact"`, `caption="..."`, `label="..."`, or
 * `empty-text="..."`.
 *
 * `strictTemplates` rejects `[columns]` / `[rows]` host bindings on
 * `ds-*` tags unless `CUSTOM_ELEMENTS_SCHEMA` is present, so those host
 * properties are assigned in `afterRenderEffect`. Lit property setters
 * schedule the re-render.
 *
 * Register `@acme-ds/ui/data-table/define` in the browser through
 * `importDefineWhenBrowser` or consumer bootstrap. Do not import that
 * define entry from this module.
 */
@Directive({
  selector: 'ds-data-table',
  host: {
    '(ds-sort-change)': 'onDsSortChange($event)',
    '(ds-selection-change)': 'onDsSelectionChange($event)',
  },
})
export class DsDataTableDirective<
  T extends DsDataTableRow = DsDataTableRow,
> {
  readonly columns = input<Array<DsDataTableColumn<T>> | undefined>(undefined);
  readonly rows = input<T[] | undefined>(undefined);
  readonly rowIdKey = input<string | undefined>(undefined);
  readonly getRowId = input<((row: T, index: number) => string) | undefined>(
    undefined,
  );
  /**
   * Two-way sorting state. Defaults to `[]` when the binding is omitted,
   * matching `DsCarouselDirective.activeIndex`.
   */
  readonly sorting = model<DsDataTableSortingState>([]);
  /**
   * Two-way selected row ids. Defaults to `[]` when the binding is
   * omitted, matching `DsCarouselDirective.activeIndex`.
   */
  readonly selectedRowIds = model<string[]>([]);
  readonly caption = input<string | undefined>(undefined);
  readonly label = input<string | undefined>(undefined);
  readonly selectable = input<DsDataTableSelectable | undefined>(undefined);
  readonly stickyHeader = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly striped = input(undefined, { transform: optionalBooleanAttribute });
  readonly density = input<DsDataTableDensity | undefined>(undefined);
  readonly loading = input(undefined, { transform: optionalBooleanAttribute });
  readonly manualSorting = input(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly emptyText = input<string | undefined>(undefined);
  readonly dsSortChange = output<DsDataTableSortChangeDetail>();
  readonly dsSelectionChange = output<DsDataTableSelectionChangeDetail<T>>();

  readonly #host = inject<ElementRef<DsDataTableHost<T>>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      const element = this.#host.nativeElement;
      applyOptionalValue(this.columns(), (columns) => {
        if (element.columns !== columns) {
          element.columns = columns;
        }
      });
      applyOptionalValue(this.rows(), (rows) => {
        if (element.rows !== rows) {
          element.rows = rows;
        }
      });
      applyOptionalValue(this.rowIdKey(), (rowIdKey) => {
        element.rowIdKey = rowIdKey;
      });
      applyOptionalValue(this.getRowId(), (getRowId) => {
        if (element.getRowId !== getRowId) {
          element.getRowId = getRowId;
        }
      });
      const nextSorting = asSorting(this.sorting());
      if (!sameSorting(element.sorting, nextSorting)) {
        element.sorting = nextSorting.map((entry) => ({
          id: entry.id,
          desc: entry.desc,
        }));
      }
      const nextSelected = asStringArray(this.selectedRowIds());
      if (!sameStringArray(element.selectedRowIds, nextSelected)) {
        element.selectedRowIds = [...nextSelected];
      }
      applyOptionalValue(this.caption(), (caption) => {
        element.caption = caption;
      });
      applyOptionalValue(this.label(), (label) => {
        element.label = label;
      });
      applyOptionalValue(this.selectable(), (selectable) => {
        element.selectable = selectable;
      });
      applyOptionalBoolean(this.stickyHeader(), (stickyHeader) => {
        element.stickyHeader = stickyHeader;
      });
      applyOptionalBoolean(this.striped(), (striped) => {
        element.striped = striped;
      });
      applyOptionalValue(this.density(), (density) => {
        element.density = density;
      });
      applyOptionalBoolean(this.loading(), (loading) => {
        element.loading = loading;
      });
      applyOptionalBoolean(this.manualSorting(), (manualSorting) => {
        element.manualSorting = manualSorting;
      });
      applyOptionalValue(this.emptyText(), (emptyText) => {
        element.emptyText = emptyText;
      });
    });
  }

  onDsSortChange(event: Event): void {
    const detail = (event as CustomEvent<DsDataTableSortChangeDetail>).detail;
    const next = detail?.sorting;
    if (Array.isArray(next) && !sameSorting(this.sorting(), next)) {
      this.sorting.set(
        next.map((entry) => ({ id: entry.id, desc: entry.desc })),
      );
    }
    if (detail) {
      this.dsSortChange.emit(detail);
    }
  }

  onDsSelectionChange(event: Event): void {
    const detail = (
      event as CustomEvent<DsDataTableSelectionChangeDetail<T>>
    ).detail;
    const next = detail?.selectedRowIds;
    if (Array.isArray(next) && !sameStringArray(this.selectedRowIds(), next)) {
      this.selectedRowIds.set([...next]);
    }
    if (detail) {
      this.dsSelectionChange.emit(detail);
    }
  }
}

function asSorting(value: unknown): DsDataTableSortingState {
  return Array.isArray(value) ? (value as DsDataTableSortingState) : [];
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((entry): entry is string => typeof entry === 'string');
}

function sameSorting(
  left: readonly { id: string; desc: boolean }[] | undefined,
  right: readonly { id: string; desc: boolean }[] | undefined,
): boolean {
  const a = Array.isArray(left) ? left : [];
  const b = Array.isArray(right) ? right : [];
  return (
    a.length === b.length &&
    a.every((entry, index) => {
      const other = b[index];
      return (
        other !== undefined && entry.id === other.id && entry.desc === other.desc
      );
    })
  );
}

function sameStringArray(
  left: readonly string[] | undefined,
  right: readonly string[] | undefined,
): boolean {
  const a = Array.isArray(left) ? left : [];
  const b = Array.isArray(right) ? right : [];
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
