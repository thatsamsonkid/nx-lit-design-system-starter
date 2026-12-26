import { DsTooltip } from './ds-tooltip.js';

export { DsTooltip, type DsTooltipMode, type DsTooltipPlacement } from './ds-tooltip.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-tooltip')) {
  customElements.define('ds-tooltip', DsTooltip);
}
