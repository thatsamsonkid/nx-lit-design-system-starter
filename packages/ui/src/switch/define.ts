import { DsSwitch } from './ds-switch.js';

export {
  DsSwitch,
  type DsSwitchChangeEventDetail,
  type DsSwitchLabelPosition,
  type DsSwitchSize,
} from './ds-switch.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-switch')) {
  customElements.define('ds-switch', DsSwitch);
}
