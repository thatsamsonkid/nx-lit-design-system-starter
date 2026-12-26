import { DsDataTable } from './ds-data-table.js';

export {
  DsDataTable,
  type DsDataTableAlign,
  type DsDataTableCellContext,
  type DsDataTableCellRenderResult,
  type DsDataTableColumn,
  type DsDataTableColumnFilter,
  type DsDataTableColumnVisibilityChangeDetail,
  type DsDataTableColumnVisibilityState,
  type DsDataTableDensity,
  type DsDataTableFilterChangeDetail,
  type DsDataTableFilterSource,
  type DsDataTableRow,
  type DsDataTableSelectable,
  type DsDataTableSelectionChangeDetail,
  type DsDataTableSelectionSource,
  type DsDataTableSortChangeDetail,
  type DsDataTableSortDirection,
  type DsDataTableSortFn,
  type DsDataTableSortingState,
} from './ds-data-table.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-data-table')) {
  customElements.define('ds-data-table', DsDataTable);
}
