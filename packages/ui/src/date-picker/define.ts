import { DsCalendar } from '../calendar/define.js';
import { DsDatePicker } from './ds-date-picker.js';

export {
  DsDatePicker,
  type DsCalendarCaptionLayout,
  type DsDatePickerChangeEventDetail,
  type DsDatePickerDayContext,
  type DsDatePickerDayRenderResult,
  type DsDatePickerFirstDayOfWeek,
  type DsDatePickerMode,
} from './ds-date-picker.js';

if (typeof customElements !== 'undefined') {
  if (!customElements.get('ds-calendar')) {
    customElements.define('ds-calendar', DsCalendar);
  }
  if (!customElements.get('ds-date-picker')) {
    customElements.define('ds-date-picker', DsDatePicker);
  }
}
