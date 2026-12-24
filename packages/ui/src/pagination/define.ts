import { DsPagination } from './ds-pagination.js';

export { DsPagination, type DsPageChangeDetail } from './ds-pagination.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-pagination')) {
  customElements.define('ds-pagination', DsPagination);
}
