import { DsOption } from './ds-option.js';
import { DsOptionGroup } from './ds-option-group.js';
import { DsSelect } from './ds-select.js';

export {
  DsSelect,
  type DsSelectChangeEventDetail,
  type DsSelectSize,
} from './ds-select.js';
export { DsOption } from './ds-option.js';
export { DsOptionGroup } from './ds-option-group.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-option')) {
  customElements.define('ds-option', DsOption);
}

if (
  typeof customElements !== 'undefined' &&
  !customElements.get('ds-option-group')
) {
  customElements.define('ds-option-group', DsOptionGroup);
}

if (typeof customElements !== 'undefined' && !customElements.get('ds-select')) {
  customElements.define('ds-select', DsSelect);
}
