import { DsButton } from './ds-button.js';

export {
  DsButton,
  type DsButtonSize,
  type DsButtonType,
  type DsButtonVariant,
  type DsPressEventDetail,
} from './ds-button.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-button')) {
  customElements.define('ds-button', DsButton);
}
