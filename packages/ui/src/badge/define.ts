import { DsBadge } from './ds-badge.js';

export { DsBadge, type DsBadgeSize, type DsBadgeVariant } from './ds-badge.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-badge')) {
  customElements.define('ds-badge', DsBadge);
}
