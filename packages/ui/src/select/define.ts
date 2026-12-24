import { DsOption } from './ds-option.js';
import { DsSelect } from './ds-select.js';

export {
  DsSelect,
  type DsSelectChangeEventDetail,
  type DsSelectSize,
} from './ds-select.js';
export { DsOption } from './ds-option.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-option')) {
  customElements.define('ds-option', DsOption);
}

if (typeof customElements !== 'undefined' && !customElements.get('ds-select')) {
  customElements.define('ds-select', DsSelect);
}
