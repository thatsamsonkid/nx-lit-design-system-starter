import { DsTextInput } from './ds-text-input.js';

export {
  DsTextInput,
  type DsTextInputEventDetail,
  type DsTextInputSize,
  type DsTextInputType,
} from './ds-text-input.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-text-input')) {
  customElements.define('ds-text-input', DsTextInput);
}
