import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type {
  DsDataTable,
  DsDataTableColumn,
  DsDataTableColumnVisibilityChangeDetail,
  DsDataTableFilterChangeDetail,
  DsDataTableSelectionChangeDetail,
  DsDataTableSortChangeDetail,
} from './ds-data-table.js';

interface Person {
  id: string;
  name: string;
  role: string;
  hours: number;
}

const columns: Array<DsDataTableColumn<Person>> = [
  { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
  { id: 'role', header: 'Role', accessorKey: 'role', sortable: true },
  { id: 'hours', header: 'Hours', accessorKey: 'hours', sortable: true, align: 'end' },
];

const rows: Person[] = [
  { id: 'ada', name: 'Ada Lovelace', role: 'Analyst', hours: 32 },
  { id: 'alan', name: 'Alan Turing', role: 'Scientist', hours: 28 },
  { id: 'grace', name: 'Grace Hopper', role: 'Officer', hours: 36 },
];

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const elements = document.querySelectorAll('ds-data-table');
  const element = elements[elements.length - 1];
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-data-table did not render');
  }
  await (element as DsDataTable<Person>).updateComplete;
  return element as DsDataTable<Person>;
}

function tableEl(element: DsDataTable<Person>): HTMLTableElement {
  const node = element.shadowRoot?.querySelector('table');
  if (!(node instanceof HTMLTableElement)) {
    throw new Error('table missing');
  }
  return node;
}

function region(element: DsDataTable<Person>): HTMLElement {
  const node = element.shadowRoot?.querySelector('[part="region"]');
  if (!(node instanceof HTMLElement)) {
    throw new Error('region missing');
  }
  return node;
}

function headerCells(element: DsDataTable<Person>): HTMLTableCellElement[] {
  return Array.from(tableEl(element).querySelectorAll('thead th'));
}

function bodyRows(element: DsDataTable<Person>): HTMLTableRowElement[] {
  return Array.from(tableEl(element).querySelectorAll('tbody tr'));
}

function cellTexts(element: DsDataTable<Person>): string[][] {
  return bodyRows(element)
    .filter((row) => row.querySelectorAll('td').length > 1)
    .map((row) =>
      Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim() ?? ''),
    );
}

function applyTheme(theme: 'light' | 'dark'): void {
  document.documentElement.dataset['theme'] = theme;
}

async function configuredTable(
  extras: Partial<DsDataTable<Person>> = {},
): Promise<DsDataTable<Person>> {
  const element = await mount(html`<ds-data-table label="People"></ds-data-table>`);
  element.columns = extras.columns ?? columns;
  element.rows = extras.rows ?? rows;
  if (extras.selectable) {
    element.selectable = extras.selectable;
  }
  if (extras.sorting) {
    element.sorting = extras.sorting;
  }
  if (extras.selectedRowIds) {
    element.selectedRowIds = extras.selectedRowIds;
  }
  if (extras.caption) {
    element.caption = extras.caption;
  }
  if (extras.stickyHeader) {
    element.stickyHeader = extras.stickyHeader;
  }
  if (extras.striped) {
    element.striped = extras.striped;
  }
  if (extras.density) {
    element.density = extras.density;
  }
  if (extras.loading) {
    element.loading = extras.loading;
  }
  if (extras.manualSorting) {
    element.manualSorting = extras.manualSorting;
  }
  if (extras.emptyText) {
    element.emptyText = extras.emptyText;
  }
  if (extras.rowIdKey) {
    element.rowIdKey = extras.rowIdKey;
  }
  if (extras.getRowId) {
    element.getRowId = extras.getRowId;
  }
  if (extras.globalFilter) {
    element.globalFilter = extras.globalFilter;
  }
  if (extras.columnFilters) {
    element.columnFilters = extras.columnFilters;
  }
  if (extras.columnVisibility) {
    element.columnVisibility = extras.columnVisibility;
  }
  if (extras.filteredEmptyText) {
    element.filteredEmptyText = extras.filteredEmptyText;
  }
  await element.updateComplete;
  return element;
}

