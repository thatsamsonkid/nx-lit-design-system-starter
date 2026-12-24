import { DsDatePicker } from './ds-date-picker.js';

export {
  DsDatePicker,
  type DsDatePickerChangeEventDetail,
  type DsDatePickerFirstDayOfWeek,
  type DsDatePickerMode,
} from './ds-date-picker.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-date-picker')) {
  customElements.define('ds-date-picker', DsDatePicker);
}
