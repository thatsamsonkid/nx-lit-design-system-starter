import { html } from 'lit';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type {
  DsDataTable,
  DsDataTableColumn,
} from '@acme-ds/ui/data-table';

interface Person {
  id: string;
  name: string;
  role: string;
  hours: number;
}

interface DataTableArgs {
  caption: string;
  label: string;
  selectable: 'none' | 'single' | 'multi';
  stickyHeader: boolean;
  striped: boolean;
  density: 'comfortable' | 'compact';
  loading: boolean;
  empty: boolean;
}

const columns: Array<DsDataTableColumn<Person>> = [
  { id: 'name', header: 'Name', accessorKey: 'name', sortable: true, minWidth: '10rem' },
  { id: 'role', header: 'Role', accessorKey: 'role', sortable: true, minWidth: '9rem' },
  { id: 'hours', header: 'Hours', accessorKey: 'hours', sortable: true, align: 'end', minWidth: '6rem' },
  {
    id: 'notes',
    header: 'Notes',
    minWidth: '16rem',
    accessorFn: (row) => `${row.name} · ${row.role}`,
  },
];

const rows: Person[] = [
  { id: 'ada', name: 'Ada Lovelace', role: 'Analyst', hours: 32 },
  { id: 'alan', name: 'Alan Turing', role: 'Scientist', hours: 28 },
  { id: 'grace', name: 'Grace Hopper', role: 'Officer', hours: 36 },
  { id: 'katherine', name: 'Katherine Johnson', role: 'Mathematician', hours: 30 },
];

function bindTable(host: DsDataTable<Person> | null, args: DataTableArgs): DsDataTable<Person> {
  if (!host) {
    throw new Error('ds-data-table did not render');
  }
  host.columns = columns;
  host.rows = args.empty ? [] : rows;
  return host;
}

const meta = {
  title: 'Components/Data Table',
  component: 'ds-data-table',
  render: (args) => html`
    <ds-data-table
      style="width: min(48rem, 100%);"
      caption=${args.caption ?? 'Team roster'}
      label=${args.label ?? 'Team roster'}
      selectable=${args.selectable ?? 'none'}
      density=${args.density ?? 'comfortable'}
      ?sticky-header=${Boolean(args.stickyHeader)}
      ?striped=${Boolean(args.striped)}
      ?loading=${Boolean(args.loading)}
    ></ds-data-table>
  `,
  args: {
    caption: 'Team roster',
    label: 'Team roster',
    selectable: 'none',
    stickyHeader: false,
    striped: false,
    density: 'comfortable',
    loading: false,
    empty: false,
  },
  parameters: {
    a11y: {
      test: 'error',
    },
    docs: {
      description: {
        component:
          'Semantic data table with TanStack sorting, filtering, column visibility, and row selection. `columns` and `rows` are JavaScript properties. Use `renderCell` for safe custom cells. Compose pagination with `<ds-pagination>`.',
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null;
    bindTable(host, args as DataTableArgs);
    await host?.updateComplete;
  },
} satisfies Meta<DataTableArgs>;

export default meta;
type Story = StoryObj<DataTableArgs>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      args as DataTableArgs,
    );
    await host.updateComplete;
    await expect(host.shadowRoot?.querySelector('table')).toBeTruthy();
    await expect(host.shadowRoot?.querySelector('caption')?.textContent).toContain('Team roster');
  },
};

export const Sortable: Story = {
  play: async ({ canvasElement, userEvent, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      args as DataTableArgs,
    );
    await host.updateComplete;
    const button = host.shadowRoot?.querySelector('.sort-button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('sort button missing');
    }
    await userEvent.click(button);
    await expect(host.sorting).toEqual([{ id: 'name', desc: false }]);
    await userEvent.click(button);
    await expect(host.sorting).toEqual([{ id: 'name', desc: true }]);
  },
};

export const MultiSelect: Story = {
  args: { selectable: 'multi' },
  play: async ({ canvasElement, userEvent, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      { ...(args as DataTableArgs), selectable: 'multi' },
    );
    host.selectable = 'multi';
    await host.updateComplete;
    const first = host.shadowRoot?.querySelector('tbody input[type="checkbox"]');
    if (!(first instanceof HTMLInputElement)) {
      throw new Error('row checkbox missing');
    }
    await userEvent.click(first);
    await expect(host.selectedRowIds).toEqual(['ada']);
    const selectAll = host.shadowRoot?.querySelector('[data-select-all]');
    if (!(selectAll instanceof HTMLInputElement)) {
      throw new Error('select-all missing');
    }
    await expect(selectAll.indeterminate).toBe(true);
    await userEvent.click(selectAll);
    await expect(host.selectedRowIds).toHaveLength(4);
  },
};

export const SingleSelect: Story = {
  args: { selectable: 'single' },
  play: async ({ canvasElement, userEvent, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      { ...(args as DataTableArgs), selectable: 'single' },
    );
    host.selectable = 'single';
    await host.updateComplete;
    const radios = host.shadowRoot?.querySelectorAll('tbody input[type="radio"]');
    const second = radios?.[1];
    if (!(second instanceof HTMLInputElement)) {
      throw new Error('row radio missing');
    }
    await userEvent.click(second);
    await expect(host.selectedRowIds).toEqual(['alan']);
  },
};

