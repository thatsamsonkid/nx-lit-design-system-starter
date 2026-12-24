import { DsSidebar } from './ds-sidebar.js';

export {
  DsSidebar,
  type DsSidebarCloseRequestEventDetail,
  type DsSidebarCloseRequestSource,
  type DsSidebarCollapseChangeEventDetail,
  type DsSidebarCollapseChangeSource,
  type DsSidebarMode,
  type DsSidebarOpenChangeEventDetail,
  type DsSidebarOpenChangeSource,
  type DsSidebarSide,
} from './ds-sidebar.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-sidebar')) {
  customElements.define('ds-sidebar', DsSidebar);
}
