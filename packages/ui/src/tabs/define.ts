import { DsTab } from './ds-tab.js';
import { DsTabPanel } from './ds-tab-panel.js';
import { DsTabs } from './ds-tabs.js';

export {
  DsTabs,
  type DsTabChangeEventDetail,
  type DsTabsActivation,
  type DsTabsOrientation,
} from './ds-tabs.js';
export { DsTab } from './ds-tab.js';
export { DsTabPanel } from './ds-tab-panel.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-tab')) {
  customElements.define('ds-tab', DsTab);
}

if (typeof customElements !== 'undefined' && !customElements.get('ds-tab-panel')) {
  customElements.define('ds-tab-panel', DsTabPanel);
}

if (typeof customElements !== 'undefined' && !customElements.get('ds-tabs')) {
  customElements.define('ds-tabs', DsTabs);
}
