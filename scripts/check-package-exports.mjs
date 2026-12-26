import { execFile } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const workspaceRoot = new URL('..', import.meta.url).pathname;
const uiRoot = join(workspaceRoot, 'packages/ui');
const tokensRoot = join(workspaceRoot, 'packages/tokens');
const uiAngularRoot = join(workspaceRoot, 'packages/ui-angular');
const typecheckFile = join(workspaceRoot, 'apps/vanilla-fixture/src/export-check.ts');
const angularTypecheckFile = join(
  workspaceRoot,
  'apps/angular-fixture/src/export-check.ts',
);

function collectJs(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJs(path));
      continue;
    }
    if (entry.name.endsWith('.js')) {
      files.push(path);
    }
  }
  return files;
}

async function packDryRun(cwd) {
  const { stdout } = await execFileAsync('pnpm', ['pack', '--dry-run'], {
    cwd,
    encoding: 'utf8',
  });
  return stdout;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const packOutputs = await Promise.all([
  packDryRun(tokensRoot),
  packDryRun(uiRoot),
  packDryRun(uiAngularRoot),
]);
for (const output of packOutputs) {
  console.log(output);
}

const buttonJs = readFileSync(join(uiRoot, 'dist/button/ds-button.js'), 'utf8');
const buttonDefineJs = readFileSync(join(uiRoot, 'dist/button/define.js'), 'utf8');
const linkJs = readFileSync(join(uiRoot, 'dist/link/ds-link.js'), 'utf8');
const linkDefineJs = readFileSync(join(uiRoot, 'dist/link/define.js'), 'utf8');
const badgeJs = readFileSync(join(uiRoot, 'dist/badge/ds-badge.js'), 'utf8');
const badgeDefineJs = readFileSync(join(uiRoot, 'dist/badge/define.js'), 'utf8');
const textInputJs = readFileSync(join(uiRoot, 'dist/text-input/ds-text-input.js'), 'utf8');
const textInputDefineJs = readFileSync(join(uiRoot, 'dist/text-input/define.js'), 'utf8');
const textareaJs = readFileSync(join(uiRoot, 'dist/textarea/ds-textarea.js'), 'utf8');
const textareaIndexJs = readFileSync(join(uiRoot, 'dist/textarea/index.js'), 'utf8');
const textareaDefineJs = readFileSync(join(uiRoot, 'dist/textarea/define.js'), 'utf8');
const checkboxJs = readFileSync(join(uiRoot, 'dist/checkbox/ds-checkbox.js'), 'utf8');
const checkboxDefineJs = readFileSync(join(uiRoot, 'dist/checkbox/define.js'), 'utf8');
const switchJs = readFileSync(join(uiRoot, 'dist/switch/ds-switch.js'), 'utf8');
const switchDefineJs = readFileSync(join(uiRoot, 'dist/switch/define.js'), 'utf8');
const alertJs = readFileSync(join(uiRoot, 'dist/alert/ds-alert.js'), 'utf8');
const alertDefineJs = readFileSync(join(uiRoot, 'dist/alert/define.js'), 'utf8');
const cardJs = readFileSync(join(uiRoot, 'dist/card/ds-card.js'), 'utf8');
const cardDefineJs = readFileSync(join(uiRoot, 'dist/card/define.js'), 'utf8');
const radioGroupJs = readFileSync(join(uiRoot, 'dist/radio-group/index.js'), 'utf8');
const radioGroupDefineJs = readFileSync(join(uiRoot, 'dist/radio-group/define.js'), 'utf8');
const progressJs = readFileSync(join(uiRoot, 'dist/progress/ds-progress.js'), 'utf8');
const progressDefineJs = readFileSync(join(uiRoot, 'dist/progress/define.js'), 'utf8');
const spinnerJs = readFileSync(join(uiRoot, 'dist/spinner/ds-spinner.js'), 'utf8');
const spinnerDefineJs = readFileSync(join(uiRoot, 'dist/spinner/define.js'), 'utf8');
const counterJs = readFileSync(join(uiRoot, 'dist/counter/ds-counter.js'), 'utf8');
const counterDefineJs = readFileSync(join(uiRoot, 'dist/counter/define.js'), 'utf8');
const accordionJs = readFileSync(join(uiRoot, 'dist/accordion/index.js'), 'utf8');
const accordionDefineJs = readFileSync(join(uiRoot, 'dist/accordion/define.js'), 'utf8');
const listJs = readFileSync(join(uiRoot, 'dist/list/index.js'), 'utf8');
const listDefineJs = readFileSync(join(uiRoot, 'dist/list/define.js'), 'utf8');
const tabsJs = readFileSync(join(uiRoot, 'dist/tabs/index.js'), 'utf8');
const tabsDefineJs = readFileSync(join(uiRoot, 'dist/tabs/define.js'), 'utf8');
const modalJs = readFileSync(join(uiRoot, 'dist/modal/ds-modal.js'), 'utf8');
const modalDefineJs = readFileSync(join(uiRoot, 'dist/modal/define.js'), 'utf8');
const drawerJs = readFileSync(join(uiRoot, 'dist/drawer/ds-drawer.js'), 'utf8');
const drawerDefineJs = readFileSync(join(uiRoot, 'dist/drawer/define.js'), 'utf8');
const tooltipJs = readFileSync(join(uiRoot, 'dist/tooltip/ds-tooltip.js'), 'utf8');
const tooltipDefineJs = readFileSync(join(uiRoot, 'dist/tooltip/define.js'), 'utf8');
const selectJs = readFileSync(join(uiRoot, 'dist/select/index.js'), 'utf8');
const selectDefineJs = readFileSync(join(uiRoot, 'dist/select/define.js'), 'utf8');
const datePickerJs = readFileSync(join(uiRoot, 'dist/date-picker/ds-date-picker.js'), 'utf8');
const datePickerDefineJs = readFileSync(join(uiRoot, 'dist/date-picker/define.js'), 'utf8');
const calendarJs = readFileSync(join(uiRoot, 'dist/calendar/ds-calendar.js'), 'utf8');
const calendarDefineJs = readFileSync(join(uiRoot, 'dist/calendar/define.js'), 'utf8');
const paginationJs = readFileSync(join(uiRoot, 'dist/pagination/ds-pagination.js'), 'utf8');
const paginationDefineJs = readFileSync(join(uiRoot, 'dist/pagination/define.js'), 'utf8');
const sidebarJs = readFileSync(join(uiRoot, 'dist/sidebar/ds-sidebar.js'), 'utf8');
const sidebarDefineJs = readFileSync(join(uiRoot, 'dist/sidebar/define.js'), 'utf8');
const carouselJs = readFileSync(join(uiRoot, 'dist/carousel/ds-carousel.js'), 'utf8');
const carouselDefineJs = readFileSync(join(uiRoot, 'dist/carousel/define.js'), 'utf8');
const dataTableJs = readFileSync(join(uiRoot, 'dist/data-table/ds-data-table.js'), 'utf8');
const dataTableDefineJs = readFileSync(join(uiRoot, 'dist/data-table/define.js'), 'utf8');
const indexJs = readFileSync(join(uiRoot, 'dist/index.js'), 'utf8');
const indexDts = readFileSync(join(uiRoot, 'dist/index.d.ts'), 'utf8');
const buttonDts = readFileSync(join(uiRoot, 'dist/button/ds-button.d.ts'), 'utf8');
const linkDts = readFileSync(join(uiRoot, 'dist/link/ds-link.d.ts'), 'utf8');
const badgeDts = readFileSync(join(uiRoot, 'dist/badge/ds-badge.d.ts'), 'utf8');
const textInputDts = readFileSync(join(uiRoot, 'dist/text-input/ds-text-input.d.ts'), 'utf8');
const textareaDts = readFileSync(join(uiRoot, 'dist/textarea/ds-textarea.d.ts'), 'utf8');
const checkboxDts = readFileSync(join(uiRoot, 'dist/checkbox/ds-checkbox.d.ts'), 'utf8');
const switchDts = readFileSync(join(uiRoot, 'dist/switch/ds-switch.d.ts'), 'utf8');
const alertDts = readFileSync(join(uiRoot, 'dist/alert/ds-alert.d.ts'), 'utf8');
const cardDts = readFileSync(join(uiRoot, 'dist/card/ds-card.d.ts'), 'utf8');
const radioGroupDts = readFileSync(join(uiRoot, 'dist/radio-group/index.d.ts'), 'utf8');
const progressDts = readFileSync(join(uiRoot, 'dist/progress/ds-progress.d.ts'), 'utf8');
const spinnerDts = readFileSync(join(uiRoot, 'dist/spinner/ds-spinner.d.ts'), 'utf8');
const counterDts = readFileSync(join(uiRoot, 'dist/counter/ds-counter.d.ts'), 'utf8');
const accordionDts = readFileSync(join(uiRoot, 'dist/accordion/index.d.ts'), 'utf8');
const listDts = readFileSync(join(uiRoot, 'dist/list/index.d.ts'), 'utf8');
const tabsDts = readFileSync(join(uiRoot, 'dist/tabs/index.d.ts'), 'utf8');
const modalDts = readFileSync(join(uiRoot, 'dist/modal/ds-modal.d.ts'), 'utf8');
const drawerDts = readFileSync(join(uiRoot, 'dist/drawer/ds-drawer.d.ts'), 'utf8');
const tooltipDts = readFileSync(join(uiRoot, 'dist/tooltip/ds-tooltip.d.ts'), 'utf8');
const selectDts = readFileSync(join(uiRoot, 'dist/select/index.d.ts'), 'utf8');
const datePickerDts = readFileSync(join(uiRoot, 'dist/date-picker/ds-date-picker.d.ts'), 'utf8');
const calendarDts = readFileSync(join(uiRoot, 'dist/calendar/ds-calendar.d.ts'), 'utf8');
const paginationDts = readFileSync(join(uiRoot, 'dist/pagination/ds-pagination.d.ts'), 'utf8');
const sidebarDts = readFileSync(join(uiRoot, 'dist/sidebar/ds-sidebar.d.ts'), 'utf8');
const carouselDts = readFileSync(join(uiRoot, 'dist/carousel/ds-carousel.d.ts'), 'utf8');
const dataTableDts = readFileSync(join(uiRoot, 'dist/data-table/ds-data-table.d.ts'), 'utf8');
const distJs = `${buttonJs}\n${buttonDefineJs}\n${linkJs}\n${linkDefineJs}\n${badgeJs}\n${badgeDefineJs}\n${textInputJs}\n${textInputDefineJs}\n${textareaJs}\n${textareaIndexJs}\n${textareaDefineJs}\n${checkboxJs}\n${checkboxDefineJs}\n${switchJs}\n${switchDefineJs}\n${alertJs}\n${alertDefineJs}\n${cardJs}\n${cardDefineJs}\n${radioGroupJs}\n${radioGroupDefineJs}\n${progressJs}\n${progressDefineJs}\n${spinnerJs}\n${spinnerDefineJs}\n${counterJs}\n${counterDefineJs}\n${accordionJs}\n${accordionDefineJs}\n${listJs}\n${listDefineJs}\n${tabsJs}\n${tabsDefineJs}\n${modalJs}\n${modalDefineJs}\n${drawerJs}\n${drawerDefineJs}\n${tooltipJs}\n${tooltipDefineJs}\n${selectJs}\n${selectDefineJs}\n${datePickerJs}\n${datePickerDefineJs}\n${calendarJs}\n${calendarDefineJs}\n${paginationJs}\n${paginationDefineJs}\n${sidebarJs}\n${sidebarDefineJs}\n${carouselJs}\n${carouselDefineJs}\n${dataTableJs}\n${dataTableDefineJs}\n${indexJs}`;

assert(/from\s+['"]lit(?:\/[^'"]*)?['"]/.test(distJs), 'built modules must import lit as an external');
assert(!buttonJs.includes('customElements.define'), 'class entry must not register ds-button');
assert(buttonDefineJs.includes('customElements.define'), 'define entry must register ds-button');
assert(!linkJs.includes('customElements.define'), 'class entry must not register ds-link');
assert(linkDefineJs.includes('customElements.define'), 'define entry must register ds-link');
assert(!badgeJs.includes('customElements.define'), 'class entry must not register ds-badge');
assert(badgeDefineJs.includes('customElements.define'), 'define entry must register ds-badge');
assert(!textInputJs.includes('customElements.define'), 'class entry must not register ds-text-input');
assert(textInputDefineJs.includes('customElements.define'), 'define entry must register ds-text-input');
assert(!textareaJs.includes('customElements.define'), 'class entry must not register ds-textarea');
assert(!textareaIndexJs.includes('customElements.define'), 'textarea index entry must not register ds-textarea');
assert(textareaDefineJs.includes('customElements.define'), 'define entry must register ds-textarea');
assert(!checkboxJs.includes('customElements.define'), 'class entry must not register ds-checkbox');
assert(checkboxDefineJs.includes('customElements.define'), 'define entry must register ds-checkbox');
assert(!switchJs.includes('customElements.define'), 'class entry must not register ds-switch');
assert(switchDefineJs.includes('customElements.define'), 'define entry must register ds-switch');
assert(!alertJs.includes('customElements.define'), 'class entry must not register ds-alert');
assert(alertDefineJs.includes('customElements.define'), 'define entry must register ds-alert');
assert(!cardJs.includes('customElements.define'), 'class entry must not register ds-card');
assert(cardDefineJs.includes('customElements.define'), 'define entry must register ds-card');
assert(!radioGroupJs.includes('customElements.define'), 'class entry must not register ds-radio-group');
assert(radioGroupDefineJs.includes('customElements.define'), 'define entry must register ds-radio-group');
assert(radioGroupDefineJs.includes('ds-radio'), 'define entry must register ds-radio');
assert(!progressJs.includes('customElements.define'), 'class entry must not register ds-progress');
assert(progressDefineJs.includes('customElements.define'), 'define entry must register ds-progress');
assert(!spinnerJs.includes('customElements.define'), 'class entry must not register ds-spinner');
assert(spinnerDefineJs.includes('customElements.define'), 'define entry must register ds-spinner');
assert(!counterJs.includes('customElements.define'), 'class entry must not register ds-counter');
assert(counterDefineJs.includes('customElements.define'), 'define entry must register ds-counter');
assert(!accordionJs.includes('customElements.define'), 'class entry must not register ds-accordion');
assert(accordionDefineJs.includes('customElements.define'), 'define entry must register ds-accordion');
assert(accordionDefineJs.includes('ds-accordion-item'), 'define entry must register ds-accordion-item');
assert(!listJs.includes('customElements.define'), 'class entry must not register ds-list');
assert(listDefineJs.includes('customElements.define'), 'define entry must register ds-list');
assert(listDefineJs.includes('ds-list-item'), 'define entry must register ds-list-item');
assert(!tabsJs.includes('customElements.define'), 'class entry must not register ds-tabs');
assert(tabsDefineJs.includes('customElements.define'), 'define entry must register ds-tabs');
assert(tabsDefineJs.includes('ds-tab-panel'), 'define entry must register ds-tab-panel');
assert(tabsDefineJs.includes('ds-tab"') || tabsDefineJs.includes("ds-tab'"), 'define entry must register ds-tab');
assert(!modalJs.includes('customElements.define'), 'class entry must not register ds-modal');
assert(modalDefineJs.includes('customElements.define'), 'define entry must register ds-modal');
assert(!drawerJs.includes('customElements.define'), 'class entry must not register ds-drawer');
assert(drawerDefineJs.includes('customElements.define'), 'define entry must register ds-drawer');
assert(!tooltipJs.includes('customElements.define'), 'class entry must not register ds-tooltip');
assert(tooltipDefineJs.includes('customElements.define'), 'define entry must register ds-tooltip');
assert(!selectJs.includes('customElements.define'), 'class entry must not register ds-select');
assert(selectDefineJs.includes('customElements.define'), 'define entry must register ds-select');
assert(selectDefineJs.includes('ds-option'), 'define entry must register ds-option');
assert(
  selectDefineJs.includes('ds-option-group'),
  'define entry must register ds-option-group',
);
assert(!datePickerJs.includes('customElements.define'), 'class entry must not register ds-date-picker');
assert(datePickerDefineJs.includes('customElements.define'), 'define entry must register ds-date-picker');
assert(
  datePickerDefineJs.includes('ds-calendar'),
  'date-picker define entry must register ds-calendar',
);
assert(!calendarJs.includes('customElements.define'), 'class entry must not register ds-calendar');
assert(calendarDefineJs.includes('customElements.define'), 'define entry must register ds-calendar');
assert(!paginationJs.includes('customElements.define'), 'class entry must not register ds-pagination');
assert(paginationDefineJs.includes('customElements.define'), 'define entry must register ds-pagination');
assert(!sidebarJs.includes('customElements.define'), 'class entry must not register ds-sidebar');
assert(sidebarDefineJs.includes('customElements.define'), 'define entry must register ds-sidebar');
assert(!carouselJs.includes('customElements.define'), 'class entry must not register ds-carousel');
assert(carouselDefineJs.includes('customElements.define'), 'define entry must register ds-carousel');
assert(!dataTableJs.includes('customElements.define'), 'class entry must not register ds-data-table');
assert(dataTableDefineJs.includes('customElements.define'), 'define entry must register ds-data-table');
assert(
  /from\s+['"]@tanstack\/lit-table['"]/.test(dataTableJs),
  'data-table class entry must import @tanstack/lit-table as an external',
);
assert(!indexJs.includes('customElements.define'), 'root barrel must not register elements');
assert(!distJs.includes('lit-html/lit-html.js'), 'lit must not be bundled into the library output');
assert(
  !distJs.includes('@tanstack/table-core'),
  'TanStack Table internals must not be bundled into the library output',
);
assert(indexDts.includes('DsButton'), 'root declarations must export DsButton');
assert(indexDts.includes('DsLink'), 'root declarations must export DsLink');
assert(indexDts.includes('DsBadge'), 'root declarations must export DsBadge');
assert(indexDts.includes('DsTextInput'), 'root declarations must export DsTextInput');
assert(indexDts.includes('DsTextarea'), 'root declarations must export DsTextarea');
assert(indexDts.includes('DsCheckbox'), 'root declarations must export DsCheckbox');
assert(indexDts.includes('DsSwitch'), 'root declarations must export DsSwitch');
assert(indexDts.includes('DsRadioGroup'), 'root declarations must export DsRadioGroup');
assert(indexDts.includes('DsRadio'), 'root declarations must export DsRadio');
assert(indexDts.includes('DsProgress'), 'root declarations must export DsProgress');
assert(indexDts.includes('DsSpinner'), 'root declarations must export DsSpinner');
assert(indexDts.includes('DsLinkPressEventDetail'), 'root declarations must export DsLinkPressEventDetail');
assert(indexDts.includes('DsTextInputEventDetail'), 'root declarations must export DsTextInputEventDetail');
assert(indexDts.includes('DsTextareaEventDetail'), 'root declarations must export DsTextareaEventDetail');
assert(indexDts.includes('DsCheckboxChangeEventDetail'), 'root declarations must export DsCheckboxChangeEventDetail');
assert(indexDts.includes('DsSwitchChangeEventDetail'), 'root declarations must export DsSwitchChangeEventDetail');
assert(indexDts.includes('DsAlert'), 'root declarations must export DsAlert');
assert(indexDts.includes('DsCard'), 'root declarations must export DsCard');
assert(indexDts.includes('DsAlertDismissEventDetail'), 'root declarations must export DsAlertDismissEventDetail');
assert(indexDts.includes('DsRadioGroupChangeEventDetail'), 'root declarations must export DsRadioGroupChangeEventDetail');
assert(indexDts.includes('DsCounter'), 'root declarations must export DsCounter');
assert(indexDts.includes('DsCounterChangeEventDetail'), 'root declarations must export DsCounterChangeEventDetail');
assert(indexDts.includes('DsAccordion'), 'root declarations must export DsAccordion');
assert(indexDts.includes('DsAccordionItem'), 'root declarations must export DsAccordionItem');
assert(indexDts.includes('DsAccordionToggleEventDetail'), 'root declarations must export DsAccordionToggleEventDetail');
assert(indexDts.includes('DsList'), 'root declarations must export DsList');
assert(indexDts.includes('DsListItem'), 'root declarations must export DsListItem');
assert(indexDts.includes('DsListItemSelectEventDetail'), 'root declarations must export DsListItemSelectEventDetail');
assert(indexDts.includes('DsTabs'), 'root declarations must export DsTabs');
assert(indexDts.includes('DsTab'), 'root declarations must export DsTab');
assert(indexDts.includes('DsTabPanel'), 'root declarations must export DsTabPanel');
assert(indexDts.includes('DsTabChangeEventDetail'), 'root declarations must export DsTabChangeEventDetail');
assert(indexDts.includes('DsModal'), 'root declarations must export DsModal');
assert(indexDts.includes('DsModalCloseEventDetail'), 'root declarations must export DsModalCloseEventDetail');
assert(indexDts.includes('DsModalDismissAttemptEventDetail'), 'root declarations must export DsModalDismissAttemptEventDetail');
assert(indexDts.includes('DsDrawer'), 'root declarations must export DsDrawer');
assert(indexDts.includes('DsDrawerCloseEventDetail'), 'root declarations must export DsDrawerCloseEventDetail');
assert(indexDts.includes('DsDrawerDismissAttemptEventDetail'), 'root declarations must export DsDrawerDismissAttemptEventDetail');
assert(indexDts.includes('DsTooltip'), 'root declarations must export DsTooltip');
assert(indexDts.includes('DsSelect'), 'root declarations must export DsSelect');
assert(indexDts.includes('DsOption'), 'root declarations must export DsOption');
assert(indexDts.includes('DsOptionGroup'), 'root declarations must export DsOptionGroup');
assert(indexDts.includes('DsSelectChangeEventDetail'), 'root declarations must export DsSelectChangeEventDetail');
assert(indexDts.includes('DsDatePicker'), 'root declarations must export DsDatePicker');
assert(indexDts.includes('DsDatePickerChangeEventDetail'), 'root declarations must export DsDatePickerChangeEventDetail');
assert(indexDts.includes('DsCalendar'), 'root declarations must export DsCalendar');
assert(indexDts.includes('DsCalendarChangeEventDetail'), 'root declarations must export DsCalendarChangeEventDetail');
assert(indexDts.includes('DsPagination'), 'root declarations must export DsPagination');
assert(indexDts.includes('DsPageChangeDetail'), 'root declarations must export DsPageChangeDetail');
assert(indexDts.includes('DsSidebar'), 'root declarations must export DsSidebar');
assert(indexDts.includes('DsSidebarOpenChangeEventDetail'), 'root declarations must export DsSidebarOpenChangeEventDetail');
assert(indexDts.includes('DsCarousel'), 'root declarations must export DsCarousel');
assert(indexDts.includes('DsCarouselSlideChangeEventDetail'), 'root declarations must export DsCarouselSlideChangeEventDetail');
assert(buttonDts.includes('export declare class DsButton'), 'button declarations must export DsButton');
assert(linkDts.includes('export declare class DsLink'), 'link declarations must export DsLink');
assert(badgeDts.includes('export declare class DsBadge'), 'badge declarations must export DsBadge');
assert(textInputDts.includes('export declare class DsTextInput'), 'text-input declarations must export DsTextInput');
assert(textareaDts.includes('export declare class DsTextarea'), 'textarea declarations must export DsTextarea');
assert(checkboxDts.includes('export declare class DsCheckbox'), 'checkbox declarations must export DsCheckbox');
assert(switchDts.includes('export declare class DsSwitch'), 'switch declarations must export DsSwitch');
assert(alertDts.includes('export declare class DsAlert'), 'alert declarations must export DsAlert');
assert(cardDts.includes('export declare class DsCard'), 'card declarations must export DsCard');
assert(radioGroupDts.includes('DsRadioGroup'), 'radio-group declarations must export DsRadioGroup');
assert(radioGroupDts.includes('DsRadio'), 'radio-group declarations must export DsRadio');
assert(progressDts.includes('export declare class DsProgress'), 'progress declarations must export DsProgress');
assert(spinnerDts.includes('export declare class DsSpinner'), 'spinner declarations must export DsSpinner');
assert(counterDts.includes('export declare class DsCounter'), 'counter declarations must export DsCounter');
assert(accordionDts.includes('DsAccordion'), 'accordion declarations must export DsAccordion');
assert(accordionDts.includes('DsAccordionItem'), 'accordion declarations must export DsAccordionItem');
assert(listDts.includes('DsList'), 'list declarations must export DsList');
assert(listDts.includes('DsListItem'), 'list declarations must export DsListItem');
assert(tabsDts.includes('DsTabs'), 'tabs declarations must export DsTabs');
assert(tabsDts.includes('DsTab'), 'tabs declarations must export DsTab');
assert(tabsDts.includes('DsTabPanel'), 'tabs declarations must export DsTabPanel');
assert(modalDts.includes('export declare class DsModal'), 'modal declarations must export DsModal');
assert(modalDts.includes('DsModalDismissAttemptEventDetail'), 'modal declarations must export DsModalDismissAttemptEventDetail');
assert(drawerDts.includes('export declare class DsDrawer'), 'drawer declarations must export DsDrawer');
assert(drawerDts.includes('DsDrawerCloseEventDetail'), 'drawer declarations must export DsDrawerCloseEventDetail');
assert(drawerDts.includes('DsDrawerDismissAttemptEventDetail'), 'drawer declarations must export DsDrawerDismissAttemptEventDetail');
assert(tooltipDts.includes('export declare class DsTooltip'), 'tooltip declarations must export DsTooltip');
assert(selectDts.includes('DsSelect'), 'select declarations must export DsSelect');
assert(selectDts.includes('DsOption'), 'select declarations must export DsOption');
assert(selectDts.includes('DsOptionGroup'), 'select declarations must export DsOptionGroup');
assert(datePickerDts.includes('export declare class DsDatePicker'), 'date-picker declarations must export DsDatePicker');
assert(calendarDts.includes('export declare class DsCalendar'), 'calendar declarations must export DsCalendar');
assert(calendarDts.includes('DsCalendarDayContext'), 'calendar declarations must export DsCalendarDayContext');
assert(paginationDts.includes('export declare class DsPagination'), 'pagination declarations must export DsPagination');
assert(paginationDts.includes('DsPageChangeDetail'), 'pagination declarations must export DsPageChangeDetail');
assert(sidebarDts.includes('export declare class DsSidebar'), 'sidebar declarations must export DsSidebar');
assert(sidebarDts.includes('DsSidebarOpenChangeEventDetail'), 'sidebar declarations must export DsSidebarOpenChangeEventDetail');
assert(sidebarDts.includes('DsSidebarCollapseChangeEventDetail'), 'sidebar declarations must export DsSidebarCollapseChangeEventDetail');
assert(sidebarDts.includes('DsSidebarCloseRequestEventDetail'), 'sidebar declarations must export DsSidebarCloseRequestEventDetail');
assert(carouselDts.includes('export declare class DsCarousel'), 'carousel declarations must export DsCarousel');
assert(carouselDts.includes('DsCarouselSlideChangeEventDetail'), 'carousel declarations must export DsCarouselSlideChangeEventDetail');
assert(carouselDts.includes('DsCarouselSlideChangeSource'), 'carousel declarations must export DsCarouselSlideChangeSource');
assert(dataTableDts.includes('export declare class DsDataTable'), 'data-table declarations must export DsDataTable');
assert(dataTableDts.includes('DsDataTableSortChangeDetail'), 'data-table declarations must export DsDataTableSortChangeDetail');
assert(dataTableDts.includes('DsDataTableSelectionChangeDetail'), 'data-table declarations must export DsDataTableSelectionChangeDetail');
assert(dataTableDts.includes('DsDataTableFilterChangeDetail'), 'data-table declarations must export DsDataTableFilterChangeDetail');
assert(dataTableDts.includes('DsDataTableColumnVisibilityChangeDetail'), 'data-table declarations must export DsDataTableColumnVisibilityChangeDetail');
assert(dataTableDts.includes('DsDataTableCellContext'), 'data-table declarations must export DsDataTableCellContext');
assert(indexDts.includes('DsDataTable'), 'root declarations must export DsDataTable');
assert(indexDts.includes('DsDataTableSortChangeDetail'), 'root declarations must export DsDataTableSortChangeDetail');
assert(indexDts.includes('DsDataTableSelectionChangeDetail'), 'root declarations must export DsDataTableSelectionChangeDetail');
assert(indexDts.includes('DsDataTableFilterChangeDetail'), 'root declarations must export DsDataTableFilterChangeDetail');

const vanillaExportCheckSource = `import type { DsButton } from '@acme-ds/ui/button';
import type { DsLink, DsLinkPressEventDetail } from '@acme-ds/ui/link';
import type { DsBadge } from '@acme-ds/ui/badge';
import type { DsTextInput, DsTextInputEventDetail } from '@acme-ds/ui/text-input';
import type { DsTextarea, DsTextareaEventDetail } from '@acme-ds/ui/textarea';
import type { DsCheckbox, DsCheckboxChangeEventDetail } from '@acme-ds/ui/checkbox';
import type { DsSwitch, DsSwitchChangeEventDetail } from '@acme-ds/ui/switch';
import type { DsAlert, DsAlertDismissEventDetail } from '@acme-ds/ui/alert';
import type { DsCard } from '@acme-ds/ui/card';
import type { DsRadio, DsRadioGroup, DsRadioGroupChangeEventDetail } from '@acme-ds/ui/radio-group';
import type { DsProgress } from '@acme-ds/ui/progress';
import type { DsSpinner } from '@acme-ds/ui/spinner';
import type { DsCounter, DsCounterChangeEventDetail } from '@acme-ds/ui/counter';
import type { DsAccordion, DsAccordionItem, DsAccordionToggleEventDetail } from '@acme-ds/ui/accordion';
import type { DsList, DsListItem, DsListItemSelectEventDetail } from '@acme-ds/ui/list';
import type { DsTab, DsTabChangeEventDetail, DsTabPanel, DsTabs } from '@acme-ds/ui/tabs';
import type { DsModal, DsModalCloseEventDetail, DsModalDismissAttemptEventDetail } from '@acme-ds/ui/modal';
import type { DsDrawer, DsDrawerCloseEventDetail, DsDrawerDismissAttemptEventDetail } from '@acme-ds/ui/drawer';
import type { DsTooltip } from '@acme-ds/ui/tooltip';
import type { DsOption, DsOptionGroup, DsSelect, DsSelectChangeEventDetail } from '@acme-ds/ui/select';
import type { DsDatePicker, DsDatePickerChangeEventDetail } from '@acme-ds/ui/date-picker';
import type { DsCalendar, DsCalendarChangeEventDetail, DsCalendarDayContext } from '@acme-ds/ui/calendar';
import type { DsPagination, DsPageChangeDetail } from '@acme-ds/ui/pagination';
import type { DsSidebar, DsSidebarOpenChangeEventDetail } from '@acme-ds/ui/sidebar';
import type { DsCarousel, DsCarouselSlideChangeEventDetail, DsCarouselSlideChangeSource } from '@acme-ds/ui/carousel';
import type { DsDataTable, DsDataTableSelectionChangeDetail, DsDataTableSortChangeDetail } from '@acme-ds/ui/data-table';
import type { DsPressEventDetail } from '@acme-ds/ui';
export type ExportCheck =
  | DsButton
  | DsPressEventDetail
  | DsLink
  | DsLinkPressEventDetail
  | DsBadge
  | DsTextInput
  | DsTextInputEventDetail
  | DsTextarea
  | DsTextareaEventDetail
  | DsCheckbox
  | DsCheckboxChangeEventDetail
  | DsSwitch
  | DsSwitchChangeEventDetail
  | DsAlert
  | DsAlertDismissEventDetail
  | DsCard
  | DsRadioGroup
  | DsRadio
  | DsRadioGroupChangeEventDetail
  | DsProgress
  | DsSpinner
  | DsCounter
  | DsCounterChangeEventDetail
  | DsAccordion
  | DsAccordionItem
  | DsAccordionToggleEventDetail
  | DsList
  | DsListItem
  | DsListItemSelectEventDetail
  | DsTabs
  | DsTab
  | DsTabPanel
  | DsTabChangeEventDetail
  | DsModal
  | DsModalCloseEventDetail
  | DsModalDismissAttemptEventDetail
  | DsDrawer
  | DsDrawerCloseEventDetail
  | DsDrawerDismissAttemptEventDetail
  | DsTooltip
  | DsSelect
  | DsOption
  | DsOptionGroup
  | DsSelectChangeEventDetail
  | DsDatePicker
  | DsDatePickerChangeEventDetail
  | DsCalendar
  | DsCalendarChangeEventDetail
  | DsCalendarDayContext
  | DsPagination
  | DsPageChangeDetail
  | DsSidebar
  | DsSidebarOpenChangeEventDetail
  | DsCarousel
  | DsCarouselSlideChangeEventDetail
  | DsCarouselSlideChangeSource
  | DsDataTable
  | DsDataTableSortChangeDetail
  | DsDataTableSelectionChangeDetail;
`;

const uiAngularJs = collectJs(join(uiAngularRoot, 'dist'))
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');
const uiAngularDts = readFileSync(join(uiAngularRoot, 'dist/index.d.ts'), 'utf8');
const angularFixtureSources = [
  'apps/angular-fixture/src/app/app.ts',
  'apps/angular-fixture/tsconfig.json',
  'apps/angular-fixture/tsconfig.app.json',
]
  .map((file) => readFileSync(join(workspaceRoot, file), 'utf8'))
  .join('\n');

assert(
  /from\s+['"]@angular\/common['"]/.test(uiAngularJs),
  '@acme-ds/ui-angular must import @angular/common as an external peer',
);
assert(
  !uiAngularJs.includes('customElements.define('),
  '@acme-ds/ui-angular built output must not call customElements.define(',
);
assert(
  !uiAngularJs.includes('lit-html/lit-html.js'),
  'lit must not be bundled into @acme-ds/ui-angular',
);
assert(
  !/from\s+['"]@angular\/core\/fesm/.test(uiAngularJs),
  '@angular/core must not be bundled into @acme-ds/ui-angular',
);
assert(
  uiAngularDts.includes('importDefineWhenBrowser'),
  'ui-angular declarations must export importDefineWhenBrowser',
);
assert(
  uiAngularDts.includes('FormValueControl'),
  'ui-angular declarations must export FormValueControl',
);
assert(
  uiAngularDts.includes('FormCheckboxControl'),
  'ui-angular declarations must export FormCheckboxControl',
);
assert(
  uiAngularDts.includes('DsTextInputDirective'),
  'ui-angular declarations must export DsTextInputDirective',
);
assert(
  uiAngularDts.includes('DsTextareaDirective'),
  'ui-angular declarations must export DsTextareaDirective',
);
assert(
  uiAngularDts.includes('DsCheckboxDirective'),
  'ui-angular declarations must export DsCheckboxDirective',
);
assert(
  uiAngularDts.includes('DsSwitchDirective'),
  'ui-angular declarations must export DsSwitchDirective',
);
assert(
  uiAngularDts.includes('DsRadioGroupDirective'),
  'ui-angular declarations must export DsRadioGroupDirective',
);
assert(
  uiAngularDts.includes('DsRadioDirective'),
  'ui-angular declarations must export DsRadioDirective',
);
assert(
  uiAngularDts.includes('DsSelectDirective'),
  'ui-angular declarations must export DsSelectDirective',
);
assert(
  uiAngularDts.includes('DsOptionDirective'),
  'ui-angular declarations must export DsOptionDirective',
);
assert(
  uiAngularDts.includes('DsOptionGroupDirective'),
  'ui-angular declarations must export DsOptionGroupDirective',
);
assert(
  uiAngularDts.includes('DsMultiSelectDirective'),
  'ui-angular declarations must export DsMultiSelectDirective',
);
assert(
  uiAngularDts.includes('DsCounterDirective'),
  'ui-angular declarations must export DsCounterDirective',
);
assert(
  uiAngularDts.includes('DsDatePickerDirective'),
  'ui-angular declarations must export DsDatePickerDirective',
);
assert(
  uiAngularDts.includes('DsCalendarDirective'),
  'ui-angular declarations must export DsCalendarDirective',
);
assert(
  uiAngularDts.includes('DsCalendarDayDirective'),
  'ui-angular declarations must export DsCalendarDayDirective',
);
assert(
  uiAngularDts.includes('DsPaginationDirective'),
  'ui-angular declarations must export DsPaginationDirective',
);
assert(
  uiAngularDts.includes('DsSidebarDirective'),
  'ui-angular declarations must export DsSidebarDirective',
);
assert(
  uiAngularDts.includes('DsCarouselDirective'),
  'ui-angular declarations must export DsCarouselDirective',
);
assert(
  uiAngularDts.includes('DsDataTableDirective'),
  'ui-angular declarations must export DsDataTableDirective',
);
assert(
  uiAngularDts.includes('DsModalDirective'),
  'ui-angular declarations must export DsModalDirective',
);
assert(
  uiAngularDts.includes('DsDrawerDirective'),
  'ui-angular declarations must export DsDrawerDirective',
);
assert(
  uiAngularDts.includes('DsTabsDirective'),
  'ui-angular declarations must export DsTabsDirective',
);
assert(
  uiAngularDts.includes('DsAccordionItemDirective'),
  'ui-angular declarations must export DsAccordionItemDirective',
);
assert(
  uiAngularDts.includes('DsTooltipDirective'),
  'ui-angular declarations must export DsTooltipDirective',
);
assert(
  uiAngularDts.includes('DsTabDirective'),
  'ui-angular declarations must export DsTabDirective',
);
assert(
  uiAngularDts.includes('DsTabPanelDirective'),
  'ui-angular declarations must export DsTabPanelDirective',
);
assert(
  uiAngularDts.includes('DsAccordionDirective'),
  'ui-angular declarations must export DsAccordionDirective',
);
assert(
  angularFixtureSources.includes('"strictTemplates": true'),
  'apps/angular-fixture must enable strictTemplates',
);
assert(
  !/import\s*\{[^}]*CUSTOM_ELEMENTS_SCHEMA/.test(angularFixtureSources) &&
    !/schemas\s*:\s*\[[^\]]*CUSTOM_ELEMENTS_SCHEMA/.test(angularFixtureSources),
  'apps/angular-fixture must not use CUSTOM_ELEMENTS_SCHEMA',
);

const angularExportCheckSource = `import type {
  DsCalendarDayDirective,
  DsCalendarDayTemplateContext,
  DsCalendarDirective,
  DsCarouselDirective,
  DsDataTableDirective,
  DsCheckboxDirective,
  DsCounterDirective,
  DsDatePickerDirective,
  DsFormCheckboxControl,
  DsFormValueControl,
  DsOptionDirective,
  DsOptionGroupDirective,
  DsMultiSelectDirective,
  DsPaginationDirective,
  DsRadioDirective,
  DsRadioGroupDirective,
  DsSelectDirective,
  DsSidebarDirective,
  DsSwitchDirective,
  DsTextInputDirective,
  DsTextareaDirective,
  DsModalDirective,
  DsDrawerDirective,
  DsTabsDirective,
  DsTabDirective,
  DsTabPanelDirective,
  DsAccordionDirective,
  DsAccordionItemDirective,
  DsTooltipDirective,
  FormCheckboxControl,
  FormValueControl,
} from '@acme-ds/ui-angular';
import {
  canRegisterCustomElements,
  importDefineWhenBrowser,
  isCustomElementsAvailable,
  registerCustomElementsWhenBrowser,
} from '@acme-ds/ui-angular';

export type AngularExportCheck =
  | FormValueControl<string>
  | FormCheckboxControl
  | DsFormValueControl<string>
  | DsFormCheckboxControl
  | DsTextInputDirective
  | DsTextareaDirective
  | DsCheckboxDirective
  | DsSwitchDirective
  | DsRadioGroupDirective
  | DsRadioDirective
  | DsSelectDirective
  | DsOptionDirective
  | DsOptionGroupDirective
  | DsMultiSelectDirective
  | DsCounterDirective
  | DsDatePickerDirective
  | DsCalendarDirective
  | DsCalendarDayDirective
  | DsCalendarDayTemplateContext
  | DsCarouselDirective
  | DsDataTableDirective
  | DsPaginationDirective
  | DsSidebarDirective
  | DsModalDirective
  | DsDrawerDirective
  | DsTabsDirective
  | DsTabDirective
  | DsTabPanelDirective
  | DsAccordionDirective
  | DsAccordionItemDirective
  | DsTooltipDirective;

export const angularExportFns = {
  canRegisterCustomElements,
  importDefineWhenBrowser,
  isCustomElementsAvailable,
  registerCustomElementsWhenBrowser,
};
`;

async function runTypecheck(args, cwd) {
  try {
    const { stdout, stderr } = await execFileAsync('pnpm', args, {
      cwd,
      encoding: 'utf8',
    });
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
  } catch (error) {
    if (error && typeof error === 'object') {
      if ('stdout' in error && typeof error.stdout === 'string' && error.stdout) {
        process.stdout.write(error.stdout);
      }
      if ('stderr' in error && typeof error.stderr === 'string' && error.stderr) {
        process.stderr.write(error.stderr);
      }
    }
    throw error;
  }
}

try {
  writeFileSync(typecheckFile, vanillaExportCheckSource);
  writeFileSync(angularTypecheckFile, angularExportCheckSource);
  await Promise.all([
    runTypecheck(
      ['exec', 'tsc', '--noEmit', '--pretty', 'false', '-p', 'apps/vanilla-fixture/tsconfig.json'],
      workspaceRoot,
    ),
    runTypecheck(
      ['exec', 'ngc', '-p', 'tsconfig.app.json', '--noEmit', '--pretty', 'false'],
      join(workspaceRoot, 'apps/angular-fixture'),
    ),
  ]);
} finally {
  rmSync(typecheckFile, { force: true });
  rmSync(angularTypecheckFile, { force: true });
}

console.log('Package export check passed.');