export const CompactStriped: Story = {
  args: { density: 'compact', striped: true },
};

export const StickyNarrow: Story = {
  args: { stickyHeader: true },
  render: (args) => html`
    <ds-data-table
      style="width: 375px;"
      caption=${args.caption ?? 'Team roster'}
      selectable=${args.selectable ?? 'none'}
      density=${args.density ?? 'comfortable'}
      sticky-header
      ?striped=${Boolean(args.striped)}
    ></ds-data-table>
  `,
  play: async ({ canvasElement, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      args as DataTableArgs,
    );
    host.stickyHeader = true;
    await host.updateComplete;
    const region = host.shadowRoot?.querySelector('[part="region"]');
    if (!(region instanceof HTMLElement)) {
      throw new Error('region missing');
    }
    await expect(region.getAttribute('role')).toBe('region');
    await expect(region.tabIndex).toBe(0);
  },
};

export const Empty: Story = {
  args: { empty: true },
  play: async ({ canvasElement, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      { ...(args as DataTableArgs), empty: true },
    );
    await host.updateComplete;
    await expect(host.shadowRoot?.querySelector('[part="empty"]')?.textContent).toContain(
      'No rows to display.',
    );
  },
};

export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvasElement, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      { ...(args as DataTableArgs), loading: true },
    );
    host.loading = true;
    await host.updateComplete;
    await expect(host.shadowRoot?.querySelector('table')?.getAttribute('aria-busy')).toBe('true');
  },
};

export const WithPagination: Story = {
  render: (args) => html`
    <div style="display: grid; gap: 1rem; width: min(48rem, 100%);">
      <ds-data-table
        caption=${args.caption ?? 'Team roster'}
        selectable="multi"
        striped
      ></ds-data-table>
      <ds-pagination page="1" total-pages="3" label="Roster pages">
        <span slot="summary">Showing 1–4 of 12</span>
      </ds-pagination>
    </div>
  `,
  play: async ({ canvasElement, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      { ...(args as DataTableArgs), selectable: 'multi' },
    );
    host.selectable = 'multi';
    await host.updateComplete;
    await expect(canvasElement.querySelector('ds-pagination')).toBeTruthy();
  },
};

export const DarkTheme: Story = {
  globals: { theme: 'dark' },
};

export const Filtered: Story = {
  render: (args) => html`
    <ds-data-table
      style="width: min(48rem, 100%);"
      caption=${args.caption ?? 'Team roster'}
      selectable="multi"
      global-filter="analyst"
    >
      <label slot="toolbar">
        Filter
        <input data-filter type="search" value="analyst" />
      </label>
    </ds-data-table>
  `,
  play: async ({ canvasElement, userEvent, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      { ...(args as DataTableArgs), selectable: 'multi' },
    );
    host.selectable = 'multi';
    host.setGlobalFilter('analyst');
    await host.updateComplete;
    const rows = host.shadowRoot?.querySelectorAll('tbody tr') ?? [];
    await expect(rows).toHaveLength(1);
    const input = canvasElement.querySelector('[data-filter]');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('filter input missing');
    }
    await userEvent.clear(input);
    await userEvent.type(input, 'turing');
    host.setGlobalFilter(input.value);
    await host.updateComplete;
    await expect(host.shadowRoot?.querySelector('tbody')?.textContent).toContain('Alan Turing');
  },
};

export const ColumnVisibility: Story = {
  play: async ({ canvasElement, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      args as DataTableArgs,
    );
    host.toggleColumnVisibility('notes');
    await host.updateComplete;
    const headers = Array.from(host.shadowRoot?.querySelectorAll('thead th') ?? []).map(
      (cell) => cell.textContent?.trim() ?? '',
    );
    await expect(headers.some((header) => header.includes('Notes'))).toBe(false);
    host.setColumnVisibility('notes', true);
    await host.updateComplete;
    const restored = Array.from(host.shadowRoot?.querySelectorAll('thead th') ?? []).map(
      (cell) => cell.textContent?.trim() ?? '',
    );
    await expect(restored.some((header) => header.includes('Notes'))).toBe(true);
  },
};

export const CustomCells: Story = {
  play: async ({ canvasElement, args }) => {
    const host = bindTable(
      canvasElement.querySelector('ds-data-table') as DsDataTable<Person> | null,
      args as DataTableArgs,
    );
    host.columns = [
      { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
      {
        id: 'role',
        header: 'Role',
        accessorKey: 'role',
        renderCell: ({ value }) => html`<ds-badge>${String(value)}</ds-badge>`,
      },
      { id: 'hours', header: 'Hours', accessorKey: 'hours', align: 'end' },
    ];
    await host.updateComplete;
    await expect(host.shadowRoot?.querySelector('ds-badge')?.textContent).toContain('Analyst');
  },
};
