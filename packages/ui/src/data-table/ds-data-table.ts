import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import {
  TableController,
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/lit-table';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsDataTableAlign = 'start' | 'center' | 'end';
export type DsDataTableDensity = 'comfortable' | 'compact';
export type DsDataTableSelectable = 'none' | 'single' | 'multi';
export type DsDataTableSortDirection = 'asc' | 'desc' | null;
export type DsDataTableSelectionSource = 'row' | 'select-all' | 'api';
export type DsDataTableFilterSource = 'global' | 'column' | 'api';
export type DsDataTableRow = object;
export type DsDataTableSortingState = SortingState;
export type DsDataTableColumnVisibilityState = ColumnVisibilityState;
export type DsDataTableCellRenderResult = TemplateResult | Node | string | null | undefined;

export type DsDataTableSortFn<T extends DsDataTableRow = DsDataTableRow> =
  | 'auto'
  | 'alphanumeric'
  | 'text'
  | 'datetime'
  | 'basic'
  | ((rowA: T, rowB: T, columnId: string) => number);

export interface DsDataTableColumn<T extends DsDataTableRow = DsDataTableRow> {
  /** Stable column id. Falls back to `key`, then `accessorKey`. */
  id?: string;
  /** Alias for `id` when a shorter field name is preferred. */
  key?: string;
  /** Visible header label. */
  header: string;
  /** Row field read when `accessorFn` is omitted. Defaults to `key` or `id`. */
  accessorKey?: string;
  /** Custom value reader. Receives the original row and its source index. */
  accessorFn?: (row: T, index: number) => unknown;
  /** When true, the header renders a sort button. */
  sortable?: boolean;
  /** Horizontal alignment for header and body cells. */
  align?: DsDataTableAlign;
  /** Built-in TanStack sort name or a row comparator. */
  sortFn?: DsDataTableSortFn<T>;
  /** Optional CSS min-width applied to the column cells. */
  minWidth?: string;
  /**
   * When false, the column is skipped by global and column filters.
   * Defaults to `true`.
   */
  filterable?: boolean;
  /**
   * When true, the column starts hidden unless `columnVisibility` overrides it.
   * Defaults to visible.
   */
  hidden?: boolean;
  /**
   * Optional text formatter. The return value is rendered as text, never HTML.
   * Defaults to a safe string conversion of the cell value.
   * Used when `renderCell` is omitted or returns `null` / `undefined`.
   */
  format?: (value: unknown, row: T) => string | number | null | undefined;
  /**
   * Optional safe cell renderer. Return a Lit `TemplateResult`, DOM `Node`,
   * or string. Strings render as escaped text. Never parse HTML strings.
   */
  renderCell?: (context: DsDataTableCellContext<T>) => DsDataTableCellRenderResult;
}

export interface DsDataTableCellContext<T extends DsDataTableRow = DsDataTableRow> {
  row: T;
  value: unknown;
  column: DsDataTableColumn<T>;
  rowIndex: number;
}

/**
 * One column filter. Maps 1:1 to TanStack `ColumnFiltersState` entries.
 * Empty `value` strings are treated as inactive and omitted from state.
 */
export interface DsDataTableColumnFilter {
  id: string;
  value: string;
}

export interface DsDataTableSortChangeDetail {
  sorting: DsDataTableSortingState;
  columnId?: string;
  direction?: DsDataTableSortDirection;
}

export interface DsDataTableSelectionChangeDetail<T extends DsDataTableRow = DsDataTableRow> {
  selectedRowIds: string[];
  selectedRows: T[];
  lastToggledId?: string;
  source: DsDataTableSelectionSource;
}

export interface DsDataTableFilterChangeDetail {
  globalFilter: string;
  columnFilters: DsDataTableColumnFilter[];
  source: DsDataTableFilterSource;
  columnId?: string;
}

export interface DsDataTableColumnVisibilityChangeDetail {
  columnVisibility: DsDataTableColumnVisibilityState;
  columnId?: string;
  visible?: boolean;
}

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
    datetime: sortFn_datetime,
    basic: sortFn_basic,
  },
  rowSelectionFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
  columnVisibilityFeature,
});

const DEFAULT_LABEL = 'Data table';
const DEFAULT_EMPTY = 'No rows to display.';
const DEFAULT_FILTERED_EMPTY = 'No rows match the current filters.';
const DEFAULT_LOADING = 'Loading table data…';

const SAFE_CSS_LENGTH_PATTERN = /^[0-9a-zA-Z.%(),\s+\-/*]+$/;

function sanitizeCssLength(value: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 64) {
    return undefined;
  }
  if (!SAFE_CSS_LENGTH_PATTERN.test(trimmed)) {
    return undefined;
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('url(') ||
    lower.includes('expression(') ||
    lower.includes('/*') ||
    lower.includes('*/')
  ) {
    return undefined;
  }
  return trimmed;
}

function readRowField(row: object, key: string): unknown {
  return Object.hasOwn(row, key) ? (row as Record<string, unknown>)[key] : undefined;
}

function columnId<T extends DsDataTableRow>(column: DsDataTableColumn<T>): string {
  return column.id || column.key || column.accessorKey || column.header;
}

