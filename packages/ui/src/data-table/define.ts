import { DsDataTable } from './ds-data-table.js';

export {
  DsDataTable,
  type DsDataTableAlign,
  type DsDataTableColumn,
  type DsDataTableDensity,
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
