import { DsAlert } from './ds-alert.js';

export {
  DsAlert,
  type DsAlertAnnounce,
  type DsAlertDismissEventDetail,
  type DsAlertVariant,
} from './ds-alert.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-alert')) {
  customElements.define('ds-alert', DsAlert);
}
