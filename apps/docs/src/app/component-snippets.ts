export interface ComponentSnippets {
  vanilla: string;
  angular: string;
  angularNote: string;
}

const WRAPPED_NOTE =
  'This control has a standalone Signal Forms directive from `@acme-ds/ui-angular`. Bind it with `[formField]`. Do not combine that directive with `ControlValueAccessor`.';

const UNWRAPPED_NOTE =
  'No Angular wrapper directive is required. Register the custom element in the browser with `importDefineWhenBrowser`, add `CUSTOM_ELEMENTS_SCHEMA`, and bind the native tag in the template.';

export const COMPONENT_SNIPPETS: Record<string, ComponentSnippets> = {
  'ds-accordion': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular` for `<ds-accordion-item>`. Bind `[(open)]` for two-way expanded state. `(dsToggle)` emits typed `DsAccordionToggleEventDetail`.',
    vanilla: `import '@acme-ds/ui/accordion/define';

<ds-accordion>
  <ds-accordion-item heading="Shipping" open>
    Ships in 2–3 business days.
  </ds-accordion-item>
  <ds-accordion-item heading="Returns">
    Returns accepted within 30 days.
  </ds-accordion-item>
</ds-accordion>
<ds-accordion hidden-until-found>
  <ds-accordion-item heading="Hidden until found">
    Search for “return window” to expand this section.
  </ds-accordion-item>
</ds-accordion>

<script type="module">
  document.querySelector('ds-accordion')?.addEventListener('ds-toggle', (event) => {
    console.log(event.detail.open);
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type { DsAccordionToggleEventDetail } from '@acme-ds/ui/accordion';
import {
  DsAccordionDirective,
  DsAccordionItemDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/accordion/define'));

@Component({
  selector: 'app-faq',
  imports: [DsAccordionDirective, DsAccordionItemDirective],
  template: \`
    <ds-accordion>
      <ds-accordion-item
        heading="Shipping"
        [(open)]="shippingOpen"
        (dsToggle)="onToggle($event)"
      >
        Ships in 2–3 business days.
      </ds-accordion-item>
      <ds-accordion-item heading="Returns" [open]="false">
        Returns accepted within 30 days.
      </ds-accordion-item>
    </ds-accordion>
    <ds-accordion hidden-until-found>
      <ds-accordion-item heading="Hidden until found" [open]="false">
        Search for “return window” to expand this section.
      </ds-accordion-item>
    </ds-accordion>
  \`,
})
export class FaqExample {
  readonly shippingOpen = signal(true);

  onToggle(detail: DsAccordionToggleEventDetail): void {
    console.log(detail.open);
  }
}`,
  },
  'ds-alert': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/alert/define';

<ds-alert variant="info">A new version is available.</ds-alert>
<ds-alert variant="danger" dismissible id="save-error">
  Payment could not be processed.
</ds-alert>

<script type="module">
  document.querySelector('#save-error')?.addEventListener('ds-dismiss', () => {
    console.log('dismissed');
  });
</script>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/alert/define'));

@Component({
  selector: 'app-save-status',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-alert variant="info">A new version is available.</ds-alert>
    <ds-alert variant="danger" dismissible (ds-dismiss)="onDismiss()">
      Payment could not be processed.
    </ds-alert>
  \`,
})
export class SaveStatusExample {
  onDismiss(): void {}
}`,
  },
  'ds-badge': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/badge/define';

<ds-badge>Neutral</ds-badge>
<ds-badge variant="success">Success</ds-badge>
<ds-badge variant="warning" pill>Pill warning</ds-badge>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/badge/define'));

@Component({
  selector: 'app-status-badges',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-badge>Neutral</ds-badge>
    <ds-badge variant="success">Success</ds-badge>
    <ds-badge variant="warning" pill>Pill warning</ds-badge>
  \`,
})
export class StatusBadgesExample {}`,
  },
  'ds-button': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/button/define';

<ds-button id="save">Press me</ds-button>
<ds-button variant="secondary">Secondary</ds-button>
<ds-button disabled>Disabled</ds-button>
<ds-button disabled focusable-when-disabled>Publish</ds-button>

<script type="module">
  document.querySelector('#save')?.addEventListener('ds-press', (event) => {
    console.log(event.detail.originalEvent.type);
  });
</script>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/button/define'));

@Component({
  selector: 'app-save-action',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-button (ds-press)="onPress($event)">Press me</ds-button>
    <ds-button variant="secondary">Secondary</ds-button>
    <ds-button disabled>Disabled</ds-button>
    <ds-button disabled focusable-when-disabled>Publish</ds-button>
  \`,
})
export class SaveActionExample {
  onPress(event: Event): void {
    const detail = (event as CustomEvent<{ originalEvent: Event }>).detail;
    console.log(detail.originalEvent.type);
  }
}`,
  },
  'ds-carousel': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[(activeIndex)]` for two-way slide state. `(dsSlideChange)` emits typed `DsCarouselSlideChangeEventDetail`.',
    vanilla: `import '@acme-ds/ui/carousel/define';

<ds-carousel id="featured" label="Featured" show-counter>
  <div>Slide 1</div>
  <div>Slide 2</div>
  <div>Slide 3</div>
</ds-carousel>

<script type="module">
  document.querySelector('#featured')?.addEventListener('ds-slide-change', (event) => {
    console.log(event.detail.index, event.detail.previousIndex, event.detail.source);
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type { DsCarouselSlideChangeEventDetail } from '@acme-ds/ui/carousel';
import {
  DsCarouselDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/carousel/define'));

@Component({
  selector: 'app-featured-carousel',
  imports: [DsCarouselDirective],
  template: \`
    <ds-carousel
      label="Featured"
      show-counter
      [(activeIndex)]="activeIndex"
      (dsSlideChange)="onSlideChange($event)"
    >
      <div>Slide 1</div>
      <div>Slide 2</div>
      <div>Slide 3</div>
    </ds-carousel>
  \`,
})
export class FeaturedCarouselExample {
  readonly activeIndex = signal(0);

  onSlideChange(detail: DsCarouselSlideChangeEventDetail): void {
    console.log(detail.index, detail.previousIndex, detail.source);
  }
}`,
  },
  'ds-card': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/card/define';
import '@acme-ds/ui/button/define';

<ds-card>
  <h2 slot="header">Outlined</h2>
  Default surface with a header and body.
</ds-card>
<ds-card variant="subtle" interactive>
  <h2 slot="header">Interactive</h2>
  Hover and focus-within styles with an inner action.
  <ds-button slot="footer">Continue</ds-button>
</ds-card>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/card/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/button/define'));

@Component({
  selector: 'app-profile-card',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-card>
      <h2 slot="header">Outlined</h2>
      Default surface with a header and body.
    </ds-card>
    <ds-card variant="subtle" interactive>
      <h2 slot="header">Interactive</h2>
      Hover and focus-within styles with an inner action.
      <ds-button slot="footer">Continue</ds-button>
    </ds-card>
  \`,
})
export class ProfileCardExample {}`,
  },
  'ds-checkbox': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/checkbox/define';

<ds-checkbox id="terms">Accept terms</ds-checkbox>
<ds-checkbox checked>Already checked</ds-checkbox>
<ds-checkbox disabled>Disabled</ds-checkbox>

<script type="module">
  document.querySelector('#terms')?.addEventListener('ds-change', (event) => {
    console.log(event.detail.checked);
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsCheckboxDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/checkbox/define'));

@Component({
  selector: 'app-terms-field',
  imports: [FormField, DsCheckboxDirective],
  template: \`
    <ds-checkbox [formField]="termsForm.accepted">Accept terms</ds-checkbox>
  \`,
})
export class TermsFieldExample {
  readonly model = signal({ accepted: false });
  readonly termsForm = form(this.model);
}`,
  },
  'ds-counter': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/counter/define';

<ds-counter name="qty" label="Quantity" value="2" min="0" max="9">
  <span slot="help">Choose a quantity from 0 to 9.</span>
</ds-counter>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsCounterDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/counter/define'));

@Component({
  selector: 'app-quantity-field',
  imports: [FormField, DsCounterDirective],
  template: \`
    <ds-counter label="Quantity" step="1" [formField]="quantityForm.quantity">
      <span slot="help">Choose a quantity from 0 to 9.</span>
    </ds-counter>
  \`,
})
export class QuantityFieldExample {
  readonly model = signal({ quantity: 0 as number | null });
  readonly quantityForm = form(this.model);
}`,
  },
  'ds-data-table': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[columns]`, `[rows]`, `[globalFilter]`, `[columnFilters]`, and `[columnVisibility]`. `[(sorting)]` and `[(selectedRowIds)]` stay two-way. `(dsSortChange)`, `(dsSelectionChange)`, `(dsFilterChange)`, and `(dsColumnVisibilityChange)` emit typed detail. Custom cells use `renderCell` and must return a string, DOM node, or Lit template — never HTML strings assigned through `innerHTML`.',
    vanilla: `import '@acme-ds/ui/data-table/define';
import '@acme-ds/ui/pagination/define';

<ds-data-table id="roster" caption="Team roster" selectable="multi" sticky-header striped></ds-data-table>
<ds-pagination page="1" total-pages="3"></ds-pagination>

<script type="module">
  const table = document.querySelector('#roster');
  table.columns = [
    { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
    {
      id: 'role',
      header: 'Role',
      accessorKey: 'role',
      sortable: true,
      renderCell: ({ value }) => {
        const badge = document.createElement('ds-badge');
        badge.textContent = String(value ?? '');
        return badge;
      },
    },
  ];
  table.rows = [
    { id: 'ada', name: 'Ada Lovelace', role: 'Analyst' },
    { id: 'alan', name: 'Alan Turing', role: 'Scientist' },
  ];
  table.setGlobalFilter('ada');
  table.addEventListener('ds-sort-change', (event) => {
    console.log(event.detail.sorting);
  });
  table.addEventListener('ds-selection-change', (event) => {
    console.log(event.detail.selectedRowIds, event.detail.selectedRows);
  });
  table.addEventListener('ds-filter-change', (event) => {
    console.log(event.detail.globalFilter, event.detail.columnFilters);
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type {
  DsDataTableColumn,
  DsDataTableColumnVisibilityState,
  DsDataTableFilterChangeDetail,
  DsDataTableSelectionChangeDetail,
  DsDataTableSortChangeDetail,
  DsDataTableSortingState,
} from '@acme-ds/ui/data-table';
import {
  DsDataTableDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/data-table/define'));

interface Person {
  id: string;
  name: string;
  role: string;
}

@Component({
  selector: 'app-roster-table',
  imports: [DsDataTableDirective],
  template: \`
    <ds-data-table
      caption="Team roster"
      selectable="multi"
      striped
      [columns]="columns"
      [rows]="rows()"
      [getRowId]="getRowId"
      [globalFilter]="globalFilter()"
      [columnVisibility]="columnVisibility()"
      [(sorting)]="sorting"
      [(selectedRowIds)]="selectedRowIds"
      (dsSortChange)="onSort($event)"
      (dsSelectionChange)="onSelect($event)"
      (dsFilterChange)="onFilter($event)"
    >
      <span slot="toolbar">Sort, filter, or select rows.</span>
    </ds-data-table>
  \`,
})
export class RosterTableExample {
  readonly columns: Array<DsDataTableColumn<Person>> = [
    { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
    {
      id: 'role',
      header: 'Role',
      accessorKey: 'role',
      sortable: true,
      renderCell: ({ value }) => {
        const badge = document.createElement('ds-badge');
        badge.textContent = String(value ?? '');
        return badge;
      },
    },
  ];
  readonly rows = signal<Person[]>([
    { id: 'ada', name: 'Ada Lovelace', role: 'Analyst' },
    { id: 'alan', name: 'Alan Turing', role: 'Scientist' },
  ]);
  readonly sorting = signal<DsDataTableSortingState>([]);
  readonly selectedRowIds = signal<string[]>([]);
  readonly globalFilter = signal('');
  readonly columnVisibility = signal<DsDataTableColumnVisibilityState>({});
  readonly getRowId = (row: Person): string => row.id;

  onSort(detail: DsDataTableSortChangeDetail): void {
    console.log(detail.sorting, detail.columnId, detail.direction);
  }

  onSelect(detail: DsDataTableSelectionChangeDetail<Person>): void {
    console.log(detail.selectedRowIds, detail.selectedRows);
  }

  onFilter(detail: DsDataTableFilterChangeDetail): void {
    this.globalFilter.set(detail.globalFilter);
  }
}`,
  },
  'ds-date-picker': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/date-picker/define';

<ds-date-picker name="start" value="2024-03-15" locale="en-US" clearable label="Start date">
  <span slot="help">Type MM/DD/YYYY or YYYY-MM-DD.</span>
</ds-date-picker>
<ds-date-picker
  mode="range"
  start-value="2024-04-01"
  end-value="2024-04-05"
  months="2"
  min-days="2"
  label="Trip dates"
>
  <span slot="day-2024-04-03">Hold</span>
</ds-date-picker>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsCalendarDayDirective,
  DsDatePickerDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/date-picker/define'));

@Component({
  selector: 'app-start-date-field',
  imports: [FormField, DsDatePickerDirective, DsCalendarDayDirective],
  template: \`
    <ds-date-picker
      label="Start date"
      locale="en-US"
      clearable
      caption-layout="dropdown"
      [formField]="dateForm.startDate"
      (ds-change)="onDateChange($event)"
    ></ds-date-picker>
    <ds-date-picker
      mode="range"
      months="2"
      min-days="2"
      label="Trip"
      locale="en-US"
      [formField]="dateForm.dateRange"
    >
      <span slot="day-2024-04-03">Hold</span>
    </ds-date-picker>
    <ds-date-picker
      label="Stay"
      locale="en-US"
      [formField]="dateForm.stayDate"
    >
      <ng-template dsCalendarDay let-day>
        <span>{{ day.day }}</span>
      </ng-template>
    </ds-date-picker>
  \`,
})
export class StartDateFieldExample {
  readonly model = signal({ startDate: '', dateRange: '', stayDate: '' });
  readonly dateForm = form(this.model);

  onDateChange(_event: Event): void {}
}`,
  },
  'ds-calendar': {
    angularNote:
      'This control has standalone directives from `@acme-ds/ui-angular`. Bind `[(value)]` or `[(startValue)]` / `[(endValue)]`. Customize days with `slot="day-YYYY-MM-DD"` or `ng-template[dsCalendarDay]`.',
    vanilla: `import '@acme-ds/ui/calendar/define';

<ds-calendar value="2024-03-15" label="Stay dates"></ds-calendar>
<ds-calendar
  value="2024-03-15"
  caption-layout="dropdown"
  locale="en-US"
  label="Dropdown caption"
></ds-calendar>
<ds-calendar
  mode="range"
  start-value="2024-03-10"
  end-value="2024-03-14"
  months="2"
  min-days="2"
  label="Booking window"
>
  <span slot="day-2024-03-12">Hold</span>
</ds-calendar>

<script type="module">
  const calendar = document.querySelector('ds-calendar[mode="range"]');
  calendar.disabledDates = ['2024-03-12'];
  calendar.addEventListener('ds-change', (event) => {
    console.log(event.detail.startValue, event.detail.endValue);
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type { DsCalendarChangeEventDetail } from '@acme-ds/ui/calendar';
import {
  DsCalendarDayDirective,
  DsCalendarDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/calendar/define'));

@Component({
  selector: 'app-stay-calendar',
  imports: [DsCalendarDirective, DsCalendarDayDirective],
  template: \`
    <ds-calendar
      mode="range"
      [(startValue)]="startValue"
      [(endValue)]="endValue"
      months="2"
      min-days="2"
      label="Booking window"
      [disabledDates]="['2024-03-12']"
      (dsChange)="onChange($event)"
    >
      <span slot="day-2024-03-12">Hold</span>
    </ds-calendar>
    <ds-calendar [(value)]="stayDate" label="Stay dates">
      <ng-template dsCalendarDay let-day>
        <span>{{ day.day }}</span>
      </ng-template>
    </ds-calendar>
  \`,
})
export class StayCalendarExample {
  readonly startValue = signal('2024-03-10');
  readonly endValue = signal('2024-03-14');
  readonly stayDate = signal('2024-03-15');

  onChange(detail: DsCalendarChangeEventDetail): void {
    console.log(detail.startValue, detail.endValue);
  }
}`,
  },
  'ds-drawer': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[(open)]` for two-way state. `(dsOpen)`, `(dsClose)`, and `(dsDismissAttempt)` emit typed detail. `(dsRequestClose)` re-emits the live cancelable event so `$event.preventDefault()` keeps the drawer open.',
    vanilla: `import '@acme-ds/ui/button/define';
import '@acme-ds/ui/drawer/define';
import '@acme-ds/ui/modal/define';

<ds-button id="open-filters">Open filters</ds-button>
<ds-drawer id="filters" placement="end">
  <h2 slot="header">Filters</h2>
  Narrow the current results.
  <ds-button slot="footer" variant="secondary" id="cancel-filters">Cancel</ds-button>
  <ds-button slot="footer" id="apply-filters">Apply</ds-button>
</ds-drawer>
<ds-modal id="filters-modal">
  <h2 slot="header">Filters</h2>
  Narrow the current results.
  <ds-button slot="footer" variant="secondary" id="cancel-modal">Cancel</ds-button>
  <ds-button slot="footer" id="apply-modal">Apply</ds-button>
</ds-modal>

<script type="module">
  const drawer = document.querySelector('#filters');
  const modal = document.querySelector('#filters-modal');
  const compact = window.matchMedia('(max-width: 48rem)');

  document.querySelector('#open-filters')?.addEventListener('ds-press', () => {
    if (compact.matches) {
      drawer?.showModal();
      return;
    }
    modal?.showModal();
  });
  document.querySelector('#cancel-filters')?.addEventListener('ds-press', () => {
    drawer?.close();
  });
  document.querySelector('#apply-filters')?.addEventListener('ds-press', () => {
    drawer?.close();
  });
  document.querySelector('#cancel-modal')?.addEventListener('ds-press', () => {
    modal?.close();
  });
  document.querySelector('#apply-modal')?.addEventListener('ds-press', () => {
    modal?.close();
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type {
  DsDrawerClosedEventDetail,
  DsDrawerDismissAttemptEventDetail,
} from '@acme-ds/ui/drawer';
import type { DsModalClosedEventDetail } from '@acme-ds/ui/modal';
import {
  DsDrawerDirective,
  DsModalDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/button/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/drawer/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/modal/define'));

@Component({
  selector: 'app-filters-overlay',
  imports: [DsDrawerDirective, DsModalDirective],
  template: \`
    <button type="button" (click)="openFilters()">Open filters</button>
    <ds-drawer
      placement="bottom"
      [(open)]="drawerOpen"
      (dsClose)="onDrawerClose($event)"
      (dsDismissAttempt)="onDismissAttempt($event)"
    >
      <h2 slot="header">Filters</h2>
      Narrow the current results.
      <button slot="footer" type="button" (click)="drawerOpen.set(false)">
        Cancel
      </button>
    </ds-drawer>
    <ds-modal [(open)]="modalOpen" (dsClose)="onModalClose($event)">
      <h2 slot="header">Filters</h2>
      Narrow the current results.
      <button slot="footer" type="button" (click)="modalOpen.set(false)">
        Cancel
      </button>
    </ds-modal>
  \`,
})
export class FiltersOverlayExample {
  readonly drawerOpen = signal(false);
  readonly modalOpen = signal(false);

  openFilters(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const compact = window.matchMedia('(max-width: 48rem)').matches;
    this.drawerOpen.set(compact);
    this.modalOpen.set(!compact);
  }

  onDrawerClose(_detail: DsDrawerClosedEventDetail): void {}

  onModalClose(_detail: DsModalClosedEventDetail): void {}

  onDismissAttempt(detail: DsDrawerDismissAttemptEventDetail): void {
    console.log(detail.source);
  }
}`,
  },
  'ds-link': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/link/define';

<ds-link href="/docs">Default link</ds-link>
<ds-link href="/docs" variant="subtle">Subtle</ds-link>
<ds-link href="/docs" disabled>Disabled</ds-link>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/link/define'));

@Component({
  selector: 'app-docs-link',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-link href="/docs" (ds-press)="onPress($event)">Default link</ds-link>
    <ds-link href="/docs" variant="subtle">Subtle</ds-link>
    <ds-link href="/docs" disabled>Disabled</ds-link>
  \`,
})
export class DocsLinkExample {
  onPress(_event: Event): void {}
}`,
  },
  'ds-list': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/list/define';

<ds-list variant="divided">
  <ds-list-item>
    <span slot="leading">●</span>
    Inbox
    <span slot="description">Primary mailbox</span>
    <span slot="trailing">12</span>
  </ds-list-item>
  <ds-list-item href="/sent">Sent</ds-list-item>
  <ds-list-item interactive>Archive</ds-list-item>
</ds-list>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/list/define'));

@Component({
  selector: 'app-mailbox-list',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-list variant="divided" (ds-item-select)="onSelect()">
      <ds-list-item>
        Inbox
        <span slot="description">Primary mailbox</span>
      </ds-list-item>
      <ds-list-item href="/sent">Sent</ds-list-item>
      <ds-list-item interactive>Archive</ds-list-item>
    </ds-list>
  \`,
})
export class MailboxListExample {
  onSelect(): void {}
}`,
  },
  'ds-modal': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[(open)]` for two-way state. `(dsOpen)`, `(dsClose)`, and `(dsDismissAttempt)` emit typed detail. `(dsRequestClose)` re-emits the live cancelable event so `$event.preventDefault()` keeps the modal open.',
    vanilla: `import '@acme-ds/ui/button/define';
import '@acme-ds/ui/modal/define';

<ds-button id="open-modal">Open modal</ds-button>
<ds-modal id="confirm">
  <h2 slot="header">Confirm changes</h2>
  Save the current documentation settings?
  <ds-button slot="footer" variant="secondary" id="cancel">Cancel</ds-button>
  <ds-button slot="footer" id="save">Save</ds-button>
</ds-modal>

<script type="module">
  const modal = document.querySelector('#confirm');
  document.querySelector('#open-modal')?.addEventListener('ds-press', () => {
    modal?.showModal();
  });
  document.querySelector('#cancel')?.addEventListener('ds-press', () => {
    modal?.close();
  });
  document.querySelector('#save')?.addEventListener('ds-press', () => {
    modal?.close();
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type {
  DsModalClosedEventDetail,
  DsModalDismissAttemptEventDetail,
} from '@acme-ds/ui/modal';
import {
  DsModalDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/modal/define'));

@Component({
  selector: 'app-confirm-dialog',
  imports: [DsModalDirective],
  template: \`
    <button type="button" (click)="open.set(true)">Open modal</button>
    <ds-modal
      [(open)]="open"
      (dsClose)="onClose($event)"
      (dsDismissAttempt)="onDismissAttempt($event)"
    >
      <h2 slot="header">Confirm changes</h2>
      Save the current documentation settings?
      <button slot="footer" type="button" (click)="open.set(false)">Cancel</button>
      <button slot="footer" type="button" (click)="open.set(false)">Save</button>
    </ds-modal>
  \`,
})
export class ConfirmDialogExample {
  readonly open = signal(false);

  onClose(_detail: DsModalClosedEventDetail): void {}

  onDismissAttempt(detail: DsModalDismissAttemptEventDetail): void {
    console.log(detail.source);
  }
}`,
  },
  'ds-pagination': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[(page)]` for two-way page state. `(dsPageChange)` emits typed `DsPageChangeDetail`.',
    vanilla: `import '@acme-ds/ui/pagination/define';
import '@acme-ds/ui/select/define';

<ds-pagination id="results" page="3" total-pages="12" show-edges>
  <span slot="summary">Showing 41–60 of 240</span>
  <ds-select slot="page-size" value="20">
    <span slot="label">Rows per page</span>
    <ds-option value="20">20</ds-option>
    <ds-option value="50">50</ds-option>
  </ds-select>
</ds-pagination>
<ds-pagination compact page="2" total-items="80" page-size="20"></ds-pagination>

<script type="module">
  document.querySelector('#results')?.addEventListener('ds-page-change', (event) => {
    console.log(event.detail.page, event.detail.previousPage);
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type { DsPageChangeDetail } from '@acme-ds/ui/pagination';
import {
  DsOptionDirective,
  DsPaginationDirective,
  DsSelectDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/pagination/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/select/define'));

@Component({
  selector: 'app-results-pagination',
  imports: [DsPaginationDirective, DsSelectDirective, DsOptionDirective],
  template: \`
    <ds-pagination
      [(page)]="page"
      [totalPages]="12"
      showEdges
      (dsPageChange)="onPageChange($event)"
    >
      <span slot="summary">Showing 41–60 of 240</span>
      <ds-select slot="page-size" value="20">
        <span slot="label">Rows per page</span>
        <ds-option value="20">20</ds-option>
        <ds-option value="50">50</ds-option>
      </ds-select>
    </ds-pagination>
    <ds-pagination compact [page]="2" [totalItems]="80" [pageSize]="20"></ds-pagination>
  \`,
})
export class ResultsPaginationExample {
  readonly page = signal(3);

  onPageChange(detail: DsPageChangeDetail): void {
    console.log(detail.page, detail.previousPage);
  }
}`,
  },
  'ds-progress': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/progress/define';

<ds-progress value="42" show-value>
  <span slot="label">Upload</span>
</ds-progress>
<ds-progress indeterminate>
  <span slot="label">Loading</span>
</ds-progress>
<ds-progress variant="ring" value="70">
  <span slot="label">Storage</span>
</ds-progress>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/progress/define'));

@Component({
  selector: 'app-upload-progress',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-progress value="42" show-value>
      <span slot="label">Upload</span>
    </ds-progress>
    <ds-progress indeterminate>
      <span slot="label">Loading</span>
    </ds-progress>
  \`,
})
export class UploadProgressExample {}`,
  },
  'ds-radio-group': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/radio-group/define';

<ds-radio-group name="plan" value="starter">
  <span slot="label">Plan</span>
  <ds-radio value="starter">Starter</ds-radio>
  <ds-radio value="pro">Pro</ds-radio>
  <ds-radio value="team">Team</ds-radio>
</ds-radio-group>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsRadioDirective,
  DsRadioGroupDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/radio-group/define'));

@Component({
  selector: 'app-plan-field',
  imports: [FormField, DsRadioGroupDirective, DsRadioDirective],
  template: \`
    <ds-radio-group orientation="horizontal" [formField]="planForm.plan">
      <span slot="label">Plan</span>
      <ds-radio value="starter">Starter</ds-radio>
      <ds-radio value="pro">Pro</ds-radio>
      <ds-radio value="team">Team</ds-radio>
    </ds-radio-group>
  \`,
})
export class PlanFieldExample {
  readonly model = signal({ plan: '' });
  readonly planForm = form(this.model);
}`,
  },
  'ds-select': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/select/define';

<ds-select name="fruit" value="apple" placeholder="Choose a fruit">
  <span slot="label">Fruit</span>
  <ds-option value="apple">Apple</ds-option>
  <ds-option value="pear">Pear</ds-option>
  <ds-option value="plum" disabled>Plum</ds-option>
</ds-select>

<ds-select name="produce" placeholder="Choose produce">
  <span slot="label">Produce</span>
  <ds-option-group label="Citrus">
    <ds-option value="lemon">Lemon</ds-option>
    <ds-option value="lime">Lime</ds-option>
  </ds-option-group>
</ds-select>

<ds-select name="topping" multiple placeholder="Choose toppings">
  <span slot="label">Toppings</span>
  <ds-option value="cheese">Cheese</ds-option>
  <ds-option value="olives">Olives</ds-option>
</ds-select>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsMultiSelectDirective,
  DsOptionDirective,
  DsOptionGroupDirective,
  DsSelectDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/select/define'));

@Component({
  selector: 'app-country-field',
  imports: [
    FormField,
    DsSelectDirective,
    DsMultiSelectDirective,
    DsOptionDirective,
    DsOptionGroupDirective,
  ],
  template: \`
    <ds-select
      placeholder="Choose a country"
      [formField]="countryForm.country"
      (ds-change)="onChange($event)"
    >
      <span slot="label">Country</span>
      <ds-option value="ca">Canada</ds-option>
      <ds-option value="us">United States</ds-option>
      <ds-option value="mx">Mexico</ds-option>
    </ds-select>
    <ds-select multiple placeholder="Choose toppings" [formField]="toppingsForm.toppings">
      <span slot="label">Toppings</span>
      <ds-option-group label="Dairy">
        <ds-option value="cheese">Cheese</ds-option>
      </ds-option-group>
      <ds-option value="olives">Olives</ds-option>
    </ds-select>
  \`,
})
export class CountryFieldExample {
  readonly model = signal({ country: '' });
  readonly countryForm = form(this.model);
  readonly toppingsModel = signal({ toppings: [] as string[] });
  readonly toppingsForm = form(this.toppingsModel);

  onChange(_event: Event): void {}
}`,
  },
  'ds-sidebar': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[(open)]` and `[(collapsed)]` for two-way state. `(dsOpenChange)` and `(dsCollapseChange)` emit typed detail. `(dsRequestClose)` re-emits the live cancelable event so `$event.preventDefault()` keeps the drawer open.',
    vanilla: `import '@acme-ds/ui/sidebar/define';

<ds-sidebar collapsible label="Primary">
  <strong slot="header">Acme</strong>
  <a href="/overview">Overview</a>
  <a href="/tokens">Tokens</a>
  <button slot="footer" type="button">Sign out</button>
</ds-sidebar>

<ds-button id="open-nav">Open navigation</ds-button>
<ds-sidebar id="nav-drawer" mode="drawer" label="Primary">
  <strong slot="header">Acme</strong>
  <a href="/overview">Overview</a>
  <a href="/tokens">Tokens</a>
</ds-sidebar>

<script type="module">
  const drawer = document.querySelector('#nav-drawer');
  document.querySelector('#open-nav')?.addEventListener('ds-press', () => {
    drawer?.show();
  });
  drawer?.addEventListener('ds-open-change', (event) => {
    console.log(event.detail.open, event.detail.source);
  });
</script>`,
    angular: `import { Component, signal } from '@angular/core';
import type {
  DsSidebarCollapseChangeEventDetail,
  DsSidebarOpenChangeEventDetail,
} from '@acme-ds/ui/sidebar';
import {
  DsSidebarDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/sidebar/define'));

@Component({
  selector: 'app-app-shell',
  imports: [DsSidebarDirective],
  template: \`
    <ds-sidebar
      collapsible
      label="Primary"
      [(collapsed)]="collapsed"
      (dsCollapseChange)="onCollapse($event)"
    >
      <strong slot="header">Acme</strong>
      <a href="/overview">Overview</a>
      <a href="/tokens">Tokens</a>
      <button slot="footer" type="button">Sign out</button>
    </ds-sidebar>

    <button type="button" (click)="drawerOpen.set(true)">Open navigation</button>
    <ds-sidebar
      mode="drawer"
      label="Primary"
      [(open)]="drawerOpen"
      (dsOpenChange)="onOpenChange($event)"
      (dsRequestClose)="onRequestClose($event)"
    >
      <strong slot="header">Acme</strong>
      <a href="/overview">Overview</a>
    </ds-sidebar>
  \`,
})
export class AppShellExample {
  readonly collapsed = signal(false);
  readonly drawerOpen = signal(false);

  onCollapse(detail: DsSidebarCollapseChangeEventDetail): void {
    console.log(detail.collapsed, detail.source);
  }

  onOpenChange(detail: DsSidebarOpenChangeEventDetail): void {
    console.log(detail.open, detail.source);
  }

  onRequestClose(event: Event): void {
    if (this.drawerOpen() && event instanceof CustomEvent) {
      // Call event.preventDefault() to keep the drawer open.
    }
  }
}`,
  },
  'ds-spinner': {
    angularNote: UNWRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/spinner/define';
import '@acme-ds/ui/button/define';

<ds-spinner></ds-spinner>
<ds-spinner size="lg" tone="accent" label="Loading results"></ds-spinner>
<ds-button>
  <ds-spinner size="xs" tone="current" label="Saving"></ds-spinner>
  Saving
</ds-button>`,
    angular: `import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/spinner/define'));
await importDefineWhenBrowser(() => import('@acme-ds/ui/button/define'));

@Component({
  selector: 'app-save-status',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <ds-spinner></ds-spinner>
    <ds-spinner size="lg" tone="accent" label="Loading results"></ds-spinner>
    <ds-button>
      <ds-spinner size="xs" tone="current" label="Saving"></ds-spinner>
      Saving
    </ds-button>
  \`,
})
export class SaveStatusExample {}`,
  },
  'ds-switch': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/switch/define';

<ds-switch>Airplane mode</ds-switch>
<ds-switch checked>Already on</ds-switch>
<ds-switch label-position="start">Label at start</ds-switch>
<ds-switch disabled>Disabled</ds-switch>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsSwitchDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/switch/define'));

@Component({
  selector: 'app-notifications-field',
  imports: [FormField, DsSwitchDirective],
  template: \`
    <ds-switch [formField]="settingsForm.notifications">Notifications</ds-switch>
  \`,
})
export class NotificationsFieldExample {
  readonly model = signal({ notifications: false });
  readonly settingsForm = form(this.model);
}`,
  },
  'ds-tabs': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[(activeTab)]` for two-way selected-tab state. `(dsTabChange)` emits typed `DsTabChangeEventDetail`.',
    vanilla: `import '@acme-ds/ui/tabs/define';

<ds-tabs label="Account">
  <ds-tab slot="tab" name="profile">Profile</ds-tab>
  <ds-tab slot="tab" name="billing">Billing</ds-tab>
  <ds-tab-panel name="profile">Profile details for the signed-in user.</ds-tab-panel>
  <ds-tab-panel name="billing">Billing history and payment methods.</ds-tab-panel>
</ds-tabs>
<ds-tabs hidden-until-found label="Find in page">
  <ds-tab slot="tab" name="overview">Overview</ds-tab>
  <ds-tab slot="tab" name="notes">Notes</ds-tab>
  <ds-tab-panel name="overview">Searchable overview copy.</ds-tab-panel>
  <ds-tab-panel name="notes">Search for “renewal date” to activate this tab.</ds-tab-panel>
</ds-tabs>`,
    angular: `import { Component, signal } from '@angular/core';
import type { DsTabChangeEventDetail } from '@acme-ds/ui/tabs';
import {
  DsTabDirective,
  DsTabPanelDirective,
  DsTabsDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/tabs/define'));

@Component({
  selector: 'app-account-tabs',
  imports: [DsTabsDirective, DsTabDirective, DsTabPanelDirective],
  template: \`
    <ds-tabs
      label="Account"
      [(activeTab)]="activeTab"
      (dsTabChange)="onChange($event)"
    >
      <ds-tab slot="tab" name="profile">Profile</ds-tab>
      <ds-tab slot="tab" name="billing">Billing</ds-tab>
      <ds-tab-panel name="profile">
        Profile details for the signed-in user.
      </ds-tab-panel>
      <ds-tab-panel name="billing">
        Billing history and payment methods.
      </ds-tab-panel>
    </ds-tabs>
    <ds-tabs hidden-until-found label="Find in page" activeTab="overview">
      <ds-tab slot="tab" name="overview">Overview</ds-tab>
      <ds-tab slot="tab" name="notes">Notes</ds-tab>
      <ds-tab-panel name="overview">Searchable overview copy.</ds-tab-panel>
      <ds-tab-panel name="notes">Search for “renewal date” to activate this tab.</ds-tab-panel>
    </ds-tabs>
  \`,
})
export class AccountTabsExample {
  readonly activeTab = signal('profile');

  onChange(detail: DsTabChangeEventDetail): void {
    console.log(detail.name, detail.previousName);
  }
}`,
  },
  'ds-text-input': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/text-input/define';

<ds-text-input label="Email" type="email" placeholder="name@example.com">
  <span slot="help">We'll never share your email.</span>
</ds-text-input>
<ds-text-input label="Disabled" value="Locked" disabled></ds-text-input>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsTextInputDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));

@Component({
  selector: 'app-name-field',
  imports: [FormField, DsTextInputDirective],
  template: \`
    <ds-text-input label="Name" [formField]="profileForm.name"></ds-text-input>
  \`,
})
export class NameFieldExample {
  readonly model = signal({ name: '' });
  readonly profileForm = form(this.model);
}`,
  },
  'ds-textarea': {
    angularNote: WRAPPED_NOTE,
    vanilla: `import '@acme-ds/ui/textarea/define';

<ds-textarea label="Notes" placeholder="Write a short note">
  <span slot="help">Keep it under 200 characters.</span>
</ds-textarea>
<ds-textarea label="Disabled" value="Locked" disabled></ds-textarea>`,
    angular: `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import {
  DsTextareaDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/textarea/define'));

@Component({
  selector: 'app-notes-field',
  imports: [FormField, DsTextareaDirective],
  template: \`
    <ds-textarea label="Notes" [formField]="profileForm.notes"></ds-textarea>
  \`,
})
export class NotesFieldExample {
  readonly model = signal({ notes: '' });
  readonly profileForm = form(this.model);
}`,
  },
  'ds-tooltip': {
    angularNote:
      'This control has a standalone directive from `@acme-ds/ui-angular`. Bind `[(open)]` for two-way visibility. `(dsShow)` and `(dsHide)` emit when the tooltip opens or closes.',
    vanilla: `import '@acme-ds/ui/button/define';
import '@acme-ds/ui/tooltip/define';

<ds-tooltip content="Saves the current documentation settings">
  <ds-button>Save</ds-button>
</ds-tooltip>
<ds-tooltip content="Opens below the trigger" placement="bottom">
  <ds-button variant="secondary">More</ds-button>
</ds-tooltip>
<ds-tooltip mode="label" content="Close dialog">
  <button type="button">
    <span aria-hidden="true">×</span>
  </button>
</ds-tooltip>`,
    angular: `import { Component, signal } from '@angular/core';
import {
  DsTooltipDirective,
  importDefineWhenBrowser,
} from '@acme-ds/ui-angular';

await importDefineWhenBrowser(() => import('@acme-ds/ui/tooltip/define'));

@Component({
  selector: 'app-save-tooltip',
  imports: [DsTooltipDirective],
  template: \`
    <ds-tooltip
      content="Saves the current documentation settings"
      [(open)]="saveOpen"
      (dsShow)="onShow()"
      (dsHide)="onHide()"
    >
      <button type="button">Save</button>
    </ds-tooltip>
    <ds-tooltip content="Opens below the trigger" placement="bottom" [open]="false">
      <button type="button">More</button>
    </ds-tooltip>
    <ds-tooltip mode="label" content="Close dialog" [open]="false">
      <button type="button">
        <span aria-hidden="true">×</span>
      </button>
    </ds-tooltip>
  \`,
})
export class SaveTooltipExample {
  readonly saveOpen = signal(false);

  onShow(): void {}

  onHide(): void {}
}`,
  },
};

export function getComponentSnippets(tagName: string): ComponentSnippets {
  const snippets = COMPONENT_SNIPPETS[tagName];
  if (!snippets) {
    throw new Error(`No documentation snippets found for <${tagName}>.`);
  }
  return snippets;
}