describe('ds-data-table', () => {
  test('renders a semantic table with caption, column headers, and accessible region', async () => {
    const element = await configuredTable({ caption: 'Team roster' });
    const table = tableEl(element);
    expect(table.querySelector('caption')?.textContent).toContain('Team roster');
    expect(headerCells(element).every((cell) => cell.getAttribute('scope') === 'col')).toBe(true);
    expect(region(element).getAttribute('role')).toBe('region');
    expect(region(element).getAttribute('tabindex')).toBe('0');
    expect(region(element).getAttribute('aria-label')).toBe('Team roster');
    expect(cellTexts(element)[0]).toEqual(['Ada Lovelace', 'Analyst', '32']);
  });

  test('falls back to label for the table and region names when no caption is set', async () => {
    const element = await configuredTable();
    expect(tableEl(element).querySelector('caption')).toBeNull();
    expect(tableEl(element).getAttribute('aria-label')).toBe('People');
    expect(region(element).getAttribute('aria-label')).toBe('People');
  });

  test('sorts client-side through asc, desc, and none and updates aria-sort', async () => {
    const element = await configuredTable();
    const details: DsDataTableSortChangeDetail[] = [];
    element.addEventListener('ds-sort-change', (event) => {
      details.push((event as CustomEvent<DsDataTableSortChangeDetail>).detail);
    });

    const nameHeader = headerCells(element).find((cell) => cell.textContent?.includes('Name'));
    const button = nameHeader?.querySelector('button');
    if (!(button instanceof HTMLButtonElement) || !nameHeader) {
      throw new Error('sortable name header missing');
    }

    expect(nameHeader.getAttribute('aria-sort')).toBe('none');
    button.click();
    await element.updateComplete;
    expect(element.sorting).toEqual([{ id: 'name', desc: false }]);
    expect(nameHeader.getAttribute('aria-sort')).toBe('ascending');
    expect(cellTexts(element).map((row) => row[0])).toEqual([
      'Ada Lovelace',
      'Alan Turing',
      'Grace Hopper',
    ]);

    button.click();
    await element.updateComplete;
    expect(nameHeader.getAttribute('aria-sort')).toBe('descending');
    expect(cellTexts(element).map((row) => row[0])).toEqual([
      'Grace Hopper',
      'Alan Turing',
      'Ada Lovelace',
    ]);

    button.click();
    await element.updateComplete;
    expect(element.sorting).toEqual([]);
    expect(nameHeader.getAttribute('aria-sort')).toBe('none');
    expect(details.map((detail) => detail.direction)).toEqual(['asc', 'desc', null]);
    expect(details[0]?.columnId).toBe('name');
  });

  test('activates sorting from the keyboard with Enter and Space', async () => {
    const element = await configuredTable();
    const button = element.shadowRoot?.querySelector('.sort-button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('sort button missing');
    }
    button.focus();
    await userEvent.keyboard('{Enter}');
    await element.updateComplete;
    expect(element.sorting[0]?.desc).toBe(false);

    button.focus();
    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(element.sorting[0]?.desc).toBe(true);
  });

  test('manual sorting emits ds-sort-change without reordering rows', async () => {
    const element = await configuredTable({
      manualSorting: true,
      rows: [rows[2]!, rows[0]!, rows[1]!],
    });
    const details: DsDataTableSortChangeDetail[] = [];
    element.addEventListener('ds-sort-change', (event) => {
      details.push((event as CustomEvent<DsDataTableSortChangeDetail>).detail);
    });
    const button = element.shadowRoot?.querySelector('.sort-button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('sort button missing');
    }
    button.click();
    await element.updateComplete;
    expect(details).toHaveLength(1);
    expect(details[0]?.sorting).toEqual([{ id: 'name', desc: false }]);
    expect(cellTexts(element).map((row) => row[0])).toEqual([
      'Grace Hopper',
      'Ada Lovelace',
      'Alan Turing',
    ]);
  });

  test('supports multi-select, select-all, and indeterminate sync', async () => {
    const element = await configuredTable({ selectable: 'multi' });
    const details: DsDataTableSelectionChangeDetail<Person>[] = [];
    element.addEventListener('ds-selection-change', (event) => {
      details.push((event as CustomEvent<DsDataTableSelectionChangeDetail<Person>>).detail);
    });

    const selectAll = element.shadowRoot?.querySelector<HTMLInputElement>('[data-select-all]');
    const rowBoxes = Array.from(
      element.shadowRoot?.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]') ?? [],
    );
    if (!selectAll || rowBoxes.length !== 3) {
      throw new Error('selection checkboxes missing');
    }

    rowBoxes[0]!.click();
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['ada']);
    expect(selectAll.indeterminate).toBe(true);
    expect(details.at(-1)?.source).toBe('row');
    expect(details.at(-1)?.selectedRows[0]?.name).toBe('Ada Lovelace');

    selectAll.click();
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['ada', 'alan', 'grace']);
    expect(selectAll.checked).toBe(true);
    expect(selectAll.indeterminate).toBe(false);
    expect(details.at(-1)?.source).toBe('select-all');

    selectAll.click();
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual([]);
    expect(selectAll.checked).toBe(false);
  });

  test('supports single-row radio selection', async () => {
    const element = await configuredTable({ selectable: 'single' });
    const radios = Array.from(
      element.shadowRoot?.querySelectorAll<HTMLInputElement>('tbody input[type="radio"]') ?? [],
    );
    expect(radios).toHaveLength(3);
    expect(new Set(radios.map((radio) => radio.name)).size).toBe(1);
    radios[1]!.click();
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['alan']);
    radios[2]!.click();
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['grace']);
  });

  test('does not change selection while loading or when rows are empty', async () => {
    const loading = await configuredTable({ selectable: 'multi', loading: true });
    const loadingBox = loading.shadowRoot?.querySelector<HTMLInputElement>('input');
    expect(loadingBox?.disabled).toBe(true);

    const empty = await mount(html`<ds-data-table selectable="multi" label="Empty"></ds-data-table>`);
    empty.columns = columns;
    empty.rows = [];
    await empty.updateComplete;
    const selectAll = empty.shadowRoot?.querySelector<HTMLInputElement>('[data-select-all]');
    expect(selectAll?.disabled).toBe(true);
    expect(empty.shadowRoot?.querySelector('[part="empty"]')?.textContent).toContain(
      'No rows to display.',
    );
  });

  test('preserves selection when rows update and honors rowIdKey and getRowId', async () => {
    const element = await configuredTable({
      selectable: 'multi',
      selectedRowIds: ['ada'],
    });
    element.rows = [
      { id: 'ada', name: 'Ada Lovelace', role: 'Lead', hours: 30 },
      { id: 'alan', name: 'Alan Turing', role: 'Scientist', hours: 28 },
    ];
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['ada']);
    expect(cellTexts(element)[0]?.[2]).toBe('Lead');

    element.rowIdKey = 'name';
    element.selectedRowIds = ['Alan Turing'];
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['Alan Turing']);

    element.getRowId = (row) => `person-${row.id}`;
    element.selectedRowIds = ['person-ada'];
    await element.updateComplete;
    const checked = element.shadowRoot?.querySelector<HTMLInputElement>(
      'tbody input[type="checkbox"]',
    );
    expect(element.selectedRowIds).toEqual(['person-ada']);
    expect(checked?.checked).toBe(true);
  });

  test('emits ds-selection-change with source api when prune removes selected ids', async () => {
    const element = await configuredTable({
      selectable: 'multi',
      selectedRowIds: ['ada', 'alan'],
    });
    const details: DsDataTableSelectionChangeDetail<Person>[] = [];
    element.addEventListener('ds-selection-change', (event) => {
      details.push((event as CustomEvent<DsDataTableSelectionChangeDetail<Person>>).detail);
    });

    const nextRows = [
      { id: 'ada', name: 'Ada Lovelace', role: 'Lead', hours: 30 },
      { id: 'grace', name: 'Grace Hopper', role: 'Officer', hours: 36 },
    ];
    element.rows = nextRows;
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['ada']);
    expect(details).toHaveLength(1);
    expect(details[0]?.source).toBe('api');
    expect(details[0]?.selectedRowIds).toEqual(['ada']);
    expect(details[0]?.selectedRows).toEqual([nextRows[0]]);
    expect(details[0]?.lastToggledId).toBeUndefined();

    details.length = 0;
    element.selectedRowIds = ['ada', 'grace'];
    await element.updateComplete;
    expect(details).toHaveLength(0);
    element.selectable = 'single';
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['ada']);
    expect(details).toHaveLength(1);
    expect(details[0]?.source).toBe('api');
    expect(details[0]?.selectedRowIds).toEqual(['ada']);
    expect(details[0]?.selectedRows.map((row) => row.id)).toEqual(['ada']);
    expect(details[0]?.lastToggledId).toBeUndefined();

    details.length = 0;
    element.selectable = 'none';
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual([]);
    expect(details).toHaveLength(1);
    expect(details[0]?.source).toBe('api');
    expect(details[0]?.selectedRowIds).toEqual([]);
    expect(details[0]?.selectedRows).toEqual([]);
    expect(details[0]?.lastToggledId).toBeUndefined();
  });

  test('emits ds-selection-change when rowIdKey or getRowId invalidates selected ids', async () => {
    const element = await configuredTable({
      selectable: 'multi',
      selectedRowIds: ['ada'],
    });
    const details: DsDataTableSelectionChangeDetail<Person>[] = [];
    element.addEventListener('ds-selection-change', (event) => {
      details.push((event as CustomEvent<DsDataTableSelectionChangeDetail<Person>>).detail);
    });

    element.rowIdKey = 'name';
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual([]);
    expect(details).toHaveLength(1);
    expect(details[0]?.source).toBe('api');
    expect(details[0]?.selectedRowIds).toEqual([]);
    expect(details[0]?.selectedRows).toEqual([]);

    details.length = 0;
    element.selectedRowIds = ['Ada Lovelace'];
    await element.updateComplete;
    expect(details).toHaveLength(0);

    element.getRowId = (row) => `person-${row.id}`;
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual([]);
    expect(details).toHaveLength(1);
    expect(details[0]?.source).toBe('api');
    expect(details[0]?.selectedRowIds).toEqual([]);
  });

  test('does not emit ds-selection-change when prune leaves selection unchanged or empty', async () => {
    const unchanged = await configuredTable({
      selectable: 'multi',
      selectedRowIds: ['ada'],
    });
    const unchangedDetails: DsDataTableSelectionChangeDetail<Person>[] = [];
    unchanged.addEventListener('ds-selection-change', (event) => {
      unchangedDetails.push(
        (event as CustomEvent<DsDataTableSelectionChangeDetail<Person>>).detail,
      );
    });
    unchanged.rows = [
      { id: 'ada', name: 'Ada Lovelace', role: 'Lead', hours: 30 },
      { id: 'alan', name: 'Alan Turing', role: 'Scientist', hours: 28 },
    ];
    await unchanged.updateComplete;
    expect(unchanged.selectedRowIds).toEqual(['ada']);
    expect(unchangedDetails).toHaveLength(0);

    const empty = await configuredTable({ selectable: 'multi' });
    const emptyDetails: DsDataTableSelectionChangeDetail<Person>[] = [];
    empty.addEventListener('ds-selection-change', (event) => {
      emptyDetails.push((event as CustomEvent<DsDataTableSelectionChangeDetail<Person>>).detail);
    });
    empty.rows = [{ id: 'ada', name: 'Ada Lovelace', role: 'Analyst', hours: 32 }];
    await empty.updateComplete;
    expect(empty.selectedRowIds).toEqual([]);
    expect(emptyDetails).toHaveLength(0);

    empty.selectable = 'none';
    await empty.updateComplete;
    expect(empty.selectedRowIds).toEqual([]);
    expect(emptyDetails).toHaveLength(0);
  });

  test('keeps selected backgrounds on striped odd and even rows', async () => {
    const element = await configuredTable({
      selectable: 'multi',
      striped: true,
      selectedRowIds: ['ada', 'alan'],
    });
    const selectedRows = Array.from(
      element.shadowRoot?.querySelectorAll('tbody tr[aria-selected="true"]') ?? [],
    );
    expect(selectedRows).toHaveLength(2);

    const probe = document.createElement('div');
    probe.style.background = 'var(--ds-color-accent-subtle)';
    document.body.append(probe);
    const selectedColor = getComputedStyle(probe).backgroundColor;
    probe.style.background = 'var(--ds-color-bg-subtle)';
    const stripeColor = getComputedStyle(probe).backgroundColor;
    probe.remove();

    expect(selectedColor).not.toBe(stripeColor);
    for (const row of selectedRows) {
      const cell = row.querySelector('td');
      expect(cell).toBeTruthy();
      expect(getComputedStyle(cell!).backgroundColor).toBe(selectedColor);
    }
  });

  test('passes TanStack row.index into accessorFn for selection labels and keeps row.id aligned with getRowId', async () => {
    const indexedColumns: Array<DsDataTableColumn<Person>> = [
      {
        id: 'name',
        header: 'Name',
        accessorFn: (row, index) => `${row.name}#${index}`,
      },
      { id: 'role', header: 'Role', accessorKey: 'role' },
    ];
    const element = await configuredTable({
      columns: indexedColumns,
      selectable: 'multi',
      getRowId: (row) => `person-${row.id}`,
    });

    const labels = Array.from(
      element.shadowRoot?.querySelectorAll('tbody input[type="checkbox"]') ?? [],
    ).map((input) => input.getAttribute('aria-label'));
    expect(labels).toEqual([
      'Select row Ada Lovelace#0',
      'Select row Alan Turing#1',
      'Select row Grace Hopper#2',
    ]);

    const first = element.shadowRoot?.querySelector<HTMLInputElement>(
      'tbody input[type="checkbox"]',
    );
    first?.click();
    await element.updateComplete;
    expect(element.selectedRowIds).toEqual(['person-ada']);
  });

  test('applies sticky header, compact density, striped rows, empty, and loading states', async () => {
    const element = await configuredTable({
      stickyHeader: true,
      striped: true,
      density: 'compact',
    });
    expect(element.hasAttribute('sticky-header')).toBe(true);
    expect(element.getAttribute('density')).toBe('compact');
    const header = headerCells(element)[0];
    expect(getComputedStyle(header!).position).toBe('sticky');

    element.loading = true;
    await element.updateComplete;
    expect(tableEl(element).getAttribute('aria-busy')).toBe('true');
    expect(region(element).getAttribute('aria-busy')).toBe('true');
    expect(element.shadowRoot?.querySelector('[part="loading"]')?.textContent).toContain(
      'Loading table data',
    );
    expect(headerCells(element).length).toBeGreaterThan(0);

    element.loading = false;
    element.rows = [];
    element.emptyText = 'Nothing here';
    await element.updateComplete;
    expect(element.shadowRoot?.querySelector('[part="empty"]')?.textContent).toContain(
      'Nothing here',
    );
  });

  test('keeps a keyboard-scrollable overflow region on a narrow viewport', async () => {
    const wideColumns: Array<DsDataTableColumn<Person>> = [
      ...columns,
      { id: 'notes', header: 'Notes', accessorFn: (row) => `${row.name} works as ${row.role}` },
      { id: 'team', header: 'Team', accessorFn: () => 'Platform' },
      { id: 'location', header: 'Location', accessorFn: () => 'Remote' },
    ];
    const element = await configuredTable({ columns: wideColumns, stickyHeader: true });
    element.style.width = '375px';
    await element.updateComplete;
    const overflow = region(element);
    expect(overflow.getAttribute('role')).toBe('region');
    expect(overflow.tabIndex).toBe(0);
    expect(overflow.scrollWidth).toBeGreaterThan(overflow.clientWidth);
    overflow.focus();
    expect(element.shadowRoot?.activeElement).toBe(overflow);
  });

  test('includes focus-visible and forced-colors styling without console errors', async () => {
    const errors: string[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    };
    try {
      const element = await configuredTable({ selectable: 'multi', striped: true });
      const cssText = Array.from(element.shadowRoot?.adoptedStyleSheets ?? [])
        .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
        .join('\n');
      const styles =
        cssText ||
        Array.from(element.shadowRoot?.querySelectorAll('style') ?? [])
          .map((style) => style.textContent ?? '')
          .join('\n');
      expect(styles).toMatch(/:focus-visible/);
      expect(styles).toMatch(/--ds-color-focus/);
      expect(styles).toMatch(/forced-colors:\s*active/);
      expect(errors).toEqual([]);
    } finally {
      console.error = original;
    }
  });

  test('renders empty and loading slots and toolbar content', async () => {
    const element = await mount(html`
      <ds-data-table label="Slotted">
        <span slot="toolbar">Filters</span>
        <span slot="empty">No people yet</span>
        <span slot="loading">Fetching people</span>
      </ds-data-table>
    `);
    element.columns = columns;
    element.rows = [];
    await element.updateComplete;
    expect(element.shadowRoot?.querySelector('[part="toolbar"]')?.hasAttribute('hidden')).toBe(
      false,
    );

    element.loading = true;
    await element.updateComplete;
    const loadingSlot = element.shadowRoot?.querySelector('slot[name="loading"]');
    expect(loadingSlot).toBeTruthy();
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await configuredTable({
      caption: 'Team roster',
      selectable: 'multi',
      selectedRowIds: ['ada'],
    });

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });

  test('filters rows globally with case-insensitive matching and a distinct empty state', async () => {
    const element = await configuredTable({ selectable: 'multi' });
    const details: DsDataTableFilterChangeDetail[] = [];
    element.addEventListener('ds-filter-change', (event) => {
      details.push((event as CustomEvent<DsDataTableFilterChangeDetail>).detail);
    });

    element.setGlobalFilter('ADA');
    await element.updateComplete;
    expect(element.globalFilter).toBe('ADA');
    expect(cellTexts(element).map((row) => row[1])).toEqual(['Ada Lovelace']);
    expect(details).toHaveLength(1);
    expect(details[0]?.source).toBe('global');
    expect(details[0]?.globalFilter).toBe('ADA');
    expect(tableEl(element).getAttribute('aria-rowcount')).toBe('2');
    expect(tableEl(element).getAttribute('aria-colcount')).toBe('4');

    element.setGlobalFilter('nobody');
    await element.updateComplete;
    expect(element.shadowRoot?.querySelector('[part="empty"]')?.textContent).toContain(
      'No rows match the current filters.',
    );
    expect(tableEl(element).getAttribute('aria-rowcount')).toBe('2');

    element.setGlobalFilter('');
    await element.updateComplete;
    expect(cellTexts(element)).toHaveLength(3);
  });

  test('filters a single column and keeps sorting and selection working', async () => {
    const element = await configuredTable({
      selectable: 'multi',
      selectedRowIds: ['alan'],
    });
    element.setColumnFilter('role', 'sci');
    await element.updateComplete;
    expect(element.columnFilters).toEqual([{ id: 'role', value: 'sci' }]);
    expect(cellTexts(element).map((row) => row[1])).toEqual(['Alan Turing']);
    expect(element.selectedRowIds).toEqual(['alan']);

    const nameHeader = headerCells(element).find((cell) => cell.textContent?.includes('Name'));
    nameHeader?.querySelector('button')?.click();
    await element.updateComplete;
    expect(element.sorting).toEqual([{ id: 'name', desc: false }]);
    expect(cellTexts(element).map((row) => row[1])).toEqual(['Alan Turing']);

    element.setColumnFilter('role', '');
    await element.updateComplete;
    expect(element.columnFilters).toEqual([]);
    expect(cellTexts(element)).toHaveLength(3);
  });

  test('hides and shows columns while keeping headers, cells, and aria counts aligned', async () => {
    const element = await configuredTable({ selectable: 'multi' });
    const details: DsDataTableColumnVisibilityChangeDetail[] = [];
    element.addEventListener('ds-column-visibility-change', (event) => {
      details.push((event as CustomEvent<DsDataTableColumnVisibilityChangeDetail>).detail);
    });

    element.toggleColumnVisibility('role');
    await element.updateComplete;
    expect(headerCells(element).map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '',
      'Name ↕',
      'Hours ↕',
    ]);
    expect(cellTexts(element)[0]).toEqual(['', 'Ada Lovelace', '32']);
    expect(tableEl(element).getAttribute('aria-colcount')).toBe('3');
    expect(details[0]?.columnId).toBe('role');
    expect(details[0]?.visible).toBe(false);
    expect(details[0]?.columnVisibility.role).toBe(false);

    const firstCheckbox = element.shadowRoot?.querySelector<HTMLInputElement>(
      'tbody input[type="checkbox"]',
    );
    expect(firstCheckbox?.getAttribute('aria-label')).toBe('Select row Ada Lovelace');

    element.setColumnVisibility('role', true);
    await element.updateComplete;
    expect(headerCells(element)).toHaveLength(4);
    expect(cellTexts(element)[0]).toEqual(['', 'Ada Lovelace', 'Analyst', '32']);
    expect(tableEl(element).getAttribute('aria-colcount')).toBe('4');
  });

  test('honors column.hidden until columnVisibility overrides it', async () => {
    const hiddenColumns: Array<DsDataTableColumn<Person>> = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      { id: 'role', header: 'Role', accessorKey: 'role', hidden: true },
      { id: 'hours', header: 'Hours', accessorKey: 'hours' },
    ];
    const element = await configuredTable({ columns: hiddenColumns });
    expect(headerCells(element).map((cell) => cell.textContent?.trim())).toEqual([
      'Name',
      'Hours',
    ]);
    element.columnVisibility = { role: true };
    await element.updateComplete;
    expect(headerCells(element).map((cell) => cell.textContent?.trim())).toEqual([
      'Name',
      'Role',
      'Hours',
    ]);
  });

  test('renders TemplateResult and Node cells safely and escapes HTML-like strings', async () => {
    const unsafe = '<img src=x onerror=alert(1)>';
    const customColumns: Array<DsDataTableColumn<Person>> = [
      {
        id: 'name',
        header: 'Name',
        accessorKey: 'name',
        format: () => unsafe,
      },
      {
        id: 'role',
        header: 'Role',
        accessorKey: 'role',
        renderCell: ({ value }) => html`<ds-badge>${String(value)}</ds-badge>`,
      },
      {
        id: 'hours',
        header: 'Hours',
        accessorKey: 'hours',
        renderCell: ({ value }) => {
          const badge = document.createElement('ds-badge');
          badge.textContent = `${value}h`;
          return badge;
        },
      },
      {
        id: 'note',
        header: 'Note',
        accessorFn: () => unsafe,
        renderCell: () => unsafe,
      },
    ];
    const element = await configuredTable({ columns: customColumns });
    const firstRow = bodyRows(element)[0];
    const cells = Array.from(firstRow?.querySelectorAll('td') ?? []);
    expect(cells[0]?.textContent?.trim()).toBe(unsafe);
    expect(cells[0]?.querySelector('img')).toBeNull();
    expect(cells[1]?.querySelector('ds-badge')?.textContent).toContain('Analyst');
    expect(cells[2]?.querySelector('ds-badge')?.textContent).toContain('32h');
    expect(cells[3]?.textContent?.trim()).toBe(unsafe);
    expect(cells[3]?.querySelector('img')).toBeNull();
    expect(element.shadowRoot?.innerHTML ?? '').not.toContain('<img src=x');
  });

  test('rejects unsafe minWidth CSS declarations and prototype property reads', async () => {
    const columns: Array<DsDataTableColumn<Person>> = [
      {
        id: 'name',
        header: 'Name',
        accessorKey: 'name',
        minWidth: '10rem; background-image: url(https://example.com/leak)',
      },
      {
        id: 'proto',
        header: 'Proto',
        accessorKey: 'constructor',
        minWidth: '8rem',
      },
    ];
    const element = await configuredTable({
      columns,
      selectable: 'multi',
      rows: [{ id: '__proto__', name: 'Ada Lovelace', role: 'Analyst', hours: 32 }],
      selectedRowIds: ['__proto__'],
    });
    const headers = Array.from(element.shadowRoot?.querySelectorAll('thead th') ?? []);
    expect(headers[1]?.getAttribute('style')).toBeNull();
    expect(headers[2]?.getAttribute('style')).toBe('min-width: 8rem');

    const firstRowCells = Array.from(bodyRows(element)[0]?.querySelectorAll('td') ?? []);
    expect(firstRowCells[1]?.getAttribute('style')).toBeNull();
    expect(firstRowCells[2]?.textContent?.trim()).toBe('');
    expect(element.selectedRowIds).toEqual(['__proto__']);
  });

  test('skips non-filterable columns during global filtering', async () => {
    const mixed: Array<DsDataTableColumn<Person>> = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      { id: 'role', header: 'Role', accessorKey: 'role', filterable: false },
    ];
    const element = await configuredTable({ columns: mixed, globalFilter: 'Analyst' });
    expect(cellTexts(element)).toHaveLength(0);
    expect(element.shadowRoot?.querySelector('[part="empty"]')?.textContent).toContain(
      'No rows match the current filters.',
    );
    element.globalFilter = 'Ada';
    await element.updateComplete;
    expect(cellTexts(element).map((row) => row[0])).toEqual(['Ada Lovelace']);
  });

  test('reuses keyed row DOM nodes when sorting changes row order', async () => {
    const element = await configuredTable({ selectable: 'multi' });
    const before = new Map<string, HTMLTableRowElement>();
    for (const row of bodyRows(element)) {
      const name = row.querySelectorAll('td')[1]?.textContent?.trim();
      if (name) {
        before.set(name, row);
      }
    }

    const nameSortButton = element.shadowRoot?.querySelector('thead th:nth-child(2) button');
    if (!(nameSortButton instanceof HTMLButtonElement)) {
      throw new Error('name sort button missing');
    }
    nameSortButton.click();
    await element.updateComplete;
    nameSortButton.click();
    await element.updateComplete;

    const afterRows = bodyRows(element);
    expect(afterRows.map((row) => row.querySelectorAll('td')[1]?.textContent?.trim())).toEqual([
      'Grace Hopper',
      'Alan Turing',
      'Ada Lovelace',
    ]);
    for (const row of afterRows) {
      const name = row.querySelectorAll('td')[1]?.textContent?.trim();
      expect(row).toBe(before.get(name ?? ''));
    }
  });

  test('has no axe-core violations when filtered or custom-rendered', async () => {
    const customColumns: Array<DsDataTableColumn<Person>> = [
      { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
      {
        id: 'role',
        header: 'Role',
        accessorKey: 'role',
        renderCell: ({ value }) => html`<ds-badge>${String(value)}</ds-badge>`,
      },
    ];
    const element = await configuredTable({
      caption: 'Filtered roster',
      columns: customColumns,
      selectable: 'multi',
      globalFilter: 'a',
    });
    expect((await axe.run(element)).violations).toEqual([]);
  });
});
