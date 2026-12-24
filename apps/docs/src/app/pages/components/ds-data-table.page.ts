import { CUSTOM_ELEMENTS_SCHEMA, Component, afterNextRender, viewChild, type ElementRef } from '@angular/core';
import type {
  DsDataTable,
  DsDataTableColumn,
  DsDataTableSelectionChangeDetail,
  DsDataTableSortChangeDetail,
} from '@acme-ds/ui/data-table';

import { ComponentDocLayout } from '../../component-doc-layout';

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
  { id: 'katherine', name: 'Katherine Johnson', role: 'Mathematician', hours: 30 },
];

@Component({
  selector: 'docs-ds-data-table',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-data-table">
      <div class="demo stack">
        <ds-data-table
          #demo
          id="docs-demo-table"
          caption="Team roster"
          selectable="multi"
          sticky-header
          striped
          (ds-sort-change)="onSort($event)"
          (ds-selection-change)="onSelect($event)"
        >
          <span slot="toolbar">Sort a column or select rows. Pagination stays in <code>ds-pagination</code>.</span>
        </ds-data-table>
        <ds-pagination page="1" total-pages="3" label="Roster pages">
          <span slot="summary">Showing 1–4 of 12</span>
        </ds-pagination>
        <ds-data-table #empty caption="Empty roster" empty-text="No people on this roster."></ds-data-table>
        <ds-data-table #loading caption="Loading roster" loading></ds-data-table>
      </div>
      <pre id="docs-data-table-log" aria-live="polite">{{ changeLog }}</pre>
      <section class="notes">
        <h2>Framework adapters</h2>
        <p>
          <code>&lt;ds-data-table&gt;</code> covers the common Lit case: JS
          <code>columns</code> and <code>rows</code>, sorting, and row selection.
          Angular apps that need custom native cell templates, virtualization, or
          advanced filtering can keep the same <code>--ds-*</code> table tokens
          and compose a native <code>&lt;table&gt;</code> with
          <code>@tanstack/angular-table</code>. React apps can do the same with
          <code>@tanstack/react-table</code>. Pagination stays a separate
          <code>&lt;ds-pagination&gt;</code> control in every stack.
        </p>
      </section>
    </docs-component-doc-layout>
  `,
  styles: `
    .notes {
      display: grid;
      gap: var(--ds-space-2);
    }

    .notes h2,
    .notes p {
      margin: 0;
    }
  `,
})
export default class DsDataTablePage {
  protected changeLog = 'No events yet.';
  private readonly demo = viewChild<ElementRef<DsDataTable<Person>>>('demo');
  private readonly empty = viewChild<ElementRef<DsDataTable<Person>>>('empty');
  private readonly loading = viewChild<ElementRef<DsDataTable<Person>>>('loading');

  constructor() {
    afterNextRender(() => {
      this.bindTable(this.demo()?.nativeElement, rows);
      this.bindTable(this.empty()?.nativeElement, []);
      this.bindTable(this.loading()?.nativeElement, rows);
    });
  }

  protected onSort(event: Event): void {
    const detail = (event as CustomEvent<DsDataTableSortChangeDetail>).detail;
    this.changeLog = `ds-sort-change column=${detail.columnId ?? 'none'} direction=${detail.direction ?? 'none'}`;
  }

  protected onSelect(event: Event): void {
    const detail = (event as CustomEvent<DsDataTableSelectionChangeDetail<Person>>).detail;
    this.changeLog = `ds-selection-change ids=${detail.selectedRowIds.join(', ') || 'none'} source=${detail.source}`;
  }

  private bindTable(table: DsDataTable<Person> | undefined, data: Person[]): void {
    if (!table) {
      return;
    }
    table.columns = columns;
    table.rows = data;
  }
}
