import '@acme-ds/tokens/tokens.css';
import '@acme-ds/ui/button/define';
import '@acme-ds/ui/link/define';
import '@acme-ds/ui/badge/define';
import '@acme-ds/ui/text-input/define';
import '@acme-ds/ui/textarea/define';
import '@acme-ds/ui/checkbox/define';
import '@acme-ds/ui/switch/define';
import '@acme-ds/ui/alert/define';
import '@acme-ds/ui/card/define';
import '@acme-ds/ui/radio-group/define';
import '@acme-ds/ui/progress/define';
import '@acme-ds/ui/spinner/define';
import '@acme-ds/ui/counter/define';
import '@acme-ds/ui/accordion/define';
import '@acme-ds/ui/list/define';
import '@acme-ds/ui/tabs/define';
import '@acme-ds/ui/modal/define';
import '@acme-ds/ui/drawer/define';
import '@acme-ds/ui/tooltip/define';
import '@acme-ds/ui/select/define';
import '@acme-ds/ui/date-picker/define';
import '@acme-ds/ui/calendar/define';
import '@acme-ds/ui/pagination/define';
import '@acme-ds/ui/sidebar/define';
import '@acme-ds/ui/carousel/define';
import '@acme-ds/ui/data-table/define';
import type { DsDataTable, DsDataTableColumn } from '@acme-ds/ui/data-table';
import './styles.css';

const root = document.documentElement;
const toggle = document.querySelector('#theme-toggle');
const log = document.querySelector('#event-log');
const formLog = document.querySelector('#form-log');
const form = document.querySelector('#fixture-form');

toggle?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  toggle.textContent = next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
});

document.body.addEventListener('ds-press', (event) => {
  if (!(log instanceof HTMLElement)) {
    return;
  }
  const detail = (event as CustomEvent<{ originalEvent: Event }>).detail;
  log.textContent = `ds-press from ${event.target instanceof HTMLElement ? event.target.localName : 'unknown'} (${detail.originalEvent.type})`;
});

document.body.addEventListener('ds-input', (event) => {
  if (!(formLog instanceof HTMLElement)) {
    return;
  }
  const detail = (event as CustomEvent<{ value: string }>).detail;
  formLog.textContent = `ds-input value=${detail.value}`;
});

document.body.addEventListener('ds-change', (event) => {
  if (!(formLog instanceof HTMLElement)) {
    return;
  }
  const detail = (event as CustomEvent<{ value?: string; checked?: boolean }>).detail;
  formLog.textContent = `ds-change ${JSON.stringify(detail)}`;
});

const openModal = document.querySelector('#fixture-open-modal');
const fixtureModal = document.querySelector('#fixture-modal');
const closeModal = document.querySelector('#fixture-close-modal');

openModal?.addEventListener('ds-press', () => {
  if (fixtureModal && 'showModal' in fixtureModal && typeof fixtureModal.showModal === 'function') {
    fixtureModal.showModal();
  }
});

closeModal?.addEventListener('ds-press', () => {
  if (fixtureModal && 'close' in fixtureModal && typeof fixtureModal.close === 'function') {
    fixtureModal.close();
  }
});

const openDrawer = document.querySelector('#fixture-open-drawer');
const fixtureDrawer = document.querySelector('#fixture-drawer');
const closeDrawer = document.querySelector('#fixture-close-drawer');

openDrawer?.addEventListener('ds-press', () => {
  if (fixtureDrawer && 'showModal' in fixtureDrawer && typeof fixtureDrawer.showModal === 'function') {
    fixtureDrawer.showModal();
  }
});

closeDrawer?.addEventListener('ds-press', () => {
  if (fixtureDrawer && 'close' in fixtureDrawer && typeof fixtureDrawer.close === 'function') {
    fixtureDrawer.close();
  }
});

interface FixturePerson {
  id: string;
  name: string;
  role: string;
  hours: number;
}

const fixtureTable = document.querySelector('#fixture-data-table');
if (fixtureTable) {
  const table = fixtureTable as DsDataTable<FixturePerson>;
  const columns: Array<DsDataTableColumn<FixturePerson>> = [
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
    { id: 'hours', header: 'Hours', accessorKey: 'hours', sortable: true, align: 'end' },
  ];
  table.columns = columns;
  table.rows = [
    { id: 'ada', name: 'Ada Lovelace', role: 'Analyst', hours: 32 },
    { id: 'alan', name: 'Alan Turing', role: 'Scientist', hours: 28 },
    { id: 'grace', name: 'Grace Hopper', role: 'Officer', hours: 36 },
    { id: 'katherine', name: 'Katherine Johnson', role: 'Mathematician', hours: 30 },
  ];
  const filter = document.querySelector('#fixture-table-filter');
  filter?.addEventListener('input', () => {
    if (filter instanceof HTMLInputElement) {
      table.setGlobalFilter(filter.value);
    }
  });
}

form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!(form instanceof HTMLFormElement) || !(formLog instanceof HTMLElement)) {
    return;
  }
  formLog.textContent = `submit ${JSON.stringify([...new FormData(form).entries()])}`;
});
