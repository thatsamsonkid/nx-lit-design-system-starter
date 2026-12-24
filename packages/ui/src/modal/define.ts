import { DsModal } from './ds-modal.js';

export {
  DsModal,
  type DsModalCloseEventDetail,
  type DsModalClosedEventDetail,
  type DsModalCloseSource,
  type DsModalRole,
  type DsModalSize,
} from './ds-modal.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-modal')) {
  customElements.define('ds-modal', DsModal);
}
