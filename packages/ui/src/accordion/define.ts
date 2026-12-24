import { DsAccordion } from './ds-accordion.js';
import { DsAccordionItem } from './ds-accordion-item.js';

export {
  DsAccordion,
  type DsAccordionHeadingLevel,
  type DsAccordionToggleEventDetail,
} from './ds-accordion.js';
export { DsAccordionItem } from './ds-accordion-item.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-accordion-item')) {
  customElements.define('ds-accordion-item', DsAccordionItem);
}

if (typeof customElements !== 'undefined' && !customElements.get('ds-accordion')) {
  customElements.define('ds-accordion', DsAccordion);
}
