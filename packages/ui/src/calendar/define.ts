import { DsCalendar } from './ds-calendar.js';

export {
  DsCalendar,
  type DsCalendarCaptionLayout,
  type DsCalendarChangeEventDetail,
  type DsCalendarDayContext,
  type DsCalendarDayRenderResult,
  type DsCalendarFirstDayOfWeek,
  type DsCalendarMode,
  type DsCalendarMonthChangeEventDetail,
} from './ds-calendar.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-calendar')) {
  customElements.define('ds-calendar', DsCalendar);
}