function formatCellText(value: unknown): string {
  if (value == null) {
    return '';
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return '';
}

function selectionStateFromIds(ids: readonly string[]): RowSelectionState {
  const next = Object.create(null) as RowSelectionState;
  for (const id of ids) {
    next[id] = true;
  }
  return next;
}

function sameStringArray(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function normalizeColumnFilters(
  filters: readonly DsDataTableColumnFilter[] | undefined,
): DsDataTableColumnFilter[] {
  if (!Array.isArray(filters)) {
    return [];
  }
  const next: DsDataTableColumnFilter[] = [];
  const seen = new Set<string>();
  for (const filter of filters) {
    if (!filter || typeof filter.id !== 'string' || filter.id.length === 0) {
      continue;
    }
    const value = filter.value == null ? '' : String(filter.value);
    if (value.length === 0 || seen.has(filter.id)) {
      continue;
    }
    seen.add(filter.id);
    next.push({ id: filter.id, value });
  }
  return next;
}

function sameColumnFilters(
  left: readonly DsDataTableColumnFilter[],
  right: readonly DsDataTableColumnFilter[],
): boolean {
  return (
    left.length === right.length &&
    left.every((entry, index) => {
      const other = right[index];
      return other !== undefined && entry.id === other.id && entry.value === other.value;
    })
  );
}

function toTanstackColumnFilters(filters: readonly DsDataTableColumnFilter[]): ColumnFiltersState {
  return filters.map((filter) => ({ id: filter.id, value: filter.value }));
}

function ariaSortValue(sorted: false | 'asc' | 'desc'): 'none' | 'ascending' | 'descending' {
  if (sorted === 'asc') {
    return 'ascending';
  }
  if (sorted === 'desc') {
    return 'descending';
  }
  return 'none';
}

interface ColumnMeta<T extends DsDataTableRow> {
  id: string;
  column: DsDataTableColumn<T>;
  alignClass: string;
  minWidthStyle: string | undefined;
}

/**
 * Semantic data table powered by TanStack Table for sorting, filtering,
 * column visibility, and row selection.
 *
 * Import `@acme-ds/ui/data-table` for the class, then
 * `@acme-ds/ui/data-table/define` to register `<ds-data-table>`.
 * `columns` and `rows` are JavaScript properties, never JSON attributes.
 * Row identity uses `getRowId`, then `rowIdKey`, then a row `id` field, then
 * the source index. Compose pagination with `<ds-pagination>` rather than
 * embedding page controls in the table. Filtering and column visibility are
 * controlled properties; call `setGlobalFilter`, `setColumnFilter`,
 * `setColumnVisibility`, or `toggleColumnVisibility` from host UI.
 *
 * @tagname ds-data-table
 *
 * @slot toolbar - Optional content above the table, such as filters or actions.
 * @slot caption - Optional rich caption. Falls back to the `caption` property.
 * @slot empty - Empty state shown when `rows` is empty, or when filters match no rows, and `loading` is false.
 * @slot loading - Loading state shown when `loading` is true.
 *
 * @csspart container - Outer table stack, including toolbar and status regions.
 * @csspart toolbar - Toolbar slot container.
 * @csspart region - Keyboard-scrollable overflow region around the table.
 * @csspart table - Native `<table>` element.
 * @csspart header - Native `<thead>` element.
 * @csspart body - Native `<tbody>` element.
 * @csspart empty - Empty-state container.
 * @csspart loading - Loading-state container.
 *
 * @cssprop --ds-color-bg - Table and sticky-header background.
 * @cssprop --ds-color-bg-subtle - Striped row, hover, and toolbar surface.
 * @cssprop --ds-color-fg - Table text color.
 * @cssprop --ds-color-muted - Empty, loading, and sort-indicator color.
 * @cssprop --ds-color-border - Table and cell borders.
 * @cssprop --ds-color-border-strong - Header border.
 * @cssprop --ds-color-accent - Selected-row accent.
 * @cssprop --ds-color-accent-subtle - Selected-row fill.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-1 - Compact cell padding.
 * @cssprop --ds-space-2 - Default gap and compact padding.
 * @cssprop --ds-space-3 - Comfortable cell padding.
 * @cssprop --ds-space-4 - Empty and loading padding.
 * @cssprop --ds-radius-md - Container radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Compact and status text size.
 * @cssprop --ds-font-size-md - Default cell size.
 * @cssprop --ds-font-weight-semibold - Header weight.
 * @cssprop --ds-line-height - Text line height.
 *
 * @fires {CustomEvent<DsDataTableSortChangeDetail>} ds-sort-change - Fired after the user changes sorting. `sorting` is the TanStack sorting state.
 * @fires {CustomEvent<DsDataTableSelectionChangeDetail>} ds-selection-change - Fired after row selection changes, including when invalid or excess ids are pruned. `source` is `row`, `select-all`, or `api`.
 * @fires {CustomEvent<DsDataTableFilterChangeDetail>} ds-filter-change - Fired after `setGlobalFilter`, `setColumnFilter`, or `setColumnFilters`. Detail uses `DsDataTable*` types, never raw TanStack internals.
 * @fires {CustomEvent<DsDataTableColumnVisibilityChangeDetail>} ds-column-visibility-change - Fired after `setColumnVisibility` or `toggleColumnVisibility`.
 */
export class DsDataTable<T extends DsDataTableRow = DsDataTableRow> extends LitElement {
  static override styles = css`
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      max-width: 100%;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      font-size: var(--ds-font-size-md, 1rem);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    .container {
      display: grid;
      gap: var(--ds-space-3, 0.75rem);
      min-width: 0;
      max-width: 100%;
    }

    .toolbar:not(.has-content) {
      display: none;
    }

    .region {
      min-width: 0;
      max-width: 100%;
      overflow: auto;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
    }

    .region:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    table {
      width: 100%;
      min-width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      background: var(--ds-color-bg, #ffffff);
    }

    caption {
      caption-side: top;
      padding: var(--ds-space-3, 0.75rem);
      text-align: start;
      font-weight: var(--ds-font-weight-semibold, 600);
      color: var(--ds-color-fg, #111827);
    }

    th,
    td {
      padding: var(--ds-space-3, 0.75rem);
      text-align: start;
      vertical-align: middle;
      border-bottom: 1px solid var(--ds-color-border, #d1d5db);
      background: var(--ds-color-bg, #ffffff);
    }

    th {
      font-weight: var(--ds-font-weight-semibold, 600);
      color: var(--ds-color-fg, #111827);
      border-bottom-color: var(--ds-color-border-strong, #6b7280);
      white-space: nowrap;
    }

    :host([density='compact']) th,
    :host([density='compact']) td {
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    :host([striped]) tbody tr:nth-child(even) td {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    :host([striped]) tbody tr[aria-selected='true']:nth-child(even) td,
    tbody tr[aria-selected='true'] td {
      background: var(--ds-color-accent-subtle, #dbeafe);
    }

    :host([sticky-header]) thead th {
      position: sticky;
      top: 0;
      z-index: 1;
      background: var(--ds-color-bg, #ffffff);
      box-shadow: inset 0 -1px 0 var(--ds-color-border-strong, #6b7280);
    }

    .align-center {
      text-align: center;
    }

    .align-end {
      text-align: end;
    }

    .select-cell {
      width: 2.5rem;
      text-align: center;
    }

    .sort-button {
      display: inline-flex;
      align-items: center;
      gap: var(--ds-space-1, 0.25rem);
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-weight: inherit;
      cursor: pointer;
    }

    .sort-button:focus-visible,
    input:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .sort-indicator {
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    .status {
      padding: var(--ds-space-4, 1rem);
      color: var(--ds-color-muted, #4b5563);
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    [hidden] {
      display: none;
    }

    @media (forced-colors: active) {
      .region,
      table,
      th,
      td,
      caption {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }

      tbody tr[aria-selected='true'] td {
        background: Highlight;
        color: HighlightText;
      }

      .region:focus-visible,
      .sort-button:focus-visible,
      input:focus-visible {
        outline-color: Highlight;
      }

      .sort-indicator,
      .status {
        color: CanvasText;
      }
    }
  `;

  /** Column definitions. JavaScript property only; never a JSON attribute. */
  @property({ attribute: false })
  columns: Array<DsDataTableColumn<T>> = [];

  /** Row data. JavaScript property only; never a JSON attribute. */
  @property({ attribute: false })
  rows: T[] = [];

  /** Controlled or initial sorting state. */
  @property({ attribute: false })
  sorting: DsDataTableSortingState = [];

  /** Selected row ids, synced with TanStack row selection. */
  @property({ attribute: false })
  selectedRowIds: string[] = [];

  /**
   * Case-insensitive global filter across filterable columns.
   * Empty string disables the global filter.
   */
  @property({ attribute: 'global-filter' })
  globalFilter = '';

  /**
   * Column filters as `{ id, value }` entries. JavaScript property only.
   * Maps cleanly to TanStack `ColumnFiltersState`. Empty values are ignored.
   */
  @property({ attribute: false })
  columnFilters: DsDataTableColumnFilter[] = [];

  /**
   * Column visibility map. `false` hides the column. Missing keys stay visible
   * unless the column definition sets `hidden: true`.
   */
  @property({ attribute: false })
  columnVisibility: DsDataTableColumnVisibilityState = {};

  /** Optional row field used as the stable row id. */
  @property({ attribute: false })
  rowIdKey?: string;

  /** Optional callback that returns a stable row id. Wins over `rowIdKey`. */
  @property({ attribute: false })
  getRowId?: (row: T, index: number) => string;

  /** Visible caption text. The `caption` slot overrides this when filled. */
  @property()
  caption = '';

  /** Accessible name used when no caption is available. */
  @property()
  label = '';

  /** Row selection mode. */
  @property({ reflect: true })
  selectable: DsDataTableSelectable = 'none';

  /** Pins the header while the overflow region scrolls vertically. */
  @property({ type: Boolean, reflect: true, attribute: 'sticky-header' })
  stickyHeader = false;

  /** Alternating row backgrounds. */
  @property({ type: Boolean, reflect: true })
  striped = false;

  /** Cell padding density. */
  @property({ reflect: true })
  density: DsDataTableDensity = 'comfortable';

  /** Marks the table busy and shows the loading state. */
  @property({ type: Boolean, reflect: true })
  loading = false;

  /** When true, sorting emits `ds-sort-change` without reordering `rows`. */
  @property({ type: Boolean, reflect: true, attribute: 'manual-sorting' })
  manualSorting = false;

  /** Fallback empty copy when the `empty` slot is unused. */
  @property({ attribute: 'empty-text' })
  emptyText = DEFAULT_EMPTY;

  /**
   * Empty copy when `rows` has items but filters match none.
   * Falls back to the `empty` slot when that slot is filled.
   */
  @property({ attribute: 'filtered-empty-text' })
  filteredEmptyText = DEFAULT_FILTERED_EMPTY;

  /** @internal */
  @state()
  private captionSlotFilled = false;

  /** @internal */
  @state()
  private emptySlotFilled = false;

  /** @internal */
  @state()
  private loadingSlotFilled = false;

  /** @internal */
  @state()
  private toolbarSlotFilled = false;

  /** @internal */
  private readonly tableController = new TableController<typeof features, T>(this);

  /** @internal */
  private readonly radioGroupName = createId('ds-data-table');

  /** @internal */
  private syncingFromTable = false;

  /** @internal */
  private pendingPruneSelectionEmit = false;

  /** @internal */
  private rowIdentityVersion = 0;

  /** @internal */
  private cachedTableRows: T[] = [];

  /** @internal */
  private cachedTableRowsRef: T[] | null = null;

  /** @internal */
  private cachedRowIdentityVersion = -1;

  /** @internal */
  private visibleRowIds: string[] = [];

  /** @internal */
  #cachedColumnsRef: Array<DsDataTableColumn<T>> | null = null;

  /** @internal */
  #cachedTanstackColumns: Array<ColumnDef<typeof features, T>> = [];

  /** @internal */
  #cachedColumnMeta: Map<string, ColumnMeta<T>> = new Map();

  /** @internal */
  #cachedSelectedIdsRef: string[] | null = null;

  /** @internal */
  #cachedSelectedIdSet: ReadonlySet<string> = new Set();

  /** @internal */
  #cachedRowSelectionState: RowSelectionState = Object.create(null) as RowSelectionState;

  /** @internal */
  #cachedColumnFiltersRef: DsDataTableColumnFilter[] | null = null;

  /** @internal */
  #cachedNormalizedColumnFilters: DsDataTableColumnFilter[] = [];

  /** @internal */
  #cachedTanstackColumnFilters: ColumnFiltersState = [];

  /** @internal */
  #cachedVisibilityColumnsRef: Array<DsDataTableColumn<T>> | null = null;

  /** @internal */
  #cachedVisibilityInputRef: DsDataTableColumnVisibilityState | null = null;

  /** @internal */
  #cachedResolvedVisibility: DsDataTableColumnVisibilityState = {};

  /** @internal */
  #cachedFirstVisibleColumn: DsDataTableColumn<T> | undefined = undefined;

  /** @internal */
  #selectedVisibleCount = 0;

  /** @internal */
  readonly #getTableRowId = (row: T, index: number): string => this.#resolveRowId(row, index);

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('getRowId') || changed.has('rowIdKey')) {
      this.rowIdentityVersion += 1;
    }
    if (
      changed.has('rows') ||
      changed.has('selectedRowIds') ||
      changed.has('selectable') ||
      changed.has('rowIdKey') ||
      changed.has('getRowId')
    ) {
      this.#pruneSelection();
    }
  }

  override updated(): void {
    this.#emitPrunedSelectionIfNeeded();
    const selectAll = this.renderRoot.querySelector<HTMLInputElement>('[data-select-all]');
    if (selectAll) {
      const selectableCount = this.visibleRowIds.length;
      selectAll.indeterminate =
        this.#selectedVisibleCount > 0 && this.#selectedVisibleCount < selectableCount;
    }
  }

  protected override render() {
    this.#syncColumnsCache();
    this.#syncSelectionCache();
    this.#syncColumnFiltersCache();
    this.#syncVisibilityCache();

    const table = this.tableController.table(
      {
        features,
        columns: this.#cachedTanstackColumns,
        data: this.#dataForTable(),
        getRowId: this.#getTableRowId,
        manualSorting: this.manualSorting,
        enableSorting: true,
        enableSortingRemoval: true,
        enableRowSelection: this.selectable !== 'none',
        enableMultiRowSelection: this.selectable === 'multi',
        enableFilters: true,
        enableColumnFilters: true,
        enableGlobalFilter: true,
        enableHiding: true,
        globalFilterFn: 'includesString',
        state: {
          sorting: this.sorting,
          rowSelection: this.#cachedRowSelectionState,
          globalFilter: this.globalFilter,
          columnFilters: this.#cachedTanstackColumnFilters,
          columnVisibility: this.#cachedResolvedVisibility,
        },
      },
      (tableState) => ({
        sorting: tableState.sorting,
        rowSelection: tableState.rowSelection,
        globalFilter: tableState.globalFilter,
        columnFilters: tableState.columnFilters,
        columnVisibility: tableState.columnVisibility,
      }),
    );

    const captionText = this.caption.trim();
    const showCaption = this.captionSlotFilled || captionText.length > 0;
    const regionLabel = captionText || this.label.trim() || DEFAULT_LABEL;
    const tableLabel = showCaption ? undefined : this.label.trim() || DEFAULT_LABEL;
    const visibleRows = this.loading ? [] : table.getRowModel().rows;
    const selectedSet = this.#cachedSelectedIdSet;
    const visibleRowIds: string[] = [];
    let selectedVisibleCount = 0;
    for (const row of visibleRows) {
      const id = row.id;
      visibleRowIds.push(id);
      if (selectedSet.has(id)) {
        selectedVisibleCount += 1;
      }
    }
    this.visibleRowIds = visibleRowIds;
    this.#selectedVisibleCount = selectedVisibleCount;
    const selectAllChecked =
      visibleRowIds.length > 0 && selectedVisibleCount === visibleRowIds.length;
    const columnMeta = this.#cachedColumnMeta;
    const labelColumn = this.#cachedFirstVisibleColumn;
    const showEmpty = !this.loading && this.rows.length === 0;
    const showFilteredEmpty = !this.loading && this.rows.length > 0 && visibleRows.length === 0;
    const visibleColumnCount = table.getVisibleLeafColumns().length;
    const columnCount = visibleColumnCount + (this.selectable === 'none' ? 0 : 1);
    const bodyRowCount = this.loading || showEmpty || showFilteredEmpty ? 1 : visibleRows.length;
    const ariaColCount = Math.max(columnCount, 1);
    const ariaRowCount = 1 + bodyRowCount;

    return html`
      <div class="container" part="container">
        <div
          class="toolbar ${this.toolbarSlotFilled ? 'has-content' : ''}"
          part="toolbar"
          ?hidden=${!this.toolbarSlotFilled}
        >
          <slot name="toolbar" @slotchange=${this.#onToolbarSlotChange}></slot>
        </div>

        <div
          class="region"
          part="region"
          role="region"
          tabindex="0"
          aria-label=${regionLabel}
          aria-busy=${this.loading ? 'true' : 'false'}
        >
          <table
            part="table"
            aria-label=${ifDefined(tableLabel)}
            aria-busy=${this.loading ? 'true' : 'false'}
            aria-colcount=${ariaColCount}
            aria-rowcount=${ariaRowCount}
          >
            ${showCaption
              ? html`<caption>
                  <slot name="caption" @slotchange=${this.#onCaptionSlotChange}
                    >${captionText}</slot
                  >
                </caption>`
              : html`<slot
                  name="caption"
                  hidden
                  @slotchange=${this.#onCaptionSlotChange}
                ></slot>`}
            <thead part="header">
              ${table.getHeaderGroups().map(
                (headerGroup) => html`
                  <tr>
                    ${this.selectable === 'none'
                      ? nothing
                      : html`<th class="select-cell" scope="col">
                          ${this.selectable === 'multi'
                            ? html`<input
                                type="checkbox"
                                data-select-all
                                aria-label="Select all rows"
                                .checked=${selectAllChecked}
                                ?disabled=${this.loading || visibleRowIds.length === 0}
                                @change=${this.#onSelectAllChange}
                              />`
                            : html`<span class="visually-hidden">Select row</span>`}
                        </th>`}
                    ${headerGroup.headers.map((header) => {
                      const meta = columnMeta.get(header.column.id);
                      const column = meta?.column;
                      const sortable = Boolean(column?.sortable) && header.column.getCanSort();
                      const sorted = header.column.getIsSorted();
                      return html`<th
                        scope="col"
                        class=${meta?.alignClass ?? ''}
                        style=${ifDefined(meta?.minWidthStyle)}
                        aria-sort=${ifDefined(sortable ? ariaSortValue(sorted) : undefined)}
                      >
                        ${sortable
                          ? html`<button
                              type="button"
                              class="sort-button"
                              data-column-id=${header.column.id}
                              aria-label=${this.#sortButtonLabel(column?.header ?? header.column.id, sorted)}
                              @click=${this.#onSortButtonClick}
                            >
                              ${column?.header ?? header.column.id}
                              <span class="sort-indicator" aria-hidden="true"
                                >${sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : '↕'}</span
                              >
                            </button>`
                          : html`${column?.header ?? header.column.id}`}
                      </th>`;
                    })}
                  </tr>
                `,
              )}
            </thead>
            <tbody part="body">
              ${this.loading
                ? html`<tr>
                    <td class="status" colspan=${Math.max(columnCount, 1)}>
                      <div part="loading" aria-live="polite">
                        <slot name="loading" @slotchange=${this.#onLoadingSlotChange}
                          >${this.loadingSlotFilled ? nothing : DEFAULT_LOADING}</slot
                        >
                      </div>
                    </td>
                  </tr>`
                : showEmpty || showFilteredEmpty
                  ? html`<tr>
                      <td class="status" colspan=${Math.max(columnCount, 1)}>
                        <div part="empty" aria-live="polite">
                          <slot name="empty" @slotchange=${this.#onEmptySlotChange}
                            >${this.emptySlotFilled
                              ? nothing
                              : showFilteredEmpty
                                ? this.filteredEmptyText
                                : this.emptyText}</slot
                          >
                        </div>
                      </td>
                    </tr>`
                  : repeat(
                      visibleRows,
                      (row) => row.id,
                      (row) => {
                        const rowId = row.id;
                        const selected = selectedSet.has(rowId);
                        const rowLabel =
                          this.selectable === 'none'
                            ? ''
                            : this.#rowLabel(row.original, rowId, row.index, labelColumn);
                        return html`<tr aria-selected=${ifDefined(this.selectable === 'none' ? undefined : selected ? 'true' : 'false')}>
                          ${this.selectable === 'none'
                            ? nothing
                            : html`<td class="select-cell">
                                ${this.selectable === 'multi'
                                  ? html`<input
                                      type="checkbox"
                                      data-row-id=${rowId}
                                      aria-label=${`Select row ${rowLabel}`}
                                      .checked=${selected}
                                      ?disabled=${this.loading || !row.getCanSelect()}
                                      @change=${this.#onRowInputChange}
                                    />`
                                  : html`<input
                                      type="radio"
                                      name=${this.radioGroupName}
                                      data-row-id=${rowId}
                                      aria-label=${`Select row ${rowLabel}`}
                                      .checked=${selected}
                                      ?disabled=${this.loading || !row.getCanSelect()}
                                      @change=${this.#onRowInputChange}
                                    />`}
                              </td>`}
                          ${row.getVisibleCells().map((cell) => {
                            const meta = columnMeta.get(cell.column.id);
                            return html`<td
                              class=${meta?.alignClass ?? ''}
                              style=${ifDefined(meta?.minWidthStyle)}
                            >
                              ${this.#renderCellContent(
                                meta?.column,
                                row.original,
                                cell.getValue(),
                                row.index,
                              )}
                            </td>`;
                          })}
                        </tr>`;
                      },
                    )}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /**
   * TanStack memoizes the core row model on `data` identity only, so a
   * `getRowId` / `rowIdKey` change must present a new array or `row.id` stays stale.
   * @internal
   */
  #dataForTable(): T[] {
    if (
      this.cachedTableRowsRef !== this.rows ||
      this.cachedRowIdentityVersion !== this.rowIdentityVersion
    ) {
      this.cachedTableRowsRef = this.rows;
      this.cachedRowIdentityVersion = this.rowIdentityVersion;
      this.cachedTableRows = this.rows.slice();
    }
    return this.cachedTableRows;
  }

  /** @internal */
  #syncColumnsCache(): void {
    if (this.#cachedColumnsRef === this.columns) {
      return;
    }
    this.#cachedColumnsRef = this.columns;
    const tanstack: Array<ColumnDef<typeof features, T>> = [];
    const meta = new Map<string, ColumnMeta<T>>();
    for (const column of this.columns) {
      const id = columnId(column);
      const accessorKey = column.accessorKey || column.key || column.id;
      const sortFn = column.sortFn;
      const align = column.align ?? 'start';
      const minWidth = sanitizeCssLength(column.minWidth);
      if (!meta.has(id)) {
        meta.set(id, {
          id,
          column,
          alignClass: align === 'start' ? '' : `align-${align}`,
          minWidthStyle: minWidth ? `min-width: ${minWidth}` : undefined,
        });
      }
      tanstack.push({
        id,
        header: column.header,
        accessorFn:
          column.accessorFn ??
          ((row: T) => (accessorKey ? readRowField(row, accessorKey) : undefined)),
        enableSorting: Boolean(column.sortable),
        enableColumnFilter: column.filterable !== false,
        enableGlobalFilter: column.filterable !== false,
        enableHiding: true,
        filterFn: 'includesString',
        sortFn:
          typeof sortFn === 'function'
            ? (rowA, rowB, currentColumnId) => sortFn(rowA.original, rowB.original, currentColumnId)
            : sortFn,
      });
    }
    this.#cachedTanstackColumns = tanstack;
    this.#cachedColumnMeta = meta;
  }

  /** @internal */
  #syncSelectionCache(): void {
    if (this.#cachedSelectedIdsRef === this.selectedRowIds) {
      return;
    }
    this.#cachedSelectedIdsRef = this.selectedRowIds;
    this.#cachedSelectedIdSet = new Set(this.selectedRowIds);
    this.#cachedRowSelectionState = selectionStateFromIds(this.selectedRowIds);
  }

  /** @internal */
  #syncColumnFiltersCache(): void {
    if (this.#cachedColumnFiltersRef === this.columnFilters) {
      return;
    }
    this.#cachedColumnFiltersRef = this.columnFilters;
    const normalized = normalizeColumnFilters(this.columnFilters);
    this.#cachedNormalizedColumnFilters = normalized;
    this.#cachedTanstackColumnFilters = toTanstackColumnFilters(normalized);
  }

  /** @internal */
  #syncVisibilityCache(): void {
    if (
      this.#cachedVisibilityColumnsRef === this.columns &&
      this.#cachedVisibilityInputRef === this.columnVisibility
    ) {
      return;
    }
    this.#cachedVisibilityColumnsRef = this.columns;
    this.#cachedVisibilityInputRef = this.columnVisibility;
    const next: DsDataTableColumnVisibilityState = { ...this.columnVisibility };
    let firstVisible: DsDataTableColumn<T> | undefined;
    for (const column of this.columns) {
      const id = columnId(column);
      if (next[id] === undefined && column.hidden) {
        next[id] = false;
      }
      if (firstVisible === undefined && next[id] !== false) {
        firstVisible = column;
      }
    }
    this.#cachedResolvedVisibility = next;
    this.#cachedFirstVisibleColumn = firstVisible ?? this.columns[0];
  }

  /** @internal */
  #resolveRowId(row: T, index: number): string {
    if (this.getRowId) {
      return String(this.getRowId(row, index));
    }
    if (this.rowIdKey && readRowField(row, this.rowIdKey) != null) {
      return String(readRowField(row, this.rowIdKey));
    }
    if (readRowField(row, 'id') != null) {
      return String(readRowField(row, 'id'));
    }
    return String(index);
  }

  /** @internal */
  #cellText(column: DsDataTableColumn<T> | undefined, row: T, value: unknown): string {
    if (column?.format) {
      const formatted = column.format(value, row);
      return formatted == null ? '' : String(formatted);
    }
    return formatCellText(value);
  }

  /** @internal */
  #renderCellContent(
    column: DsDataTableColumn<T> | undefined,
    row: T,
    value: unknown,
    rowIndex: number,
  ): DsDataTableCellRenderResult | string {
    if (column?.renderCell) {
      const rendered = column.renderCell({ row, value, column, rowIndex });
      if (rendered !== null && rendered !== undefined) {
        return rendered;
      }
    }
    return this.#cellText(column, row, value);
  }

  /** @internal */
  #rowLabel(
    row: T,
    rowId: string,
    rowIndex: number,
    first: DsDataTableColumn<T> | undefined,
  ): string {
    if (!first) {
      return rowId;
    }
    const value = first.accessorFn
      ? first.accessorFn(row, rowIndex)
      : readRowField(row, first.accessorKey || first.key || first.id || '');
    const text = this.#cellText(first, row, value).trim();
    return text || rowId;
  }

  /** @internal */
  #resolvedColumnVisibility(): DsDataTableColumnVisibilityState {
    this.#syncVisibilityCache();
    return this.#cachedResolvedVisibility;
  }

  /** @internal */
  #isColumnVisible(id: string): boolean {
    return this.#resolvedColumnVisibility()[id] !== false;
  }

  /** @internal */
  #sortButtonLabel(header: string, sorted: false | 'asc' | 'desc'): string {
    if (sorted === 'asc') {
      return `Sort by ${header}, sorted ascending`;
    }
    if (sorted === 'desc') {
      return `Sort by ${header}, sorted descending`;
    }
    return `Sort by ${header}`;
  }

  /** @internal */
  #onSortButtonClick(event: MouseEvent): void {
    const button = event.currentTarget;
    if (!(button instanceof HTMLButtonElement)) {
      return;
    }
    const id = button.dataset.columnId;
    if (id !== undefined) {
      this.#onSortClick(id);
    }
  }

  /** @internal */
  #onRowInputChange(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    const rowId = input.dataset.rowId;
    if (rowId === undefined) {
      return;
    }
    this.#onRowToggle(rowId, this.selectable === 'single' ? true : input.checked);
  }

  /** @internal */
  #onSortClick(columnIdValue: string): void {
    const current = this.sorting.find((entry) => entry.id === columnIdValue);
    let next: DsDataTableSortingState;
    if (!current) {
      next = [{ id: columnIdValue, desc: false }];
    } else if (!current.desc) {
      next = [{ id: columnIdValue, desc: true }];
    } else {
      next = [];
    }
    this.#commitSorting(next, 'user');
  }

  /** @internal */
  #commitSorting(next: DsDataTableSortingState, source: 'user' | 'api'): void {
    this.sorting = next.map((entry) => ({ id: entry.id, desc: entry.desc }));
    if (source !== 'user') {
      return;
    }
    const primary = next[0];
    const detail: DsDataTableSortChangeDetail = {
      sorting: this.sorting,
      columnId: primary?.id,
      direction: primary ? (primary.desc ? 'desc' : 'asc') : null,
    };
    this.dispatchEvent(
      new CustomEvent<DsDataTableSortChangeDetail>('ds-sort-change', {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** @internal */
  #onSelectAllChange(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || this.selectable !== 'multi') {
      return;
    }
    const visible = new Set(this.visibleRowIds);
    const nextIds = input.checked
      ? [...new Set([...this.selectedRowIds, ...this.visibleRowIds])]
      : this.selectedRowIds.filter((id) => !visible.has(id));
    this.#commitSelection(nextIds, undefined, 'select-all');
  }

  /** @internal */
  #onRowToggle(rowId: string, selected: boolean): void {
    if (this.selectable === 'none' || this.loading) {
      return;
    }
    let nextIds: string[];
    if (this.selectable === 'single') {
      nextIds = selected ? [rowId] : [];
    } else if (selected) {
      nextIds = this.selectedRowIds.includes(rowId)
        ? [...this.selectedRowIds]
        : [...this.selectedRowIds, rowId];
    } else {
      nextIds = this.selectedRowIds.filter((id) => id !== rowId);
    }
    this.#commitSelection(nextIds, rowId, 'row');
  }

  /** @internal */
  #commitSelection(
    nextIds: string[],
    lastToggledId: string | undefined,
    source: DsDataTableSelectionSource,
  ): void {
    const unique = [...new Set(nextIds)];
    if (sameStringArray(unique, this.selectedRowIds) && source !== 'api') {
      this.selectedRowIds = unique;
      return;
    }
    this.syncingFromTable = true;
    this.selectedRowIds = unique;
    this.syncingFromTable = false;
    const selectedSet = new Set(unique);
    const selectedRows = this.rows.filter((row, index) =>
      selectedSet.has(this.#resolveRowId(row, index)),
    );
    this.dispatchEvent(
      new CustomEvent<DsDataTableSelectionChangeDetail<T>>('ds-selection-change', {
        detail: {
          selectedRowIds: unique,
          selectedRows,
          lastToggledId,
          source,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** @internal */
  #pruneSelection(): void {
    if (this.selectable === 'none') {
      if (this.selectedRowIds.length > 0 && !this.syncingFromTable) {
        this.selectedRowIds = [];
        this.#markPrunedSelection();
      }
      return;
    }
    const valid = new Set(this.rows.map((row, index) => this.#resolveRowId(row, index)));
    const next = this.selectedRowIds.filter((id) => valid.has(id));
    const limited = this.selectable === 'single' ? next.slice(0, 1) : next;
    if (!sameStringArray(limited, this.selectedRowIds)) {
      const hadIds = this.selectedRowIds.length > 0;
      this.selectedRowIds = limited;
      if (hadIds) {
        this.#markPrunedSelection();
      }
    }
  }

  /** @internal */
  #markPrunedSelection(): void {
    // Defer the event until updated() so listeners observe committed selection
    // and DOM state. Skip the first update so hydration/setup does not notify
    // wrappers before the element has finished its initial render.
    if (this.hasUpdated) {
      this.pendingPruneSelectionEmit = true;
    }
  }

  /** @internal */
  #emitPrunedSelectionIfNeeded(): void {
    if (!this.pendingPruneSelectionEmit) {
      return;
    }
    this.pendingPruneSelectionEmit = false;
    if (!this.isConnected) {
      return;
    }
    const selectedRowIds = [...this.selectedRowIds];
    const selectedSet = new Set(selectedRowIds);
    const selectedRows = this.rows.filter((row, index) =>
      selectedSet.has(this.#resolveRowId(row, index)),
    );
    this.dispatchEvent(
      new CustomEvent<DsDataTableSelectionChangeDetail<T>>('ds-selection-change', {
        detail: {
          selectedRowIds,
          selectedRows,
          source: 'api',
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Sets the global filter and fires `ds-filter-change`.
   */
  setGlobalFilter(value: string): void {
    const next = value == null ? '' : String(value);
    if (next === this.globalFilter) {
      return;
    }
    this.globalFilter = next;
    this.#emitFilterChange('global');
  }

  /**
   * Sets one column filter. An empty value clears that column.
   */
  setColumnFilter(columnIdValue: string, value: string): void {
    this.#syncColumnFiltersCache();
    const current = this.#cachedNormalizedColumnFilters;
    const nextValue = value == null ? '' : String(value);
    const without = current.filter((entry) => entry.id !== columnIdValue);
    const next = nextValue.length === 0 ? without : [...without, { id: columnIdValue, value: nextValue }];
    if (sameColumnFilters(current, next)) {
      return;
    }
    this.columnFilters = next;
    this.#emitFilterChange('column', columnIdValue);
  }

  /**
   * Replaces the column filter list and fires `ds-filter-change`.
   */
  setColumnFilters(filters: readonly DsDataTableColumnFilter[]): void {
    this.#syncColumnFiltersCache();
    const next = normalizeColumnFilters(filters);
    if (sameColumnFilters(this.#cachedNormalizedColumnFilters, next)) {
      return;
    }
    this.columnFilters = next;
    this.#emitFilterChange('api');
  }

  /**
   * Shows or hides a column and fires `ds-column-visibility-change`.
   */
  setColumnVisibility(columnIdValue: string, visible: boolean): void {
    const current = this.#resolvedColumnVisibility();
    if ((current[columnIdValue] !== false) === visible) {
      return;
    }
    this.columnVisibility = { ...current, [columnIdValue]: visible };
    this.#emitVisibilityChange(columnIdValue, visible);
  }

  /**
   * Toggles a column's visibility and fires `ds-column-visibility-change`.
   */
  toggleColumnVisibility(columnIdValue: string): void {
    this.setColumnVisibility(columnIdValue, !this.#isColumnVisible(columnIdValue));
  }

  /** @internal */
  #emitFilterChange(source: DsDataTableFilterSource, columnIdValue?: string): void {
    this.#syncColumnFiltersCache();
    const detail: DsDataTableFilterChangeDetail = {
      globalFilter: this.globalFilter,
      columnFilters: this.#cachedNormalizedColumnFilters.map((entry) => ({ ...entry })),
      source,
      columnId: columnIdValue,
    };
    this.dispatchEvent(
      new CustomEvent<DsDataTableFilterChangeDetail>('ds-filter-change', {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** @internal */
  #emitVisibilityChange(columnIdValue: string, visible: boolean): void {
    const detail: DsDataTableColumnVisibilityChangeDetail = {
      columnVisibility: { ...this.#resolvedColumnVisibility() },
      columnId: columnIdValue,
      visible,
    };
    this.dispatchEvent(
      new CustomEvent<DsDataTableColumnVisibilityChangeDetail>('ds-column-visibility-change', {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** @internal */
  #onCaptionSlotChange(event: Event): void {
    const slot = event.target;
    if (slot instanceof HTMLSlotElement) {
      this.captionSlotFilled = slotHasContent(slot);
    }
  }

  /** @internal */
  #onEmptySlotChange(event: Event): void {
    const slot = event.target;
    if (slot instanceof HTMLSlotElement) {
      this.emptySlotFilled = slotHasContent(slot);
    }
  }

  /** @internal */
  #onLoadingSlotChange(event: Event): void {
    const slot = event.target;
    if (slot instanceof HTMLSlotElement) {
      this.loadingSlotFilled = slotHasContent(slot);
    }
  }

  /** @internal */
  #onToolbarSlotChange(event: Event): void {
    const slot = event.target;
    if (slot instanceof HTMLSlotElement) {
      this.toolbarSlotFilled = slotHasContent(slot);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-data-table': DsDataTable;
  }

  interface HTMLElementEventMap {
    'ds-sort-change': CustomEvent<DsDataTableSortChangeDetail>;
    'ds-selection-change': CustomEvent<DsDataTableSelectionChangeDetail>;
    'ds-filter-change': CustomEvent<DsDataTableFilterChangeDetail>;
    'ds-column-visibility-change': CustomEvent<DsDataTableColumnVisibilityChangeDetail>;
  }
}
