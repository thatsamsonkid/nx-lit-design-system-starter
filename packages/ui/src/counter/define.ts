import { DsCounter } from './ds-counter.js';

export {
  DsCounter,
  type DsCounterChangeEventDetail,
  type DsCounterSize,
} from './ds-counter.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-counter')) {
  customElements.define('ds-counter', DsCounter);
}
