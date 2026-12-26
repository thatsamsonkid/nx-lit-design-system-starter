import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import type { DsDrawerRole } from './index.js';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('package exports and SSR hygiene', () => {
  test('root barrel exports the classes without registering every element', { timeout: 30_000 }, async () => {
    const barrel = await import('@acme-ds/ui');
    const indexJs = readFileSync(join(packageRoot, 'dist/index.js'), 'utf8');
    expect(barrel.DsButton).toBeTypeOf('function');
    expect(barrel.DsLink).toBeTypeOf('function');
    expect(barrel.DsBadge).toBeTypeOf('function');
    expect(barrel.DsTextInput).toBeTypeOf('function');
    expect(barrel.DsTextarea).toBeTypeOf('function');
    expect(barrel.DsCheckbox).toBeTypeOf('function');
    expect(barrel.DsSwitch).toBeTypeOf('function');
    expect(barrel.DsAlert).toBeTypeOf('function');
    expect(barrel.DsCard).toBeTypeOf('function');
    expect(barrel.DsRadioGroup).toBeTypeOf('function');
    expect(barrel.DsRadio).toBeTypeOf('function');
    expect(barrel.DsProgress).toBeTypeOf('function');
    expect(barrel.DsSpinner).toBeTypeOf('function');
    expect(barrel.DsCounter).toBeTypeOf('function');
    expect(barrel.DsAccordion).toBeTypeOf('function');
    expect(barrel.DsAccordionItem).toBeTypeOf('function');
    expect(barrel.DsList).toBeTypeOf('function');
    expect(barrel.DsListItem).toBeTypeOf('function');
    expect(barrel.DsTabs).toBeTypeOf('function');
    expect(barrel.DsTab).toBeTypeOf('function');
    expect(barrel.DsTabPanel).toBeTypeOf('function');
    expect(barrel.DsModal).toBeTypeOf('function');
    expect(barrel.DsDrawer).toBeTypeOf('function');
    expect(barrel.DsTooltip).toBeTypeOf('function');
    expect(barrel.DsSelect).toBeTypeOf('function');
    expect(barrel.DsOption).toBeTypeOf('function');
    expect(barrel.DsOptionGroup).toBeTypeOf('function');
    expect(barrel.DsDatePicker).toBeTypeOf('function');
    expect(barrel.DsCalendar).toBeTypeOf('function');
    expect(barrel.DsPagination).toBeTypeOf('function');
    expect(barrel.DsSidebar).toBeTypeOf('function');
    expect(barrel.DsCarousel).toBeTypeOf('function');
    expect(barrel.DsDataTable).toBeTypeOf('function');
    expect(indexJs).not.toMatch(/customElements\.define/);
  });

  test('class entry does not register ds-button, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/button');
    expect(classModule.DsButton).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/button/ds-button.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/button/define');
    expect(customElements.get('ds-button')).toBe(classModule.DsButton);
  });

  test('class entry does not register ds-link, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/link');
    expect(classModule.DsLink).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/link/ds-link.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/link/define');
    expect(customElements.get('ds-link')).toBe(classModule.DsLink);
  });

  test('class entry does not register ds-badge, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/badge');
    expect(classModule.DsBadge).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/badge/ds-badge.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/badge/define');
    expect(customElements.get('ds-badge')).toBe(classModule.DsBadge);
  });

  test('class entry does not register ds-text-input, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/text-input');
    expect(classModule.DsTextInput).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/text-input/ds-text-input.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/text-input/define');
    expect(customElements.get('ds-text-input')).toBe(classModule.DsTextInput);
  });

  test('class entry does not register ds-textarea, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/textarea');
    expect(classModule.DsTextarea).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/textarea/ds-textarea.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);
    expect(readFileSync(join(packageRoot, 'dist/textarea/index.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/textarea/define');
    expect(customElements.get('ds-textarea')).toBe(classModule.DsTextarea);
  });

  test('class entry does not register ds-checkbox, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/checkbox');
    expect(classModule.DsCheckbox).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/checkbox/ds-checkbox.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/checkbox/define');
    expect(customElements.get('ds-checkbox')).toBe(classModule.DsCheckbox);
  });

  test('class entry does not register ds-switch, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/switch');
    expect(classModule.DsSwitch).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/switch/ds-switch.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/switch/define');
    expect(customElements.get('ds-switch')).toBe(classModule.DsSwitch);
  });

  test('class entry does not register ds-alert, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/alert');
    expect(classModule.DsAlert).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/alert/ds-alert.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/alert/define');
    expect(customElements.get('ds-alert')).toBe(classModule.DsAlert);
  });

  test('class entry does not register ds-card, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/card');
    expect(classModule.DsCard).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/card/ds-card.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/card/define');
    expect(customElements.get('ds-card')).toBe(classModule.DsCard);
  });

  test('class entry does not register ds-radio-group or ds-radio, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/radio-group');
    expect(classModule.DsRadioGroup).toBeTypeOf('function');
    expect(classModule.DsRadio).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/radio-group/index.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(
      readFileSync(join(packageRoot, 'dist/radio-group/ds-radio-group.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);
    expect(readFileSync(join(packageRoot, 'dist/radio-group/ds-radio.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/radio-group/define');
    expect(customElements.get('ds-radio-group')).toBe(classModule.DsRadioGroup);
    expect(customElements.get('ds-radio')).toBe(classModule.DsRadio);
  });

  test('class entry does not register ds-progress, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/progress');
    expect(classModule.DsProgress).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/progress/ds-progress.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/progress/define');
    expect(customElements.get('ds-progress')).toBe(classModule.DsProgress);
  });

  test('class entry does not register ds-spinner, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/spinner');
    expect(classModule.DsSpinner).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/spinner/ds-spinner.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/spinner/define');
    expect(customElements.get('ds-spinner')).toBe(classModule.DsSpinner);
  });

  test('class entry does not register ds-counter, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/counter');
    expect(classModule.DsCounter).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/counter/ds-counter.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/counter/define');
    expect(customElements.get('ds-counter')).toBe(classModule.DsCounter);
  });

  test('class entry does not register ds-accordion or ds-accordion-item, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/accordion');
    expect(classModule.DsAccordion).toBeTypeOf('function');
    expect(classModule.DsAccordionItem).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/accordion/index.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(
      readFileSync(join(packageRoot, 'dist/accordion/ds-accordion.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);
    expect(
      readFileSync(join(packageRoot, 'dist/accordion/ds-accordion-item.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/accordion/define');
    expect(customElements.get('ds-accordion')).toBe(classModule.DsAccordion);
    expect(customElements.get('ds-accordion-item')).toBe(classModule.DsAccordionItem);
  });

  test('class entry does not register ds-list or ds-list-item, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/list');
    expect(classModule.DsList).toBeTypeOf('function');
    expect(classModule.DsListItem).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/list/index.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/list/ds-list.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/list/ds-list-item.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/list/define');
    expect(customElements.get('ds-list')).toBe(classModule.DsList);
    expect(customElements.get('ds-list-item')).toBe(classModule.DsListItem);
  });

  test('class entry does not register ds-tabs, ds-tab, or ds-tab-panel, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/tabs');
    expect(classModule.DsTabs).toBeTypeOf('function');
    expect(classModule.DsTab).toBeTypeOf('function');
    expect(classModule.DsTabPanel).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/tabs/index.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/tabs/ds-tabs.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/tabs/ds-tab.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/tabs/ds-tab-panel.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/tabs/define');
    expect(customElements.get('ds-tabs')).toBe(classModule.DsTabs);
    expect(customElements.get('ds-tab')).toBe(classModule.DsTab);
    expect(customElements.get('ds-tab-panel')).toBe(classModule.DsTabPanel);
  });

  test('class entry does not register ds-modal, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/modal');
    expect(classModule.DsModal).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/modal/ds-modal.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/modal/define');
    expect(customElements.get('ds-modal')).toBe(classModule.DsModal);
  });

  test('class entry does not register ds-drawer, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/drawer');
    expect(classModule.DsDrawer).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/drawer/ds-drawer.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/drawer/define');
    expect(customElements.get('ds-drawer')).toBe(classModule.DsDrawer);
  });

  test('class entry does not register ds-tooltip, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/tooltip');
    expect(classModule.DsTooltip).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/tooltip/ds-tooltip.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/tooltip/define');
    expect(customElements.get('ds-tooltip')).toBe(classModule.DsTooltip);
  });

  test('class entry does not register ds-select or ds-option, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/select');
    expect(classModule.DsSelect).toBeTypeOf('function');
    expect(classModule.DsOption).toBeTypeOf('function');
    expect(classModule.DsOptionGroup).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/select/index.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/select/ds-select.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/select/ds-option.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(readFileSync(join(packageRoot, 'dist/select/ds-option-group.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/select/define');
    expect(customElements.get('ds-select')).toBe(classModule.DsSelect);
    expect(customElements.get('ds-option')).toBe(classModule.DsOption);
    expect(customElements.get('ds-option-group')).toBe(classModule.DsOptionGroup);
  });

  test('class entry does not register ds-date-picker, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/date-picker');
    expect(classModule.DsDatePicker).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/date-picker/ds-date-picker.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/date-picker/define');
    expect(customElements.get('ds-date-picker')).toBe(classModule.DsDatePicker);
    expect(customElements.get('ds-calendar')).toBeTypeOf('function');
  });

  test('class entry does not register ds-calendar, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/calendar');
    expect(classModule.DsCalendar).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/calendar/ds-calendar.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/calendar/define');
    expect(customElements.get('ds-calendar')).toBe(classModule.DsCalendar);
  });

  test('class entry does not register ds-pagination, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/pagination');
    expect(classModule.DsPagination).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/pagination/ds-pagination.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/pagination/define');
    expect(customElements.get('ds-pagination')).toBe(classModule.DsPagination);
  });

  test('class entry does not register ds-sidebar, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/sidebar');
    expect(classModule.DsSidebar).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/sidebar/ds-sidebar.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/sidebar/define');
    expect(customElements.get('ds-sidebar')).toBe(classModule.DsSidebar);
  });

  test('class entry does not register ds-carousel, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/carousel');
    expect(classModule.DsCarousel).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/carousel/ds-carousel.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/carousel/define');
    expect(customElements.get('ds-carousel')).toBe(classModule.DsCarousel);
  });

  test('class entry does not register ds-data-table, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/data-table');
    expect(classModule.DsDataTable).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/data-table/ds-data-table.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/data-table/define');
    expect(customElements.get('ds-data-table')).toBe(classModule.DsDataTable);
  });

  test('root barrel re-exports DsDrawerRole as a type-only public API', () => {
    const role: DsDrawerRole = 'dialog';
    expect(role).toBe('dialog');
    const alertRole: DsDrawerRole = 'alertdialog';
    expect(alertRole).toBe('alertdialog');
  });

  test('form-associated classes construct under Node without throwing', async () => {
    const { DsTextInput } = await import('@acme-ds/ui/text-input');
    const { DsTextarea } = await import('@acme-ds/ui/textarea');
    const { DsCheckbox } = await import('@acme-ds/ui/checkbox');
    const { DsSwitch } = await import('@acme-ds/ui/switch');
    const { DsRadioGroup, DsRadio } = await import('@acme-ds/ui/radio-group');
    const { DsProgress } = await import('@acme-ds/ui/progress');
    const { DsSpinner } = await import('@acme-ds/ui/spinner');
    const { DsCounter } = await import('@acme-ds/ui/counter');
    const { DsTabs, DsTab, DsTabPanel } = await import('@acme-ds/ui/tabs');
    const { DsModal } = await import('@acme-ds/ui/modal');
    const { DsDrawer } = await import('@acme-ds/ui/drawer');
    const { DsTooltip } = await import('@acme-ds/ui/tooltip');
    const { DsSelect, DsOption, DsOptionGroup } = await import('@acme-ds/ui/select');
    const { DsDatePicker } = await import('@acme-ds/ui/date-picker');
    const { DsCalendar } = await import('@acme-ds/ui/calendar');
    const { DsPagination } = await import('@acme-ds/ui/pagination');
    const { DsSidebar } = await import('@acme-ds/ui/sidebar');
    const { DsCarousel } = await import('@acme-ds/ui/carousel');
    const { DsDataTable } = await import('@acme-ds/ui/data-table');

    expect(() => new DsTextInput()).not.toThrow();
    expect(() => new DsTextarea()).not.toThrow();
    expect(() => new DsCheckbox()).not.toThrow();
    expect(() => new DsSwitch()).not.toThrow();
    expect(() => new DsRadioGroup()).not.toThrow();
    expect(() => new DsRadio()).not.toThrow();
    expect(() => new DsProgress()).not.toThrow();
    expect(() => new DsSpinner()).not.toThrow();
    expect(() => new DsCounter()).not.toThrow();
    expect(() => new DsTabs()).not.toThrow();
    expect(() => new DsTab()).not.toThrow();
    expect(() => new DsTabPanel()).not.toThrow();
    expect(() => new DsModal()).not.toThrow();
    expect(() => new DsDrawer()).not.toThrow();
    expect(() => new DsTooltip()).not.toThrow();
    expect(() => new DsSelect()).not.toThrow();
    expect(() => new DsOption()).not.toThrow();
    expect(() => new DsOptionGroup()).not.toThrow();
    expect(() => new DsDatePicker()).not.toThrow();
    expect(() => new DsCalendar()).not.toThrow();
    expect(() => new DsPagination()).not.toThrow();
    expect(() => new DsSidebar()).not.toThrow();
    expect(() => new DsCarousel()).not.toThrow();
    expect(() => new DsDataTable()).not.toThrow();
  });

  test('built modules keep lit external and ship declarations', () => {
    const buttonJs = readFileSync(join(packageRoot, 'dist/button/ds-button.js'), 'utf8');
    const buttonDefineJs = readFileSync(join(packageRoot, 'dist/button/define.js'), 'utf8');
    const linkJs = readFileSync(join(packageRoot, 'dist/link/ds-link.js'), 'utf8');
    const linkDefineJs = readFileSync(join(packageRoot, 'dist/link/define.js'), 'utf8');
    const badgeJs = readFileSync(join(packageRoot, 'dist/badge/ds-badge.js'), 'utf8');
    const badgeDefineJs = readFileSync(join(packageRoot, 'dist/badge/define.js'), 'utf8');
    const textInputJs = readFileSync(join(packageRoot, 'dist/text-input/ds-text-input.js'), 'utf8');
    const textInputDefineJs = readFileSync(
      join(packageRoot, 'dist/text-input/define.js'),
      'utf8',
    );
    const textareaJs = readFileSync(join(packageRoot, 'dist/textarea/ds-textarea.js'), 'utf8');
    const textareaIndexJs = readFileSync(join(packageRoot, 'dist/textarea/index.js'), 'utf8');
    const textareaDefineJs = readFileSync(join(packageRoot, 'dist/textarea/define.js'), 'utf8');
    const checkboxJs = readFileSync(join(packageRoot, 'dist/checkbox/ds-checkbox.js'), 'utf8');
    const checkboxDefineJs = readFileSync(join(packageRoot, 'dist/checkbox/define.js'), 'utf8');
    const switchJs = readFileSync(join(packageRoot, 'dist/switch/ds-switch.js'), 'utf8');
    const switchDefineJs = readFileSync(join(packageRoot, 'dist/switch/define.js'), 'utf8');
    const alertJs = readFileSync(join(packageRoot, 'dist/alert/ds-alert.js'), 'utf8');
    const alertDefineJs = readFileSync(join(packageRoot, 'dist/alert/define.js'), 'utf8');
    const cardJs = readFileSync(join(packageRoot, 'dist/card/ds-card.js'), 'utf8');
    const cardDefineJs = readFileSync(join(packageRoot, 'dist/card/define.js'), 'utf8');
    const radioGroupJs = readFileSync(join(packageRoot, 'dist/radio-group/index.js'), 'utf8');
    const radioGroupDefineJs = readFileSync(join(packageRoot, 'dist/radio-group/define.js'), 'utf8');
    const progressJs = readFileSync(join(packageRoot, 'dist/progress/ds-progress.js'), 'utf8');
    const progressDefineJs = readFileSync(join(packageRoot, 'dist/progress/define.js'), 'utf8');
    const spinnerJs = readFileSync(join(packageRoot, 'dist/spinner/ds-spinner.js'), 'utf8');
    const spinnerDefineJs = readFileSync(join(packageRoot, 'dist/spinner/define.js'), 'utf8');
    const counterJs = readFileSync(join(packageRoot, 'dist/counter/ds-counter.js'), 'utf8');
    const counterDefineJs = readFileSync(join(packageRoot, 'dist/counter/define.js'), 'utf8');
    const accordionJs = readFileSync(join(packageRoot, 'dist/accordion/index.js'), 'utf8');
    const accordionDefineJs = readFileSync(join(packageRoot, 'dist/accordion/define.js'), 'utf8');
    const listJs = readFileSync(join(packageRoot, 'dist/list/index.js'), 'utf8');
    const listDefineJs = readFileSync(join(packageRoot, 'dist/list/define.js'), 'utf8');
    const tabsJs = readFileSync(join(packageRoot, 'dist/tabs/index.js'), 'utf8');
    const tabsDefineJs = readFileSync(join(packageRoot, 'dist/tabs/define.js'), 'utf8');
    const modalJs = readFileSync(join(packageRoot, 'dist/modal/ds-modal.js'), 'utf8');
    const modalDefineJs = readFileSync(join(packageRoot, 'dist/modal/define.js'), 'utf8');
    const drawerJs = readFileSync(join(packageRoot, 'dist/drawer/ds-drawer.js'), 'utf8');
    const drawerDefineJs = readFileSync(join(packageRoot, 'dist/drawer/define.js'), 'utf8');
    const tooltipJs = readFileSync(join(packageRoot, 'dist/tooltip/ds-tooltip.js'), 'utf8');
    const tooltipDefineJs = readFileSync(join(packageRoot, 'dist/tooltip/define.js'), 'utf8');
    const selectJs = readFileSync(join(packageRoot, 'dist/select/index.js'), 'utf8');
    const selectDefineJs = readFileSync(join(packageRoot, 'dist/select/define.js'), 'utf8');
    const datePickerJs = readFileSync(
      join(packageRoot, 'dist/date-picker/ds-date-picker.js'),
      'utf8',
    );
    const datePickerDefineJs = readFileSync(
      join(packageRoot, 'dist/date-picker/define.js'),
      'utf8',
    );
    const calendarJs = readFileSync(join(packageRoot, 'dist/calendar/ds-calendar.js'), 'utf8');
    const calendarDefineJs = readFileSync(join(packageRoot, 'dist/calendar/define.js'), 'utf8');
    const paginationJs = readFileSync(
      join(packageRoot, 'dist/pagination/ds-pagination.js'),
      'utf8',
    );
    const paginationDefineJs = readFileSync(
      join(packageRoot, 'dist/pagination/define.js'),
      'utf8',
    );
    const sidebarJs = readFileSync(join(packageRoot, 'dist/sidebar/ds-sidebar.js'), 'utf8');
    const sidebarDefineJs = readFileSync(join(packageRoot, 'dist/sidebar/define.js'), 'utf8');
    const carouselJs = readFileSync(join(packageRoot, 'dist/carousel/ds-carousel.js'), 'utf8');
    const carouselDefineJs = readFileSync(join(packageRoot, 'dist/carousel/define.js'), 'utf8');
    const dataTableJs = readFileSync(join(packageRoot, 'dist/data-table/ds-data-table.js'), 'utf8');
    const dataTableDefineJs = readFileSync(join(packageRoot, 'dist/data-table/define.js'), 'utf8');
    const buttonDts = readFileSync(join(packageRoot, 'dist/button/ds-button.d.ts'), 'utf8');
    const linkDts = readFileSync(join(packageRoot, 'dist/link/ds-link.d.ts'), 'utf8');
    const badgeDts = readFileSync(join(packageRoot, 'dist/badge/ds-badge.d.ts'), 'utf8');
    const textInputDts = readFileSync(
      join(packageRoot, 'dist/text-input/ds-text-input.d.ts'),
      'utf8',
    );
    const textareaDts = readFileSync(
      join(packageRoot, 'dist/textarea/ds-textarea.d.ts'),
      'utf8',
    );
    const textareaIndexDts = readFileSync(join(packageRoot, 'dist/textarea/index.d.ts'), 'utf8');
    const checkboxDts = readFileSync(join(packageRoot, 'dist/checkbox/ds-checkbox.d.ts'), 'utf8');
    const switchDts = readFileSync(join(packageRoot, 'dist/switch/ds-switch.d.ts'), 'utf8');
    const alertDts = readFileSync(join(packageRoot, 'dist/alert/ds-alert.d.ts'), 'utf8');
    const cardDts = readFileSync(join(packageRoot, 'dist/card/ds-card.d.ts'), 'utf8');
    const radioGroupDts = readFileSync(join(packageRoot, 'dist/radio-group/index.d.ts'), 'utf8');
    const radioGroupClassDts = readFileSync(
      join(packageRoot, 'dist/radio-group/ds-radio-group.d.ts'),
      'utf8',
    );
    const radioDts = readFileSync(join(packageRoot, 'dist/radio-group/ds-radio.d.ts'), 'utf8');
    const progressDts = readFileSync(join(packageRoot, 'dist/progress/ds-progress.d.ts'), 'utf8');
    const spinnerDts = readFileSync(join(packageRoot, 'dist/spinner/ds-spinner.d.ts'), 'utf8');
    const counterDts = readFileSync(join(packageRoot, 'dist/counter/ds-counter.d.ts'), 'utf8');
    const accordionDts = readFileSync(join(packageRoot, 'dist/accordion/index.d.ts'), 'utf8');
    const accordionClassDts = readFileSync(
      join(packageRoot, 'dist/accordion/ds-accordion.d.ts'),
      'utf8',
    );
    const accordionItemDts = readFileSync(
      join(packageRoot, 'dist/accordion/ds-accordion-item.d.ts'),
      'utf8',
    );
    const listDts = readFileSync(join(packageRoot, 'dist/list/index.d.ts'), 'utf8');
    const listClassDts = readFileSync(join(packageRoot, 'dist/list/ds-list.d.ts'), 'utf8');
    const listItemDts = readFileSync(join(packageRoot, 'dist/list/ds-list-item.d.ts'), 'utf8');
    const tabsDts = readFileSync(join(packageRoot, 'dist/tabs/index.d.ts'), 'utf8');
    const tabsClassDts = readFileSync(join(packageRoot, 'dist/tabs/ds-tabs.d.ts'), 'utf8');
    const tabDts = readFileSync(join(packageRoot, 'dist/tabs/ds-tab.d.ts'), 'utf8');
    const tabPanelDts = readFileSync(join(packageRoot, 'dist/tabs/ds-tab-panel.d.ts'), 'utf8');
    const modalDts = readFileSync(join(packageRoot, 'dist/modal/ds-modal.d.ts'), 'utf8');
    const drawerDts = readFileSync(join(packageRoot, 'dist/drawer/ds-drawer.d.ts'), 'utf8');
    const tooltipDts = readFileSync(join(packageRoot, 'dist/tooltip/ds-tooltip.d.ts'), 'utf8');
    const selectDts = readFileSync(join(packageRoot, 'dist/select/index.d.ts'), 'utf8');
    const selectClassDts = readFileSync(join(packageRoot, 'dist/select/ds-select.d.ts'), 'utf8');
    const optionDts = readFileSync(join(packageRoot, 'dist/select/ds-option.d.ts'), 'utf8');
    const optionGroupDts = readFileSync(
      join(packageRoot, 'dist/select/ds-option-group.d.ts'),
      'utf8',
    );
    const datePickerDts = readFileSync(
      join(packageRoot, 'dist/date-picker/ds-date-picker.d.ts'),
      'utf8',
    );
    const calendarDts = readFileSync(join(packageRoot, 'dist/calendar/ds-calendar.d.ts'), 'utf8');
    const paginationDts = readFileSync(
      join(packageRoot, 'dist/pagination/ds-pagination.d.ts'),
      'utf8',
    );
    const sidebarDts = readFileSync(join(packageRoot, 'dist/sidebar/ds-sidebar.d.ts'), 'utf8');
    const carouselDts = readFileSync(join(packageRoot, 'dist/carousel/ds-carousel.d.ts'), 'utf8');
    const dataTableDts = readFileSync(join(packageRoot, 'dist/data-table/ds-data-table.d.ts'), 'utf8');
    const indexDts = readFileSync(join(packageRoot, 'dist/index.d.ts'), 'utf8');
    const distJs = [
      buttonJs,
      buttonDefineJs,
      linkJs,
      linkDefineJs,
      badgeJs,
      badgeDefineJs,
      textInputJs,
      textInputDefineJs,
      textareaJs,
      textareaIndexJs,
      textareaDefineJs,
      checkboxJs,
      checkboxDefineJs,
      switchJs,
      switchDefineJs,
      alertJs,
      alertDefineJs,
      cardJs,
      cardDefineJs,
      radioGroupJs,
      radioGroupDefineJs,
      progressJs,
      progressDefineJs,
      spinnerJs,
      spinnerDefineJs,
      counterJs,
      counterDefineJs,
      accordionJs,
      accordionDefineJs,
      listJs,
      listDefineJs,
      tabsJs,
      tabsDefineJs,
      modalJs,
      modalDefineJs,
      drawerJs,
      drawerDefineJs,
      tooltipJs,
      tooltipDefineJs,
      selectJs,
      selectDefineJs,
      datePickerJs,
      datePickerDefineJs,
      calendarJs,
      calendarDefineJs,
      paginationJs,
      paginationDefineJs,
      sidebarJs,
      sidebarDefineJs,
      carouselJs,
      carouselDefineJs,
      dataTableJs,
      dataTableDefineJs,
      readFileSync(join(packageRoot, 'dist/index.js'), 'utf8'),
    ].join('\n');
    const pkg = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
      peerDependencies?: { lit?: string };
      exports?: Record<string, unknown>;
    };

    expect(distJs).toMatch(/from\s+['"]lit(?:\/[^'"]*)?['"]/);
    expect(buttonJs).not.toMatch(/customElements\.define/);
    expect(buttonDefineJs).toMatch(/customElements\.define/);
    expect(linkJs).not.toMatch(/customElements\.define/);
    expect(linkDefineJs).toMatch(/customElements\.define/);
    expect(badgeJs).not.toMatch(/customElements\.define/);
    expect(badgeDefineJs).toMatch(/customElements\.define/);
    expect(textInputJs).not.toMatch(/customElements\.define/);
    expect(textInputDefineJs).toMatch(/customElements\.define/);
    expect(textareaJs).not.toMatch(/customElements\.define/);
    expect(textareaIndexJs).not.toMatch(/customElements\.define/);
    expect(textareaDefineJs).toMatch(/customElements\.define/);
    expect(checkboxJs).not.toMatch(/customElements\.define/);
    expect(checkboxDefineJs).toMatch(/customElements\.define/);
    expect(switchJs).not.toMatch(/customElements\.define/);
    expect(switchDefineJs).toMatch(/customElements\.define/);
    expect(alertJs).not.toMatch(/customElements\.define/);
    expect(alertDefineJs).toMatch(/customElements\.define/);
    expect(cardJs).not.toMatch(/customElements\.define/);
    expect(cardDefineJs).toMatch(/customElements\.define/);
    expect(radioGroupJs).not.toMatch(/customElements\.define/);
    expect(radioGroupDefineJs).toMatch(/customElements\.define/);
    expect(progressJs).not.toMatch(/customElements\.define/);
    expect(progressDefineJs).toMatch(/customElements\.define/);
    expect(spinnerJs).not.toMatch(/customElements\.define/);
    expect(spinnerDefineJs).toMatch(/customElements\.define/);
    expect(counterJs).not.toMatch(/customElements\.define/);
    expect(counterDefineJs).toMatch(/customElements\.define/);
    expect(accordionJs).not.toMatch(/customElements\.define/);
    expect(accordionDefineJs).toMatch(/customElements\.define/);
    expect(listJs).not.toMatch(/customElements\.define/);
    expect(listDefineJs).toMatch(/customElements\.define/);
    expect(tabsJs).not.toMatch(/customElements\.define/);
    expect(tabsDefineJs).toMatch(/customElements\.define/);
    expect(modalJs).not.toMatch(/customElements\.define/);
    expect(modalDefineJs).toMatch(/customElements\.define/);
    expect(drawerJs).not.toMatch(/customElements\.define/);
    expect(drawerDefineJs).toMatch(/customElements\.define/);
    expect(tooltipJs).not.toMatch(/customElements\.define/);
    expect(tooltipDefineJs).toMatch(/customElements\.define/);
    expect(selectJs).not.toMatch(/customElements\.define/);
    expect(selectDefineJs).toMatch(/customElements\.define/);
    expect(datePickerJs).not.toMatch(/customElements\.define/);
    expect(datePickerDefineJs).toMatch(/customElements\.define/);
    expect(calendarJs).not.toMatch(/customElements\.define/);
    expect(calendarDefineJs).toMatch(/customElements\.define/);
    expect(paginationJs).not.toMatch(/customElements\.define/);
    expect(paginationDefineJs).toMatch(/customElements\.define/);
    expect(sidebarJs).not.toMatch(/customElements\.define/);
    expect(sidebarDefineJs).toMatch(/customElements\.define/);
    expect(carouselJs).not.toMatch(/customElements\.define/);
    expect(carouselDefineJs).toMatch(/customElements\.define/);
    expect(dataTableJs).not.toMatch(/customElements\.define/);
    expect(dataTableDefineJs).toMatch(/customElements\.define/);
    expect(dataTableJs).toMatch(/from\s+['"]@tanstack\/lit-table['"]/);
    expect(distJs).not.toMatch(/lit-html\/lit-html\.js/);
    expect(buttonDts).toMatch(/export declare class DsButton/);
    expect(linkDts).toMatch(/export declare class DsLink/);
    expect(linkDts).toMatch(/DsLinkPressEventDetail/);
    expect(badgeDts).toMatch(/export declare class DsBadge/);
    expect(textInputDts).toMatch(/export declare class DsTextInput/);
    expect(textInputDts).toMatch(/DsTextInputEventDetail/);
    expect(textareaDts).toMatch(/export declare class DsTextarea/);
    expect(textareaDts).toMatch(/DsTextareaEventDetail/);
    expect(textareaIndexDts).toMatch(/DsTextarea/);
    expect(checkboxDts).toMatch(/export declare class DsCheckbox/);
    expect(checkboxDts).toMatch(/DsCheckboxChangeEventDetail/);
    expect(switchDts).toMatch(/export declare class DsSwitch/);
    expect(switchDts).toMatch(/DsSwitchChangeEventDetail/);
    expect(alertDts).toMatch(/export declare class DsAlert/);
    expect(alertDts).toMatch(/DsAlertDismissEventDetail/);
    expect(cardDts).toMatch(/export declare class DsCard/);
    expect(radioGroupDts).toMatch(/DsRadioGroup/);
    expect(radioGroupDts).toMatch(/DsRadio/);
    expect(radioGroupClassDts).toMatch(/export declare class DsRadioGroup/);
    expect(radioGroupClassDts).toMatch(/DsRadioGroupChangeEventDetail/);
    expect(radioDts).toMatch(/export declare class DsRadio/);
    expect(progressDts).toMatch(/export declare class DsProgress/);
    expect(spinnerDts).toMatch(/export declare class DsSpinner/);
    expect(counterDts).toMatch(/export declare class DsCounter/);
    expect(counterDts).toMatch(/DsCounterChangeEventDetail/);
    expect(accordionDts).toMatch(/DsAccordion/);
    expect(accordionDts).toMatch(/DsAccordionItem/);
    expect(accordionClassDts).toMatch(/export declare class DsAccordion/);
    expect(accordionItemDts).toMatch(/export declare class DsAccordionItem/);
    expect(accordionItemDts).toMatch(/DsAccordionToggleEventDetail/);
    expect(listDts).toMatch(/DsList/);
    expect(listDts).toMatch(/DsListItem/);
    expect(listClassDts).toMatch(/export declare class DsList/);
    expect(listItemDts).toMatch(/export declare class DsListItem/);
    expect(listItemDts).toMatch(/DsListItemSelectEventDetail/);
    expect(tabsDts).toMatch(/DsTabs/);
    expect(tabsDts).toMatch(/DsTab/);
    expect(tabsDts).toMatch(/DsTabPanel/);
    expect(tabsClassDts).toMatch(/export declare class DsTabs/);
    expect(tabsClassDts).toMatch(/DsTabChangeEventDetail/);
    expect(tabDts).toMatch(/export declare class DsTab/);
    expect(tabPanelDts).toMatch(/export declare class DsTabPanel/);
    expect(modalDts).toMatch(/export declare class DsModal/);
    expect(modalDts).toMatch(/DsModalCloseEventDetail/);
    expect(modalDts).toMatch(/DsModalDismissAttemptEventDetail/);
    expect(drawerDts).toMatch(/export declare class DsDrawer/);
    expect(drawerDts).toMatch(/DsDrawerCloseEventDetail/);
    expect(drawerDts).toMatch(/DsDrawerDismissAttemptEventDetail/);
    expect(tooltipDts).toMatch(/export declare class DsTooltip/);
    expect(tooltipDts).toMatch(/DsTooltipMode/);
    expect(selectDts).toMatch(/DsSelect/);
    expect(selectDts).toMatch(/DsOption/);
    expect(selectDts).toMatch(/DsOptionGroup/);
    expect(selectClassDts).toMatch(/export declare class DsSelect/);
    expect(selectClassDts).toMatch(/DsSelectChangeEventDetail/);
    expect(optionDts).toMatch(/export declare class DsOption/);
    expect(optionGroupDts).toMatch(/export declare class DsOptionGroup/);
    expect(datePickerDts).toMatch(/export declare class DsDatePicker/);
    expect(datePickerDts).toMatch(/DsDatePickerChangeEventDetail/);
    expect(calendarDts).toMatch(/export declare class DsCalendar/);
    expect(calendarDts).toMatch(/DsCalendarChangeEventDetail/);
    expect(calendarDts).toMatch(/DsCalendarDayContext/);
    expect(paginationDts).toMatch(/export declare class DsPagination/);
    expect(paginationDts).toMatch(/DsPageChangeDetail/);
    expect(sidebarDts).toMatch(/export declare class DsSidebar/);
    expect(sidebarDts).toMatch(/DsSidebarOpenChangeEventDetail/);
    expect(sidebarDts).toMatch(/DsSidebarCollapseChangeEventDetail/);
    expect(sidebarDts).toMatch(/DsSidebarCloseRequestEventDetail/);
    expect(carouselDts).toMatch(/export declare class DsCarousel/);
    expect(carouselDts).toMatch(/DsCarouselSlideChangeEventDetail/);
    expect(carouselDts).toMatch(/DsCarouselSlideChangeSource/);
    expect(dataTableDts).toMatch(/export declare class DsDataTable/);
    expect(dataTableDts).toMatch(/DsDataTableSortChangeDetail/);
    expect(dataTableDts).toMatch(/DsDataTableSelectionChangeDetail/);
    expect(dataTableDts).toMatch(/DsDataTableFilterChangeDetail/);
    expect(dataTableDts).toMatch(/DsDataTableColumnVisibilityChangeDetail/);
    expect(dataTableDts).toMatch(/DsDataTableCellContext/);
    expect(indexDts).toMatch(/DsLink/);
    expect(indexDts).toMatch(/DsBadge/);
    expect(indexDts).toMatch(/DsTextInput/);
    expect(indexDts).toMatch(/DsTextarea/);
    expect(indexDts).toMatch(/DsCheckbox/);
    expect(indexDts).toMatch(/DsSwitch/);
    expect(indexDts).toMatch(/DsAlert/);
    expect(indexDts).toMatch(/DsCard/);
    expect(indexDts).toMatch(/DsRadioGroup/);
    expect(indexDts).toMatch(/DsRadio/);
    expect(indexDts).toMatch(/DsProgress/);
    expect(indexDts).toMatch(/DsSpinner/);
    expect(indexDts).toMatch(/DsCounter/);
    expect(indexDts).toMatch(/DsAccordion/);
    expect(indexDts).toMatch(/DsAccordionItem/);
    expect(indexDts).toMatch(/DsList/);
    expect(indexDts).toMatch(/DsListItem/);
    expect(indexDts).toMatch(/DsTabs/);
    expect(indexDts).toMatch(/DsTab/);
    expect(indexDts).toMatch(/DsTabPanel/);
    expect(indexDts).toMatch(/DsModal/);
    expect(indexDts).toMatch(/DsDrawer/);
    expect(indexDts).toMatch(/DsDrawerRole/);
    expect(indexDts).toMatch(/DsTooltip/);
    expect(indexDts).toMatch(/DsTooltipMode/);
    expect(indexDts).toMatch(/DsSelect/);
    expect(indexDts).toMatch(/DsOption/);
    expect(indexDts).toMatch(/DsOptionGroup/);
    expect(indexDts).toMatch(/DsSelectChangeEventDetail/);
    expect(indexDts).toMatch(/DsDatePicker/);
    expect(indexDts).toMatch(/DsDatePickerChangeEventDetail/);
    expect(indexDts).toMatch(/DsCalendar/);
    expect(indexDts).toMatch(/DsCalendarChangeEventDetail/);
    expect(indexDts).toMatch(/DsPagination/);
    expect(indexDts).toMatch(/DsPageChangeDetail/);
    expect(indexDts).toMatch(/DsSidebar/);
    expect(indexDts).toMatch(/DsSidebarOpenChangeEventDetail/);
    expect(indexDts).toMatch(/DsCarousel/);
    expect(indexDts).toMatch(/DsCarouselSlideChangeEventDetail/);
    expect(indexDts).toMatch(/DsDataTable/);
    expect(indexDts).toMatch(/DsDataTableSortChangeDetail/);
    expect(indexDts).toMatch(/DsDataTableSelectionChangeDetail/);
    expect(indexDts).toMatch(/DsTabChangeEventDetail/);
    expect(indexDts).toMatch(/DsModalCloseEventDetail/);
    expect(indexDts).toMatch(/DsModalDismissAttemptEventDetail/);
    expect(indexDts).toMatch(/DsDrawerCloseEventDetail/);
    expect(indexDts).toMatch(/DsDrawerDismissAttemptEventDetail/);
    expect(indexDts).toMatch(/DsDrawerRole/);
    expect(indexDts).toMatch(/DsLinkPressEventDetail/);
    expect(indexDts).toMatch(/DsAlertDismissEventDetail/);
    expect(pkg.peerDependencies?.lit).toBe('^3.3.3');
    expect(pkg.exports).toHaveProperty('./button');
    expect(pkg.exports).toHaveProperty('./button/define');
    expect(pkg.exports).toHaveProperty('./link');
    expect(pkg.exports).toHaveProperty('./link/define');
    expect(pkg.exports).toHaveProperty('./badge');
    expect(pkg.exports).toHaveProperty('./badge/define');
    expect(pkg.exports).toHaveProperty('./text-input');
    expect(pkg.exports).toHaveProperty('./text-input/define');
    expect(pkg.exports).toHaveProperty('./textarea');
    expect(pkg.exports).toHaveProperty('./textarea/define');
    expect(pkg.exports).toHaveProperty('./checkbox');
    expect(pkg.exports).toHaveProperty('./checkbox/define');
    expect(pkg.exports).toHaveProperty('./switch');
    expect(pkg.exports).toHaveProperty('./switch/define');
    expect(pkg.exports).toHaveProperty('./alert');
    expect(pkg.exports).toHaveProperty('./alert/define');
    expect(pkg.exports).toHaveProperty('./card');
    expect(pkg.exports).toHaveProperty('./card/define');
    expect(pkg.exports).toHaveProperty('./radio-group');
    expect(pkg.exports).toHaveProperty('./radio-group/define');
    expect(pkg.exports).toHaveProperty('./progress');
    expect(pkg.exports).toHaveProperty('./progress/define');
    expect(pkg.exports).toHaveProperty('./spinner');
    expect(pkg.exports).toHaveProperty('./spinner/define');
    expect(pkg.exports).toHaveProperty('./counter');
    expect(pkg.exports).toHaveProperty('./counter/define');
    expect(pkg.exports).toHaveProperty('./accordion');
    expect(pkg.exports).toHaveProperty('./accordion/define');
    expect(pkg.exports).toHaveProperty('./list');
    expect(pkg.exports).toHaveProperty('./list/define');
    expect(pkg.exports).toHaveProperty('./tabs');
    expect(pkg.exports).toHaveProperty('./tabs/define');
    expect(pkg.exports).toHaveProperty('./modal');
    expect(pkg.exports).toHaveProperty('./modal/define');
    expect(pkg.exports).toHaveProperty('./drawer');
    expect(pkg.exports).toHaveProperty('./drawer/define');
    expect(pkg.exports).toHaveProperty('./tooltip');
    expect(pkg.exports).toHaveProperty('./tooltip/define');
    expect(pkg.exports).toHaveProperty('./select');
    expect(pkg.exports).toHaveProperty('./select/define');
    expect(pkg.exports).toHaveProperty('./date-picker');
    expect(pkg.exports).toHaveProperty('./date-picker/define');
    expect(pkg.exports).toHaveProperty('./calendar');
    expect(pkg.exports).toHaveProperty('./calendar/define');
    expect(pkg.exports).toHaveProperty('./pagination');
    expect(pkg.exports).toHaveProperty('./pagination/define');
    expect(pkg.exports).toHaveProperty('./sidebar');
    expect(pkg.exports).toHaveProperty('./sidebar/define');
    expect(pkg.exports).toHaveProperty('./carousel');
    expect(pkg.exports).toHaveProperty('./carousel/define');
    expect(pkg.exports).toHaveProperty('./data-table');
    expect(pkg.exports).toHaveProperty('./data-table/define');
    expect(pkg.exports).toHaveProperty('./custom-elements.json');

    const manifest = JSON.parse(
      readFileSync(join(packageRoot, 'custom-elements.json'), 'utf8'),
    ) as {
      modules?: Array<{
        path?: string;
        exports?: Array<{
          kind?: string;
          declaration?: { module?: string };
        }>;
      }>;
    };
    const serialized = JSON.stringify(manifest);
    expect(serialized).not.toMatch(/internal\//);
    expect(serialized).not.toMatch(/#formDisabled|#defaultValue|#defaultChecked/);
    for (const module of manifest.modules ?? []) {
      expect(module.path?.startsWith('/')).toBeFalsy();
      for (const entry of module.exports ?? []) {
        if (entry.kind === 'custom-element-definition') {
          expect(entry.declaration?.module?.startsWith('/')).toBe(false);
        }
      }
    }
  });

  test('lifecycle methods stay free of browser globals', () => {
    for (const relative of [
      'src/button/ds-button.ts',
      'src/link/ds-link.ts',
      'src/badge/ds-badge.ts',
      'src/text-input/ds-text-input.ts',
      'src/textarea/ds-textarea.ts',
      'src/checkbox/ds-checkbox.ts',
      'src/switch/ds-switch.ts',
      'src/alert/ds-alert.ts',
      'src/card/ds-card.ts',
      'src/radio-group/ds-radio-group.ts',
      'src/radio-group/ds-radio.ts',
      'src/progress/ds-progress.ts',
      'src/spinner/ds-spinner.ts',
      'src/counter/ds-counter.ts',
      'src/accordion/ds-accordion.ts',
      'src/accordion/ds-accordion-item.ts',
      'src/list/ds-list.ts',
      'src/list/ds-list-item.ts',
      'src/tabs/ds-tabs.ts',
      'src/tabs/ds-tab.ts',
      'src/tabs/ds-tab-panel.ts',
      'src/modal/ds-modal.ts',
      'src/drawer/ds-drawer.ts',
      'src/tooltip/ds-tooltip.ts',
      'src/select/ds-select.ts',
      'src/select/ds-option.ts',
      'src/select/ds-option-group.ts',
      'src/date-picker/ds-date-picker.ts',
      'src/date-picker/date-utils.ts',
      'src/calendar/ds-calendar.ts',
      'src/calendar/calendar-utils.ts',
      'src/pagination/ds-pagination.ts',
      'src/pagination/pagination-utils.ts',
      'src/sidebar/ds-sidebar.ts',
      'src/carousel/ds-carousel.ts',
      'src/data-table/ds-data-table.ts',
      'src/internal/id.ts',
      'src/internal/form-associated.ts',
      'src/internal/slot.ts',
      'src/internal/roving-tabindex.ts',
      'src/internal/floating.ts',
      'src/internal/dialog-overlay.ts',
    ]) {
      const source = readFileSync(join(packageRoot, relative), 'utf8');
      expect(source).not.toMatch(/\bwindow\b/);
      expect(source).not.toMatch(/\bdocument\b/);
      if (relative === 'src/tabs/ds-tabs.ts') {
        expect(source).toMatch(/firstUpdated\(\)[\s\S]*ResizeObserver/);
        expect(source).toMatch(/disconnectedCallback\(\)[\s\S]*disconnect/);
        const constructorBody = source.match(/constructor\([^)]*\)[^{]*\{[\s\S]*?\n {2}\}/)?.[0] ?? '';
        const connectedBody =
          source.match(/connectedCallback\(\): void \{[\s\S]*?\n {2}\}/)?.[0] ?? '';
        const renderBody = source.match(/override render\(\) \{[\s\S]*?\n {2}\}/)?.[0] ?? '';
        expect(constructorBody).not.toMatch(/\bResizeObserver\b/);
        expect(connectedBody).not.toMatch(/\bResizeObserver\b/);
        expect(renderBody).not.toMatch(/\bResizeObserver\b/);
      } else {
        expect(source).not.toMatch(/\bResizeObserver\b/);
      }
      expect(source).not.toMatch(/\blocalStorage\b/);
    }
  });
});
