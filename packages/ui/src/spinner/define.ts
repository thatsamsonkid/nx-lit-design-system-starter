import { DsSpinner } from './ds-spinner.js';

export { DsSpinner, type DsSpinnerSize, type DsSpinnerTone } from './ds-spinner.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-spinner')) {
  customElements.define('ds-spinner', DsSpinner);
}
