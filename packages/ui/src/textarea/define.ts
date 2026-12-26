import { DsTextarea } from './ds-textarea.js';

export {
  DsTextarea,
  type DsTextareaEventDetail,
  type DsTextareaResize,
  type DsTextareaSize,
} from './ds-textarea.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-textarea')) {
  customElements.define('ds-textarea', DsTextarea);
}
