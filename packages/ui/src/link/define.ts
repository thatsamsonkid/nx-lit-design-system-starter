import { DsLink } from './ds-link.js';

export {
  DsLink,
  type DsLinkPressEventDetail,
  type DsLinkSize,
  type DsLinkTarget,
  type DsLinkUnderline,
  type DsLinkVariant,
} from './ds-link.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-link')) {
  customElements.define('ds-link', DsLink);
}
