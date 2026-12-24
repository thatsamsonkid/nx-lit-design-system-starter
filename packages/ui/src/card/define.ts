import { DsCard } from './ds-card.js';

export { DsCard, type DsCardPadding, type DsCardVariant } from './ds-card.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-card')) {
  customElements.define('ds-card', DsCard);
}
