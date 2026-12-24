import { DsList } from './ds-list.js';
import { DsListItem } from './ds-list-item.js';

export {
  DsList,
  type DsListDensity,
  type DsListVariant,
} from './ds-list.js';
export { DsListItem, type DsListItemSelectEventDetail } from './ds-list-item.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-list-item')) {
  customElements.define('ds-list-item', DsListItem);
}

if (typeof customElements !== 'undefined' && !customElements.get('ds-list')) {
  customElements.define('ds-list', DsList);
}
