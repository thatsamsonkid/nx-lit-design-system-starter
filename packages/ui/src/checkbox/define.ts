import { DsCheckbox } from './ds-checkbox.js';

export {
  DsCheckbox,
  type DsCheckboxChangeEventDetail,
  type DsCheckboxSize,
} from './ds-checkbox.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-checkbox')) {
  customElements.define('ds-checkbox', DsCheckbox);
}
