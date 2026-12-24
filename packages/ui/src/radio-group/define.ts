import { DsRadio } from './ds-radio.js';
import { DsRadioGroup } from './ds-radio-group.js';

export {
  DsRadioGroup,
  type DsRadioGroupChangeEventDetail,
  type DsRadioGroupOrientation,
} from './ds-radio-group.js';
export { DsRadio } from './ds-radio.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-radio')) {
  customElements.define('ds-radio', DsRadio);
}

if (typeof customElements !== 'undefined' && !customElements.get('ds-radio-group')) {
  customElements.define('ds-radio-group', DsRadioGroup);
}
