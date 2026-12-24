import { DsProgress } from './ds-progress.js';

export {
  DsProgress,
  type DsProgressSize,
  type DsProgressTone,
  type DsProgressVariant,
} from './ds-progress.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-progress')) {
  customElements.define('ds-progress', DsProgress);
}
