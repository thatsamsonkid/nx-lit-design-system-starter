import { DsDrawer } from './ds-drawer.js';

export {
  DsDrawer,
  type DsDrawerCloseEventDetail,
  type DsDrawerClosedEventDetail,
  type DsDrawerCloseSource,
  type DsDrawerDismissAttemptEventDetail,
  type DsDrawerDismissAttemptSource,
  type DsDrawerPlacement,
  type DsDrawerRole,
} from './ds-drawer.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-drawer')) {
  customElements.define('ds-drawer', DsDrawer);
}
