import '@acme-ds/tokens/tokens.css';
import { type ApplicationRef } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';
import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, test } from 'vitest';
import axe from 'axe-core';

import { App } from './app/app';
import { appConfig } from './app/app.config';
import { CalendarDayProbe } from './app/calendar-day-probe';

async function registerFixtureElements(): Promise<void> {
  await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/textarea/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/checkbox/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/switch/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/radio-group/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/select/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/counter/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/date-picker/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/calendar/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/pagination/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/sidebar/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/carousel/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/badge/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/data-table/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/modal/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/drawer/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/tabs/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/accordion/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/tooltip/define'));
  await customElements.whenDefined('ds-text-input');
  await customElements.whenDefined('ds-textarea');
  await customElements.whenDefined('ds-checkbox');
  await customElements.whenDefined('ds-switch');
  await customElements.whenDefined('ds-radio-group');
  await customElements.whenDefined('ds-radio');
  await customElements.whenDefined('ds-select');
  await customElements.whenDefined('ds-option');
  await customElements.whenDefined('ds-option-group');
  await customElements.whenDefined('ds-counter');
  await customElements.whenDefined('ds-date-picker');
  await customElements.whenDefined('ds-calendar');
  await customElements.whenDefined('ds-pagination');
  await customElements.whenDefined('ds-sidebar');
  await customElements.whenDefined('ds-carousel');
  await customElements.whenDefined('ds-badge');
  await customElements.whenDefined('ds-data-table');
  await customElements.whenDefined('ds-modal');
  await customElements.whenDefined('ds-drawer');
  await customElements.whenDefined('ds-tabs');
  await customElements.whenDefined('ds-tab');
  await customElements.whenDefined('ds-tab-panel');
  await customElements.whenDefined('ds-accordion');
  await customElements.whenDefined('ds-accordion-item');
  await customElements.whenDefined('ds-tooltip');
}

async function mountApp(): Promise<{ appRef: ApplicationRef; app: App }> {
  document.body.innerHTML = '<app-root></app-root>';
  await registerFixtureElements();
  const appRef = await bootstrapApplication(App, appConfig);
  const app = appRef.components[0]?.instance;
  if (!(app instanceof App)) {
    throw new Error('fixture App did not bootstrap');
  }
  await appRef.whenStable();
  return { appRef, app };
}

function host(testId: string): HTMLElement {
  const element = document.querySelector(`[data-testid="${testId}"]`);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`missing host ${testId}`);
  }
  return element;
}

function innerInput(testId: string): HTMLInputElement {
  const input = host(testId).shadowRoot?.querySelector('input');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`missing inner input for ${testId}`);
  }
  return input;
}

function innerTextarea(testId: string): HTMLTextAreaElement {
  const textarea = host(testId).shadowRoot?.querySelector('textarea');
  if (!(textarea instanceof HTMLTextAreaElement)) {
    throw new Error(`missing inner textarea for ${testId}`);
  }
  return textarea;
}

async function typeInto(
  appRef: ApplicationRef,
  testId: string,
  value: string,
): Promise<void> {
  const input = innerInput(testId);
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  input.blur();
  await appRef.whenStable();
}

async function typeIntoTextarea(
  appRef: ApplicationRef,
  testId: string,
  value: string,
): Promise<void> {
  const textarea = innerTextarea(testId);
  textarea.focus();
  textarea.value = value;
  textarea.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  textarea.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  textarea.blur();
  await appRef.whenStable();
}

async function toggleCheckbox(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  innerInput(testId).click();
  await appRef.whenStable();
}

async function toggleCheckboxWithSpace(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  innerInput(testId).focus();
  await userEvent.keyboard(' ');
  await appRef.whenStable();
}

async function waitForHostUpdate(testId: string): Promise<void> {
  const element = host(testId) as HTMLElement & {
    updateComplete?: Promise<unknown>;
  };
  await element.updateComplete;
}

async function waitForControls(
  appRef: ApplicationRef,
  testIds: string[],
): Promise<void> {
  await appRef.whenStable();
  await Promise.all(testIds.map((testId) => waitForHostUpdate(testId)));
}

function expectInnerDisabled(testIds: string[], disabled: boolean): void {
  for (const testId of testIds) {
    expect(innerInput(testId).disabled).toBe(disabled);
    expect(
      (host(testId) as HTMLElement & { disabled: boolean }).disabled,
    ).toBe(disabled);
    expect(host(testId).hasAttribute('disabled')).toBe(disabled);
  }
}

function checkboxHost(testId: string): HTMLElement & {
  checked: boolean;
  indeterminate: boolean;
} {
  return host(testId) as HTMLElement & {
    checked: boolean;
    indeterminate: boolean;
  };
}

function switchHost(testId: string): HTMLElement & {
  checked: boolean;
  disabled: boolean;
} {
  return host(testId) as HTMLElement & {
    checked: boolean;
    disabled: boolean;
  };
}

function innerSwitchButton(testId: string): HTMLButtonElement {
  const button = host(testId).shadowRoot?.querySelector('button');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing inner switch button for ${testId}`);
  }
  return button;
}

function valueHost(testId: string): HTMLElement & {
  value: string;
  disabled: boolean;
} {
  return host(testId) as HTMLElement & {
    value: string;
    disabled: boolean;
  };
}

function queryRadios(testId: string): HTMLElement[] {
  return Array.from(host(testId).querySelectorAll('ds-radio'));
}

function queryOptions(testId: string): HTMLElement[] {
  return Array.from(host(testId).querySelectorAll('ds-option'));
}

function selectTrigger(testId: string): HTMLButtonElement {
  const trigger = host(testId).shadowRoot?.querySelector('[part="trigger"]');
  if (!(trigger instanceof HTMLButtonElement)) {
    throw new Error(`missing select trigger for ${testId}`);
  }
  return trigger;
}

async function toggleSwitch(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  innerSwitchButton(testId).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

async function toggleSwitchWithKey(
  appRef: ApplicationRef,
  testId: string,
  key: ' ' | '{Enter}',
): Promise<void> {
  innerSwitchButton(testId).focus();
  await userEvent.keyboard(key);
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

async function clickRadio(
  appRef: ApplicationRef,
  groupTestId: string,
  value: string,
): Promise<void> {
  const radio = queryRadios(groupTestId).find(
    (item) => (item as HTMLElement & { value: string }).value === value,
  );
  if (!(radio instanceof HTMLElement)) {
    throw new Error(`missing radio ${value} in ${groupTestId}`);
  }
  radio.click();
  await appRef.whenStable();
  await waitForHostUpdate(groupTestId);
}

async function selectRadioWithArrow(
  appRef: ApplicationRef,
  groupTestId: string,
): Promise<void> {
  const radios = queryRadios(groupTestId);
  const current =
    radios.find((radio) => radio.getAttribute('aria-checked') === 'true') ??
    radios[0];
  if (!(current instanceof HTMLElement)) {
    throw new Error(`missing radio in ${groupTestId}`);
  }
  current.focus();
  await userEvent.keyboard('{ArrowRight}');
  await appRef.whenStable();
  await waitForHostUpdate(groupTestId);
}

async function chooseSelectOption(
  appRef: ApplicationRef,
  testId: string,
  value: string,
): Promise<void> {
  selectTrigger(testId).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
  const option = queryOptions(testId).find(
    (item) => (item as HTMLElement & { value: string }).value === value,
  );
  if (!(option instanceof HTMLElement)) {
    throw new Error(`missing option ${value} in ${testId}`);
  }
  option.click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

async function chooseSelectOptionWithKeyboard(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  selectTrigger(testId).focus();
  await userEvent.keyboard('{Enter}');
  await appRef.whenStable();
  await waitForHostUpdate(testId);
  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{Enter}');
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

function expectSwitchDisabled(testIds: string[], disabled: boolean): void {
  for (const testId of testIds) {
    expect(innerSwitchButton(testId).disabled).toBe(disabled);
    expect(switchHost(testId).disabled).toBe(disabled);
    expect(host(testId).hasAttribute('disabled')).toBe(disabled);
  }
}

function expectSelectDisabled(testIds: string[], disabled: boolean): void {
  for (const testId of testIds) {
    expect(selectTrigger(testId).disabled).toBe(disabled);
    expect(valueHost(testId).disabled).toBe(disabled);
    expect(host(testId).hasAttribute('disabled')).toBe(disabled);
  }
}

function expectRadioGroupDisabled(testIds: string[], disabled: boolean): void {
  for (const testId of testIds) {
    expect(valueHost(testId).disabled).toBe(disabled);
    expect(host(testId).hasAttribute('disabled')).toBe(disabled);
    for (const radio of queryRadios(testId)) {
      expect(radio.getAttribute('aria-disabled')).toBe(disabled ? 'true' : 'false');
    }
  }
}

function counterHost(testId: string): HTMLElement & {
  value: number;
  min: number;
  max: number | undefined;
  step: number;
  disabled: boolean;
} {
  return host(testId) as HTMLElement & {
    value: number;
    min: number;
    max: number | undefined;
    step: number;
    disabled: boolean;
  };
}

function counterPart<T extends Element>(testId: string, name: string): T {
  const node = host(testId).shadowRoot?.querySelector(`[part="${name}"]`);
  if (!node) {
    throw new Error(`missing part="${name}" for ${testId}`);
  }
  return node as T;
}

async function clickCounter(
  appRef: ApplicationRef,
  testId: string,
  part: 'increment' | 'decrement',
): Promise<void> {
  counterPart<HTMLButtonElement>(testId, part).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

async function stepCounterWithKey(
  appRef: ApplicationRef,
  testId: string,
  key: '{ArrowUp}' | '{ArrowDown}',
): Promise<void> {
  counterPart<HTMLElement>(testId, 'value').focus();
  await userEvent.keyboard(key);
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

function expectCounterDisabled(testIds: string[], disabled: boolean): void {
  for (const testId of testIds) {
    expect(counterHost(testId).disabled).toBe(disabled);
    expect(host(testId).hasAttribute('disabled')).toBe(disabled);
    expect(counterPart<HTMLButtonElement>(testId, 'increment').disabled).toBe(
      disabled,
    );
    expect(counterPart<HTMLButtonElement>(testId, 'decrement').disabled).toBe(
      disabled || counterHost(testId).value <= counterHost(testId).min,
    );
    expect(
      counterPart<HTMLElement>(testId, 'value').getAttribute('aria-disabled'),
    ).toBe(disabled ? 'true' : 'false');
  }
}

function datePickerHost(testId: string): HTMLElement & {
  mode: string;
  value: string;
  startValue: string;
  endValue: string;
  disabled: boolean;
  open: boolean;
  months: number;
  minDays: number | undefined;
  maxDays: number | undefined;
  disabledDates: readonly string[] | undefined;
} {
  return host(testId) as HTMLElement & {
    mode: string;
    value: string;
    startValue: string;
    endValue: string;
    disabled: boolean;
    open: boolean;
    months: number;
    minDays: number | undefined;
    maxDays: number | undefined;
    disabledDates: readonly string[] | undefined;
  };
}

function dateInput(testId: string): HTMLInputElement {
  const input = host(testId).shadowRoot?.querySelector('[part="input"]');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`missing date input for ${testId}`);
  }
  return input;
}

function dateToggle(testId: string): HTMLButtonElement {
  const toggle = host(testId).shadowRoot?.querySelector('[part="toggle"]');
  if (!(toggle instanceof HTMLButtonElement)) {
    throw new Error(`missing date toggle for ${testId}`);
  }
  return toggle;
}

function dateDay(testId: string, iso: string): HTMLButtonElement {
  const calendar = host(testId).shadowRoot?.querySelector('ds-calendar');
  const day = calendar?.shadowRoot?.querySelector(
    `[part="day"][data-iso="${iso}"]`,
  );
  if (!(day instanceof HTMLButtonElement)) {
    throw new Error(`missing day ${iso} for ${testId}`);
  }
  return day;
}

async function typeDateValue(
  appRef: ApplicationRef,
  testId: string,
  value: string,
): Promise<void> {
  const input = dateInput(testId);
  input.focus();
  await userEvent.clear(input);
  if (value.length > 0) {
    await userEvent.type(input, value);
  }
  await userEvent.keyboard('{Enter}');
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

async function clearDateValue(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  const input = dateInput(testId);
  input.focus();
  await userEvent.clear(input);
  await userEvent.keyboard('{Enter}');
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

async function openDatePicker(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  dateToggle(testId).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
  await waitForHostUpdate(testId);
}

async function pickDate(
  appRef: ApplicationRef,
  testId: string,
  iso: string,
): Promise<void> {
  await openDatePicker(appRef, testId);
  dateDay(testId, iso).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

async function pickRange(
  appRef: ApplicationRef,
  testId: string,
  start: string,
  end: string,
): Promise<void> {
  await openDatePicker(appRef, testId);
  dateDay(testId, start).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
  dateDay(testId, end).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

function expectDatePickerDisabled(testIds: string[], disabled: boolean): void {
  for (const testId of testIds) {
    expect(datePickerHost(testId).disabled).toBe(disabled);
    expect(host(testId).hasAttribute('disabled')).toBe(disabled);
    expect(dateInput(testId).disabled).toBe(disabled);
    expect(dateToggle(testId).disabled).toBe(disabled);
  }
}

function paginationHost(testId: string): HTMLElement & {
  page: number;
  totalPages: number;
  totalItems: number | undefined;
  pageSize: number;
  siblingCount: number;
  boundaryCount: number;
  showEdges: boolean;
  disabled: boolean;
  label: string;
  compact: boolean;
} {
  return host(testId) as HTMLElement & {
    page: number;
    totalPages: number;
    totalItems: number | undefined;
    pageSize: number;
    siblingCount: number;
    boundaryCount: number;
    showEdges: boolean;
    disabled: boolean;
    label: string;
    compact: boolean;
  };
}

function paginationControl(
  testId: string,
  name: string,
): HTMLButtonElement {
  const button = host(testId).shadowRoot?.querySelector(
    `[data-pagination="${name}"]`,
  );
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing pagination control ${name} for ${testId}`);
  }
  return button;
}

async function clickPagination(
  appRef: ApplicationRef,
  testId: string,
  name: string,
): Promise<void> {
  paginationControl(testId, name).click();
  await appRef.whenStable();
  await waitForHostUpdate(testId);
}

const emptyModel = {
  name: '',
  notes: '',
  subscribe: false,
  notifications: false,
  plan: '',
  country: '',
  quantity: 0,
  startDate: '',
  dateRange: '',
};

describe('Angular 22 fixture forms', () => {
  let appRef: ApplicationRef | undefined;

  afterEach(() => {
    appRef?.destroy();
    appRef = undefined;
    document.body.innerHTML = '';
  });

  test('strictTemplates fixture renders without CUSTOM_ELEMENTS_SCHEMA', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    expect(document.querySelector('ds-text-input')).toBeTruthy();
    expect(document.querySelector('ds-textarea')).toBeTruthy();
    expect(document.querySelector('ds-checkbox')).toBeTruthy();
    expect(document.querySelector('ds-switch')).toBeTruthy();
    expect(document.querySelector('ds-radio-group')).toBeTruthy();
    expect(document.querySelector('ds-radio')).toBeTruthy();
    expect(document.querySelector('ds-select')).toBeTruthy();
    expect(document.querySelector('ds-option')).toBeTruthy();
    expect(document.querySelector('ds-option-group')).toBeTruthy();
    expect(document.querySelector('ds-counter')).toBeTruthy();
    expect(document.querySelector('ds-date-picker')).toBeTruthy();
    expect(document.querySelector('ds-calendar')).toBeTruthy();
    expect(document.querySelector('ds-pagination')).toBeTruthy();
    expect(document.querySelector('ds-sidebar')).toBeTruthy();
    expect(document.querySelector('ds-carousel')).toBeTruthy();
    expect(document.querySelector('ds-data-table')).toBeTruthy();
    expect(innerInput('signal-name')).toBeTruthy();
    expect(innerTextarea('signal-notes')).toBeTruthy();
  });

  test('DsTextareaDirective binds Signal, Reactive, and Template-Driven notes', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;

    await typeIntoTextarea(appRef, 'signal-notes', 'Hello notes');
    expect(app.signalModel().notes).toBe('Hello notes');
    expect(app.signalForm.notes().dirty()).toBe(true);
    expect(app.signalForm.notes().touched()).toBe(true);
    expect(innerTextarea('signal-notes').value).toBe('Hello notes');

    app.toggleSignalDisabled();
    await waitForControls(appRef, ['signal-notes']);
    expect(app.signalForm.notes().disabled()).toBe(true);
    expect(innerTextarea('signal-notes').disabled).toBe(true);
    await typeIntoTextarea(appRef, 'signal-notes', 'Blocked');
    expect(app.signalModel().notes).toBe('Hello notes');

    app.toggleSignalDisabled();
    await waitForControls(appRef, ['signal-notes']);
    expect(innerTextarea('signal-notes').disabled).toBe(false);
    app.resetSignal();
    await appRef.whenStable();
    expect(app.signalModel().notes).toBe('');
    expect(innerTextarea('signal-notes').value).toBe('');

    await typeIntoTextarea(appRef, 'reactive-notes', 'Reactive notes');
    expect(app.reactiveForm.controls.notes.value).toBe('Reactive notes');
    expect(app.reactiveForm.controls.notes.dirty).toBe(true);
    expect(app.reactiveForm.controls.notes.touched).toBe(true);

    app.toggleReactiveDisabled();
    await waitForControls(appRef, ['reactive-notes']);
    expect(innerTextarea('reactive-notes').disabled).toBe(true);
    await typeIntoTextarea(appRef, 'reactive-notes', 'Blocked');
    expect(app.reactiveForm.controls.notes.value).toBe('Reactive notes');
    app.toggleReactiveDisabled();
    await waitForControls(appRef, ['reactive-notes']);
    app.reactiveForm.reset(emptyModel);
    await appRef.whenStable();
    expect(app.reactiveForm.controls.notes.value).toBe('');

    await typeIntoTextarea(appRef, 'template-notes', 'Template notes');
    expect(app.templateModel.notes).toBe('Template notes');
    app.templateDisabled.set(true);
    await waitForControls(appRef, ['template-notes']);
    expect(innerTextarea('template-notes').disabled).toBe(true);
    await typeIntoTextarea(appRef, 'template-notes', 'Blocked');
    expect(app.templateModel.notes).toBe('Template notes');
    app.templateDisabled.set(false);
    await waitForControls(appRef, ['template-notes']);
  });

  test('DsTextareaDirective forwards Signal Forms invalid state and static attributes', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, ['validation-notes', 'static-textarea']);

    const notes = host('validation-notes') as HTMLElement & {
      required: boolean;
      invalid: boolean;
      minlength: number | undefined;
      maxlength: number | undefined;
      errorMessage: string;
      readonly: boolean;
    };
    expect(app.textareaValidationForm.notes().required()).toBe(true);
    expect(app.textareaValidationForm.notes().invalid()).toBe(true);
    expect(notes.required).toBe(true);
    expect(notes.invalid).toBe(true);
    expect(notes.minlength).toBe(3);
    expect(notes.maxlength).toBe(8);
    expect(notes.errorMessage.length).toBeGreaterThan(0);
    expect(innerTextarea('validation-notes').required).toBe(true);
    expect(innerTextarea('validation-notes').minLength).toBe(3);
    expect(innerTextarea('validation-notes').maxLength).toBe(8);

    await typeIntoTextarea(appRef, 'validation-notes', 'Ada');
    await waitForControls(appRef, ['validation-notes']);
    expect(app.textareaValidationForm.notes().invalid()).toBe(false);
    expect(notes.invalid).toBe(false);

    app.textareaValidationReadonly.set(true);
    await waitForControls(appRef, ['validation-notes']);
    expect(notes.readonly).toBe(true);
    expect(innerTextarea('validation-notes').readOnly).toBe(true);

    const staticNotes = host('static-textarea') as HTMLElement & {
      required: boolean;
      readonly: boolean;
      invalid: boolean;
      minlength: number | undefined;
      maxlength: number | undefined;
      errorMessage: string;
    };
    expect(staticNotes.required).toBe(true);
    expect(staticNotes.readonly).toBe(true);
    expect(staticNotes.invalid).toBe(true);
    expect(staticNotes.minlength).toBe(3);
    expect(staticNotes.maxlength).toBe(9);
    expect(staticNotes.errorMessage).toBe('Static notes error');
    expect(host('static-textarea').getAttribute('error-message')).toBe(
      'Static notes error',
    );
  });

  test('Signal Forms reads, writes, disables, resets, and tracks touched/dirty', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const controls = ['signal-name', 'signal-subscribe'];

    await typeInto(appRef, 'signal-name', 'Ada');
    await toggleCheckbox(appRef, 'signal-subscribe');

    expect(app.signalModel()).toEqual({
      ...emptyModel,
      name: 'Ada',
      subscribe: true,
    });
    expect(app.signalForm.name().dirty()).toBe(true);
    expect(app.signalForm.name().touched()).toBe(true);
    expectInnerDisabled(controls, false);

    app.toggleSignalDisabled();
    await waitForControls(appRef, controls);
    expect(app.signalForm.name().disabled()).toBe(true);
    expectInnerDisabled(controls, true);

    await typeInto(appRef, 'signal-name', 'Grace');
    expect(app.signalModel().name).toBe('Ada');

    app.toggleSignalDisabled();
    await waitForControls(appRef, controls);
    expect(app.signalForm.name().disabled()).toBe(false);
    expectInnerDisabled(controls, false);
    app.resetSignal();
    await appRef.whenStable();
    expect(app.signalModel()).toEqual(emptyModel);
    expect(innerInput('signal-name').value).toBe('');
  });

  test('Reactive Forms reads, writes, disables, resets, and records dirty timing', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const controls = ['reactive-name', 'reactive-subscribe'];

    const dirtyWhenValueChanges: boolean[] = [];
    const subscription = app.reactiveForm.controls.name.valueChanges.subscribe(
      () => {
        dirtyWhenValueChanges.push(app.reactiveForm.controls.name.dirty);
      },
    );

    await typeInto(appRef, 'reactive-name', 'Ada');
    await toggleCheckbox(appRef, 'reactive-subscribe');

    expect(app.reactiveForm.getRawValue()).toEqual({
      ...emptyModel,
      name: 'Ada',
      subscribe: true,
    });
    expect(app.reactiveForm.controls.name.dirty).toBe(true);
    expect(app.reactiveForm.controls.name.touched).toBe(true);
    expect(dirtyWhenValueChanges.length).toBeGreaterThan(0);
    expect(dirtyWhenValueChanges.every(Boolean)).toBe(true);
    expectInnerDisabled(controls, false);

    app.toggleReactiveDisabled();
    await waitForControls(appRef, controls);
    expect(app.reactiveForm.disabled).toBe(true);
    expectInnerDisabled(controls, true);

    await typeInto(appRef, 'reactive-name', 'Grace');
    expect(app.reactiveForm.controls.name.value).toBe('Ada');

    app.toggleReactiveDisabled();
    await waitForControls(appRef, controls);
    expect(app.reactiveForm.disabled).toBe(false);
    expectInnerDisabled(controls, false);
    app.reactiveForm.reset(emptyModel);
    await appRef.whenStable();
    expect(app.reactiveForm.getRawValue()).toEqual(emptyModel);
    expect(innerInput('reactive-name').value).toBe('');
    subscription.unsubscribe();
  });

  test('Template-Driven Forms reads, writes, disables, and resets', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const controls = ['template-name', 'template-subscribe'];

    await typeInto(appRef, 'template-name', 'Ada');
    await toggleCheckbox(appRef, 'template-subscribe');

    expect(app.templateModel).toEqual({
      ...emptyModel,
      name: 'Ada',
      subscribe: true,
    });
    expectInnerDisabled(controls, false);

    app.templateDisabled.set(true);
    await waitForControls(appRef, controls);
    expectInnerDisabled(controls, true);

    await typeInto(appRef, 'template-name', 'Grace');
    expect(app.templateModel.name).toBe('Ada');

    app.templateDisabled.set(false);
    await waitForControls(appRef, controls);
    expectInnerDisabled(controls, false);
    const reset = document.querySelector('[data-testid="template-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing template reset button');
    }
    reset.click();
    await appRef.whenStable();
    expect(app.templateModel).toEqual(emptyModel);
    expect(innerInput('template-name').value).toBe('');
  });

  test('checkbox Space toggles Signal, Reactive, and Template-Driven controls', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;

    await toggleCheckboxWithSpace(appRef, 'signal-subscribe');
    await toggleCheckboxWithSpace(appRef, 'reactive-subscribe');
    await toggleCheckboxWithSpace(appRef, 'template-subscribe');

    expect(app.signalModel().subscribe).toBe(true);
    expect(app.reactiveForm.controls.subscribe.value).toBe(true);
    expect(app.templateModel.subscribe).toBe(true);
    expect(checkboxHost('signal-subscribe').checked).toBe(true);
    expect(checkboxHost('reactive-subscribe').checked).toBe(true);
    expect(checkboxHost('template-subscribe').checked).toBe(true);
  });

  test('ds-checkbox [indeterminate] binds, toggles, and survives form reset', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const mixed = checkboxHost('indeterminate-checkbox');

    const setMixed = document.querySelector('[data-testid="indeterminate-set"]');
    if (!(setMixed instanceof HTMLButtonElement)) {
      throw new Error('missing indeterminate set button');
    }
    setMixed.click();
    await waitForControls(appRef, ['indeterminate-checkbox']);
    expect(app.checkboxIndeterminate()).toBe(true);
    expect(mixed.indeterminate).toBe(true);
    expect(innerInput('indeterminate-checkbox').indeterminate).toBe(true);

    await toggleCheckbox(appRef, 'indeterminate-checkbox');
    await waitForHostUpdate('indeterminate-checkbox');
    expect(app.indeterminateChecked).toBe(true);
    expect(app.checkboxIndeterminate()).toBe(true);
    expect(mixed.checked).toBe(true);
    expect(mixed.indeterminate).toBe(false);
    expect(innerInput('indeterminate-checkbox').indeterminate).toBe(false);

    const clearMixed = document.querySelector(
      '[data-testid="indeterminate-clear"]',
    );
    if (!(clearMixed instanceof HTMLButtonElement)) {
      throw new Error('missing indeterminate clear button');
    }
    clearMixed.click();
    await waitForControls(appRef, ['indeterminate-checkbox']);
    expect(mixed.indeterminate).toBe(false);
    expect(innerInput('indeterminate-checkbox').indeterminate).toBe(false);

    await toggleCheckboxWithSpace(appRef, 'indeterminate-checkbox');
    await waitForHostUpdate('indeterminate-checkbox');
    expect(app.indeterminateChecked).toBe(false);
    expect(mixed.checked).toBe(false);
    expect(mixed.indeterminate).toBe(false);

    setMixed.click();
    await waitForControls(appRef, ['indeterminate-checkbox']);
    await toggleCheckboxWithSpace(appRef, 'indeterminate-checkbox');
    await waitForHostUpdate('indeterminate-checkbox');
    expect(app.indeterminateChecked).toBe(true);
    expect(mixed.checked).toBe(true);
    expect(mixed.indeterminate).toBe(false);

    clearMixed.click();
    await waitForControls(appRef, ['indeterminate-checkbox']);
    setMixed.click();
    await waitForControls(appRef, ['indeterminate-checkbox']);
    expect(mixed.indeterminate).toBe(true);
    expect(innerInput('indeterminate-checkbox').indeterminate).toBe(true);

    const reset = document.querySelector('[data-testid="indeterminate-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing indeterminate reset button');
    }
    reset.click();
    await waitForControls(appRef, ['indeterminate-checkbox']);
    expect(app.indeterminateChecked).toBe(false);
    expect(app.checkboxIndeterminate()).toBe(false);
    expect(mixed.checked).toBe(false);
    expect(mixed.indeterminate).toBe(false);
    expect(innerInput('indeterminate-checkbox').checked).toBe(false);
    expect(innerInput('indeterminate-checkbox').indeterminate).toBe(false);
  });

  test('ds-checkbox [(indeterminate)] syncs to false on click and Space', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const mixed = checkboxHost('two-way-indeterminate-checkbox');

    const setMixed = document.querySelector(
      '[data-testid="two-way-indeterminate-set"]',
    );
    if (!(setMixed instanceof HTMLButtonElement)) {
      throw new Error('missing two-way indeterminate set button');
    }
    const clearMixed = document.querySelector(
      '[data-testid="two-way-indeterminate-clear"]',
    );
    if (!(clearMixed instanceof HTMLButtonElement)) {
      throw new Error('missing two-way indeterminate clear button');
    }

    setMixed.click();
    await waitForControls(appRef, ['two-way-indeterminate-checkbox']);
    expect(app.twoWayIndeterminate()).toBe(true);
    expect(mixed.indeterminate).toBe(true);

    await toggleCheckbox(appRef, 'two-way-indeterminate-checkbox');
    await waitForHostUpdate('two-way-indeterminate-checkbox');
    expect(app.twoWayIndeterminate()).toBe(false);
    expect(mixed.indeterminate).toBe(false);
    expect(innerInput('two-way-indeterminate-checkbox').indeterminate).toBe(
      false,
    );

    setMixed.click();
    await waitForControls(appRef, ['two-way-indeterminate-checkbox']);
    expect(app.twoWayIndeterminate()).toBe(true);
    expect(mixed.indeterminate).toBe(true);

    await toggleCheckboxWithSpace(appRef, 'two-way-indeterminate-checkbox');
    await waitForHostUpdate('two-way-indeterminate-checkbox');
    expect(app.twoWayIndeterminate()).toBe(false);
    expect(mixed.indeterminate).toBe(false);

    clearMixed.click();
    await waitForControls(appRef, ['two-way-indeterminate-checkbox']);
    setMixed.click();
    await waitForControls(appRef, ['two-way-indeterminate-checkbox']);
    expect(app.twoWayIndeterminate()).toBe(true);
    expect(mixed.indeterminate).toBe(true);
  });

  test('Signal Forms schema rules propagate and static attributes stay intact', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const validationHosts = [
      'validation-name',
      'validation-subscribe',
      'validation-notifications',
      'validation-plan',
      'validation-country',
      'validation-quantity',
      'validation-start-date',
    ];
    await waitForControls(appRef, validationHosts);

    const name = host('validation-name') as HTMLElement & {
      value: string;
      required: boolean;
      invalid: boolean;
      minlength: number | undefined;
      maxlength: number | undefined;
      pattern: string | undefined;
      errorMessage: string;
      readonly: boolean;
    };
    expect(app.validationForm.name().required()).toBe(true);
    expect(app.validationForm.name().invalid()).toBe(true);
    expect(name.required).toBe(true);
    expect(name.invalid).toBe(true);
    expect(name.minlength).toBe(3);
    expect(name.maxlength).toBe(8);
    expect(name.pattern).toBe('^[A-Za-z]+$');
    expect(name.errorMessage.length).toBeGreaterThan(0);
    expect(innerInput('validation-name').required).toBe(true);
    expect(innerInput('validation-name').minLength).toBe(3);
    expect(innerInput('validation-name').maxLength).toBe(8);

    expect(
      (host('validation-subscribe') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('validation-subscribe') as HTMLElement & { invalid: boolean })
        .invalid,
    ).toBe(true);
    expect(
      (host('validation-notifications') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('validation-notifications') as HTMLElement & { invalid: boolean })
        .invalid,
    ).toBe(true);
    expect(
      (host('validation-plan') as HTMLElement & { required: boolean; invalid: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('validation-plan') as HTMLElement & { invalid: boolean }).invalid,
    ).toBe(true);
    expect(
      (host('validation-country') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('validation-country') as HTMLElement & { invalid: boolean }).invalid,
    ).toBe(true);

    expect(counterHost('validation-quantity').min).toBe(2);
    expect(counterHost('validation-quantity').max).toBe(6);
    expect(
      (host('validation-quantity') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('validation-start-date') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('validation-start-date') as HTMLElement & { invalid: boolean })
        .invalid,
    ).toBe(true);

    const fill = document.querySelector('[data-testid="validation-fill-name"]');
    if (!(fill instanceof HTMLButtonElement)) {
      throw new Error('missing validation fill button');
    }
    fill.click();
    await waitForControls(appRef, ['validation-name']);
    expect(app.validationForm.name().invalid()).toBe(false);
    expect(name.invalid).toBe(false);
    expect(name.errorMessage).toBe('');
    expect(name.value).toBe('Ada');

    const readonlyToggle = document.querySelector(
      '[data-testid="validation-readonly"]',
    );
    if (!(readonlyToggle instanceof HTMLButtonElement)) {
      throw new Error('missing validation readonly button');
    }
    readonlyToggle.click();
    await waitForControls(appRef, [
      'validation-name',
      'validation-subscribe',
      'validation-notifications',
      'validation-plan',
      'validation-country',
      'validation-quantity',
      'validation-start-date',
    ]);
    expect(name.readonly).toBe(true);
    expect(innerInput('validation-name').readOnly).toBe(true);
    expect(
      (host('validation-subscribe') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('validation-notifications') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('validation-plan') as HTMLElement & { readonly: boolean }).readonly,
    ).toBe(true);
    expect(
      (host('validation-country') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('validation-quantity') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('validation-start-date') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);

    const staticName = host('static-text-input') as HTMLElement & {
      required: boolean;
      readonly: boolean;
      invalid: boolean;
      minlength: number | undefined;
      maxlength: number | undefined;
      pattern: string | undefined;
      errorMessage: string;
    };
    expect(staticName.required).toBe(true);
    expect(staticName.readonly).toBe(true);
    expect(staticName.invalid).toBe(true);
    expect(staticName.minlength).toBe(3);
    expect(staticName.maxlength).toBe(9);
    expect(staticName.pattern).toBe('[A-Z]+');
    expect(staticName.errorMessage).toBe('Static name error');
    expect(host('static-text-input').getAttribute('error-message')).toBe(
      'Static name error',
    );

    const reactiveName = host('reactive-name') as HTMLElement & {
      required: boolean;
      invalid: boolean;
      minlength: number | undefined;
      maxlength: number | undefined;
      pattern: string | undefined;
      errorMessage: string;
    };
    expect(reactiveName.required).toBe(true);
    expect(reactiveName.invalid).toBe(true);
    expect(reactiveName.minlength).toBe(2);
    expect(reactiveName.maxlength).toBe(12);
    expect(reactiveName.pattern).toBe('[A-Za-z]+');
    expect(reactiveName.errorMessage).toBe('Reactive name error');

    const templateName = host('template-name') as HTMLElement & {
      required: boolean;
      minlength: number | undefined;
      errorMessage: string;
    };
    expect(templateName.required).toBe(true);
    expect(templateName.minlength).toBe(2);
    expect(templateName.errorMessage).toBe('Template name error');

    expect(
      (host('reactive-subscribe') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('static-checkbox') as HTMLElement & { required: boolean; invalid: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('static-checkbox') as HTMLElement & { invalid: boolean }).invalid,
    ).toBe(true);
    expect(
      (host('static-checkbox') as HTMLElement & { readonly: boolean }).readonly,
    ).toBe(true);
    expect(
      (host('static-switch') as HTMLElement & { required: boolean }).required,
    ).toBe(true);
    expect(
      (host('static-switch') as HTMLElement & { invalid: boolean }).invalid,
    ).toBe(true);
    expect(
      (host('static-switch') as HTMLElement & { readonly: boolean }).readonly,
    ).toBe(true);
    expect(
      (host('static-required-plan') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(
      (host('static-required-plan') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('static-select') as HTMLElement & { invalid: boolean }).invalid,
    ).toBe(true);
    expect(
      (host('static-select') as HTMLElement & { readonly: boolean }).readonly,
    ).toBe(true);
    expect(counterHost('static-required-counter').min).toBe(1);
    expect(counterHost('static-required-counter').max).toBe(4);
    expect(
      (host('static-required-counter') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(host('static-required-date').getAttribute('min')).toBe('2024-01-01');
    expect(host('static-required-date').getAttribute('max')).toBe('2024-12-31');
    expect(
      (host('static-required-date') as HTMLElement & { required: boolean })
        .required,
    ).toBe(true);
    expect(host('reactive-quantity').getAttribute('min')).toBe('0');
    expect(host('reactive-quantity').getAttribute('max')).toBe('10');
    expect(counterHost('reactive-quantity').min).toBe(0);
    expect(counterHost('reactive-quantity').max).toBe(10);
  });

  test('binds [invalid] on ds-switch and [readonly] on checkbox, switch, radio-group, and select', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, [
      'bound-invalid-switch',
      'bound-readonly-checkbox',
      'bound-readonly-switch',
      'bound-readonly-plan',
      'bound-readonly-select',
    ]);

    expect(
      (host('bound-invalid-switch') as HTMLElement & { invalid: boolean })
        .invalid,
    ).toBe(false);
    expect(innerSwitchButton('bound-invalid-switch').getAttribute('aria-invalid')).toBe(
      'false',
    );

    const invalidToggle = document.querySelector(
      '[data-testid="bound-switch-invalid"]',
    );
    if (!(invalidToggle instanceof HTMLButtonElement)) {
      throw new Error('missing bound switch invalid button');
    }
    invalidToggle.click();
    await waitForControls(appRef, ['bound-invalid-switch']);
    expect(app.boundSwitchInvalid()).toBe(true);
    expect(
      (host('bound-invalid-switch') as HTMLElement & { invalid: boolean })
        .invalid,
    ).toBe(true);
    expect(host('bound-invalid-switch').hasAttribute('invalid')).toBe(true);
    expect(innerSwitchButton('bound-invalid-switch').getAttribute('aria-invalid')).toBe(
      'true',
    );

    expect(
      (host('bound-readonly-checkbox') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(false);
    const readonlyToggle = document.querySelector(
      '[data-testid="bound-controls-readonly"]',
    );
    if (!(readonlyToggle instanceof HTMLButtonElement)) {
      throw new Error('missing bound controls readonly button');
    }
    readonlyToggle.click();
    await waitForControls(appRef, [
      'bound-readonly-checkbox',
      'bound-readonly-switch',
      'bound-readonly-plan',
      'bound-readonly-select',
    ]);
    expect(app.boundControlsReadonly()).toBe(true);
    expect(
      (host('bound-readonly-checkbox') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('bound-readonly-switch') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('bound-readonly-plan') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(
      (host('bound-readonly-select') as HTMLElement & { readonly: boolean })
        .readonly,
    ).toBe(true);
    expect(innerInput('bound-readonly-checkbox').disabled).toBe(false);
    expect(innerSwitchButton('bound-readonly-switch').disabled).toBe(false);
    expect(selectTrigger('bound-readonly-select').disabled).toBe(false);
    expect(
      innerInput('bound-readonly-checkbox').getAttribute('aria-readonly'),
    ).toBe('true');
    expect(
      innerSwitchButton('bound-readonly-switch').getAttribute('aria-readonly'),
    ).toBe('true');
    expect(
      host('bound-readonly-plan')
        .shadowRoot?.querySelector('[part="group"]')
        ?.getAttribute('aria-readonly'),
    ).toBe('true');
    expect(selectTrigger('bound-readonly-select').getAttribute('aria-readonly')).toBe(
      'true',
    );

    expect(checkboxHost('bound-readonly-checkbox').checked).toBe(true);
    expect(switchHost('bound-readonly-switch').checked).toBe(true);
    await toggleCheckbox(appRef, 'bound-readonly-checkbox');
    expect(checkboxHost('bound-readonly-checkbox').checked).toBe(true);
    expect(innerInput('bound-readonly-checkbox').checked).toBe(true);
    await toggleSwitch(appRef, 'bound-readonly-switch');
    expect(switchHost('bound-readonly-switch').checked).toBe(true);
    expect(innerSwitchButton('bound-readonly-switch').getAttribute('aria-checked')).toBe(
      'true',
    );
    await clickRadio(appRef, 'bound-readonly-plan', 'pro');
    expect(valueHost('bound-readonly-plan').value).toBe('starter');
    selectTrigger('bound-readonly-select').click();
    await appRef.whenStable();
    expect(
      (host('bound-readonly-select') as HTMLElement & { open: boolean }).open,
    ).toBe(false);
    expect(valueHost('bound-readonly-select').value).toBe('apple');
  });

  test('ds-switch reads, writes, toggles, disables, and resets across form APIs', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const switches = [
      'signal-notifications',
      'reactive-notifications',
      'template-notifications',
    ];

    expect(host('label-start-switch').getAttribute('label-position')).toBe(
      'start',
    );

    const changes: boolean[] = [];
    host('signal-notifications').addEventListener('ds-change', (event) => {
      changes.push(
        (event as CustomEvent<{ checked: boolean }>).detail.checked,
      );
    });

    await toggleSwitch(appRef, 'signal-notifications');
    await toggleSwitchWithKey(appRef, 'reactive-notifications', ' ');
    await toggleSwitchWithKey(appRef, 'template-notifications', '{Enter}');

    expect(changes).toEqual([true]);
    expect(app.signalModel().notifications).toBe(true);
    expect(app.reactiveForm.controls.notifications.value).toBe(true);
    expect(app.templateModel.notifications).toBe(true);
    expect(switchHost('signal-notifications').checked).toBe(true);
    expect(switchHost('reactive-notifications').checked).toBe(true);
    expect(switchHost('template-notifications').checked).toBe(true);
    expectSwitchDisabled(switches, false);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(true);
    await waitForControls(appRef, switches);
    expectSwitchDisabled(switches, true);

    await toggleSwitch(appRef, 'signal-notifications');
    expect(app.signalModel().notifications).toBe(true);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(false);
    await waitForControls(appRef, switches);
    expectSwitchDisabled(switches, false);

    app.resetSignal();
    app.reactiveForm.reset(emptyModel);
    const reset = document.querySelector('[data-testid="template-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing template reset button');
    }
    reset.click();
    await waitForControls(appRef, switches);
    expect(app.signalModel().notifications).toBe(false);
    expect(app.reactiveForm.controls.notifications.value).toBe(false);
    expect(app.templateModel.notifications).toBe(false);
    expect(switchHost('signal-notifications').checked).toBe(false);
    expect(switchHost('reactive-notifications').checked).toBe(false);
    expect(switchHost('template-notifications').checked).toBe(false);
    expect(host('label-start-switch').getAttribute('label-position')).toBe(
      'start',
    );
  });

  test('ds-radio-group reads, writes, arrows, disables, and resets across form APIs', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const groups = ['signal-plan', 'reactive-plan', 'template-plan'];

    expect(host('signal-plan').getAttribute('orientation')).toBe('horizontal');
    expect(
      (host('static-radio-a') as HTMLElement & { value: string }).value,
    ).toBe('a');
    expect(host('static-radio-a').getAttribute('value')).toBe('a');
    expect(
      (host('bound-radio-b') as HTMLElement & { value: string }).value,
    ).toBe('b');

    const changes: string[] = [];
    host('signal-plan').addEventListener('ds-change', (event) => {
      changes.push((event as CustomEvent<{ value: string }>).detail.value);
    });

    await clickRadio(appRef, 'signal-plan', 'pro');
    await selectRadioWithArrow(appRef, 'reactive-plan');
    await clickRadio(appRef, 'template-plan', 'team');

    expect(changes).toEqual(['pro']);
    expect(app.signalModel().plan).toBe('pro');
    expect(app.reactiveForm.controls.plan.value).toBe('pro');
    expect(app.templateModel.plan).toBe('team');
    expect(valueHost('signal-plan').value).toBe('pro');
    expect(valueHost('reactive-plan').value).toBe('pro');
    expect(valueHost('template-plan').value).toBe('team');
    expectRadioGroupDisabled(groups, false);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(true);
    await waitForControls(appRef, groups);
    expectRadioGroupDisabled(groups, true);

    await clickRadio(appRef, 'signal-plan', 'team');
    expect(app.signalModel().plan).toBe('pro');

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(false);
    await waitForControls(appRef, groups);
    expectRadioGroupDisabled(groups, false);

    app.resetSignal();
    app.reactiveForm.reset(emptyModel);
    const reset = document.querySelector('[data-testid="template-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing template reset button');
    }
    reset.click();
    await waitForControls(appRef, groups);
    expect(app.signalModel().plan).toBe('');
    expect(app.reactiveForm.controls.plan.value).toBe('');
    expect(app.templateModel.plan).toBe('');
    expect(valueHost('signal-plan').value).toBe('');
    expect(valueHost('reactive-plan').value).toBe('');
    expect(valueHost('template-plan').value).toBe('');
    expect(host('signal-plan').getAttribute('orientation')).toBe('horizontal');
  });

  test('ds-select reads, writes, opens, disables, and resets across form APIs', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const selects = ['signal-country', 'reactive-country', 'template-country'];

    expect(
      (host('static-option') as HTMLElement & { value: string }).value,
    ).toBe('static');
    expect(app.asyncCountryModel().country).toBe('us');
    expect(valueHost('async-country').value).toBe('us');

    await chooseSelectOption(appRef, 'signal-country', 'us');
    expect(app.selectOpenCount()).toBeGreaterThan(0);
    expect(app.selectCloseCount()).toBeGreaterThan(0);
    expect(app.selectChangeCount()).toBe(1);
    await chooseSelectOptionWithKeyboard(appRef, 'reactive-country');
    await chooseSelectOption(appRef, 'template-country', 'mx');

    expect(app.signalModel().country).toBe('us');
    expect(app.reactiveForm.controls.country.value).toBe('us');
    expect(app.templateModel.country).toBe('mx');
    expect(valueHost('signal-country').value).toBe('us');
    expect(valueHost('template-country').value).toBe('mx');
    expectSelectDisabled(selects, false);

    const load = document.querySelector('[data-testid="load-async-options"]');
    if (!(load instanceof HTMLButtonElement)) {
      throw new Error('missing async options button');
    }
    load.click();
    await expect
      .poll(() => app.asyncCountryOptions().length)
      .toBe(app.countryOptions.length);
    await waitForControls(appRef, ['async-country']);
    expect(app.asyncCountryModel().country).toBe('us');
    expect(valueHost('async-country').value).toBe('us');
    expect(
      queryOptions('async-country').some(
        (option) =>
          (option as HTMLElement & { value: string; selected: boolean })
            .value === 'us' &&
          (option as HTMLElement & { selected: boolean }).selected,
      ),
    ).toBe(true);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(true);
    await waitForControls(appRef, selects);
    expectSelectDisabled(selects, true);

    selectTrigger('signal-country').click();
    await appRef.whenStable();
    expect(app.signalModel().country).toBe('us');

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(false);
    await waitForControls(appRef, selects);
    expectSelectDisabled(selects, false);

    app.resetSignal();
    app.reactiveForm.reset(emptyModel);
    const reset = document.querySelector('[data-testid="template-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing template reset button');
    }
    reset.click();
    await waitForControls(appRef, selects);
    expect(app.signalModel().country).toBe('');
    expect(app.reactiveForm.controls.country.value).toBe('');
    expect(app.templateModel.country).toBe('');
    expect(valueHost('signal-country').value).toBe('');
    expect(valueHost('reactive-country').value).toBe('');
    expect(valueHost('template-country').value).toBe('');
  });

  test('grouped ds-select and DsMultiSelectDirective sync Signal Forms values', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, ['grouped-produce', 'signal-toppings']);

    expect(document.querySelector('ds-option-group')).toBeTruthy();
    await chooseSelectOption(appRef, 'grouped-produce', 'lemon');
    expect(app.groupedProduceModel().produce).toBe('lemon');
    expect(valueHost('grouped-produce').value).toBe('lemon');

    const kiwi = queryOptions('grouped-produce').find(
      (option) => (option as HTMLElement & { value: string }).value === 'kiwi',
    );
    selectTrigger('grouped-produce').click();
    await appRef.whenStable();
    await waitForHostUpdate('grouped-produce');
    kiwi?.click();
    await appRef.whenStable();
    expect(app.groupedProduceModel().produce).toBe('lemon');

    const toppings = host('signal-toppings') as HTMLElement & {
      values: string[];
      multiple: boolean;
      open: boolean;
    };
    expect(toppings.multiple).toBe(true);
    selectTrigger('signal-toppings').click();
    await appRef.whenStable();
    await waitForHostUpdate('signal-toppings');
    const cheese = queryOptions('signal-toppings').find(
      (option) => (option as HTMLElement & { value: string }).value === 'cheese',
    );
    const olives = queryOptions('signal-toppings').find(
      (option) => (option as HTMLElement & { value: string }).value === 'olives',
    );
    cheese?.click();
    await appRef.whenStable();
    await waitForHostUpdate('signal-toppings');
    olives?.click();
    await appRef.whenStable();
    await waitForHostUpdate('signal-toppings');
    expect(toppings.open).toBe(true);
    expect(toppings.values).toEqual(['cheese', 'olives']);
    expect(app.toppingsModel().toppings).toEqual(['cheese', 'olives']);
    expect((await axe.run(host('grouped-produce'))).violations).toEqual([]);
    expect((await axe.run(host('signal-toppings'))).violations).toEqual([]);
  });

  test('ds-counter reads, writes, steps, disables, and resets across form APIs', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const counters = [
      'signal-quantity',
      'reactive-quantity',
      'template-quantity',
    ];

    expect(host('signal-quantity').getAttribute('step')).toBe('1');
    expect(host('reactive-quantity').getAttribute('min')).toBe('0');
    expect(host('reactive-quantity').getAttribute('max')).toBe('10');
    expect(host('reactive-quantity').getAttribute('step')).toBe('1');
    expect(host('template-quantity').getAttribute('min')).toBe('0');
    expect(host('template-quantity').getAttribute('max')).toBe('10');
    expect(host('template-quantity').getAttribute('step')).toBe('1');
    expect(counterHost('static-counter').min).toBe(2);
    expect(counterHost('static-counter').max).toBe(8);
    expect(counterHost('static-counter').step).toBe(2);
    expect(host('static-counter').getAttribute('min')).toBe('2');
    expect(host('static-counter').getAttribute('max')).toBe('8');
    expect(host('static-counter').getAttribute('step')).toBe('2');

    const changes: number[] = [];
    host('signal-quantity').addEventListener('ds-change', (event) => {
      changes.push((event as CustomEvent<{ value: number }>).detail.value);
    });

    await clickCounter(appRef, 'signal-quantity', 'increment');
    await clickCounter(appRef, 'signal-quantity', 'increment');
    await clickCounter(appRef, 'signal-quantity', 'decrement');
    await stepCounterWithKey(appRef, 'reactive-quantity', '{ArrowUp}');
    await stepCounterWithKey(appRef, 'reactive-quantity', '{ArrowUp}');
    await stepCounterWithKey(appRef, 'template-quantity', '{ArrowUp}');
    await clickCounter(appRef, 'template-quantity', 'increment');

    expect(changes).toEqual([1, 2, 1]);
    expect(app.signalModel().quantity).toBe(1);
    expect(app.reactiveForm.controls.quantity.value).toBe(2);
    expect(app.templateModel.quantity).toBe(2);
    expect(counterHost('signal-quantity').value).toBe(1);
    expect(counterHost('reactive-quantity').value).toBe(2);
    expect(counterHost('template-quantity').value).toBe(2);
    expect(Number.isNaN(counterHost('signal-quantity').value)).toBe(false);
    expectCounterDisabled(counters, false);

    app.reactiveForm.controls.quantity.setValue(10);
    await waitForControls(appRef, ['reactive-quantity']);
    expect(counterHost('reactive-quantity').value).toBe(10);
    expect(
      counterPart<HTMLButtonElement>('reactive-quantity', 'increment').disabled,
    ).toBe(true);
    await clickCounter(appRef, 'reactive-quantity', 'increment');
    expect(app.reactiveForm.controls.quantity.value).toBe(10);
    expect(counterHost('reactive-quantity').value).toBe(10);

    app.reactiveForm.controls.quantity.setValue(0);
    await waitForControls(appRef, ['reactive-quantity']);
    expect(counterHost('reactive-quantity').value).toBe(0);
    expect(
      counterPart<HTMLButtonElement>('reactive-quantity', 'decrement').disabled,
    ).toBe(true);
    await clickCounter(appRef, 'reactive-quantity', 'decrement');
    expect(app.reactiveForm.controls.quantity.value).toBe(0);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(true);
    await waitForControls(appRef, counters);
    expectCounterDisabled(counters, true);

    await clickCounter(appRef, 'signal-quantity', 'decrement');
    expect(app.signalModel().quantity).toBe(1);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(false);
    await waitForControls(appRef, counters);
    expect(counterHost('signal-quantity').disabled).toBe(false);
    expect(host('signal-quantity').hasAttribute('disabled')).toBe(false);
    expect(
      counterPart<HTMLElement>('signal-quantity', 'value').getAttribute(
        'aria-disabled',
      ),
    ).toBe('false');
    expect(
      counterPart<HTMLButtonElement>('signal-quantity', 'decrement').disabled,
    ).toBe(false);

    app.resetSignal();
    app.reactiveForm.reset(emptyModel);
    const reset = document.querySelector('[data-testid="template-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing template reset button');
    }
    reset.click();
    await waitForControls(appRef, counters);
    expect(app.signalModel().quantity).toBe(0);
    expect(app.reactiveForm.controls.quantity.value).toBe(0);
    expect(app.templateModel.quantity).toBe(0);
    expect(counterHost('signal-quantity').value).toBe(0);
    expect(counterHost('reactive-quantity').value).toBe(0);
    expect(counterHost('template-quantity').value).toBe(0);

    app.reactiveForm.controls.quantity.setValue(4);
    await waitForControls(appRef, ['reactive-quantity']);
    expect(counterHost('reactive-quantity').value).toBe(4);
    app.reactiveForm.controls.quantity.reset(null);
    await waitForControls(appRef, ['reactive-quantity']);
    expect(app.reactiveForm.controls.quantity.value).toBeNull();
    expect(counterHost('reactive-quantity').value).toBe(
      counterHost('reactive-quantity').min,
    );
    expect(Number.isNaN(counterHost('reactive-quantity').value)).toBe(false);
    expect(String(counterHost('reactive-quantity').value)).not.toBe('NaN');
    expect(
      counterPart<HTMLElement>('reactive-quantity', 'value').textContent?.trim(),
    ).not.toBe('NaN');
  });

  test('ds-date-picker reads, writes, opens, disables, and resets across form APIs', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const pickers = [
      'signal-start-date',
      'reactive-start-date',
      'template-start-date',
      'signal-date-range',
      'reactive-date-range',
      'template-date-range',
    ];

    expect(host('signal-date-range').getAttribute('mode')).toBe('range');
    expect(host('static-date-picker').getAttribute('mode')).toBe('range');
    expect(host('static-date-picker').getAttribute('first-day-of-week')).toBe(
      '1',
    );
    expect(datePickerHost('static-date-picker').mode).toBe('range');

    await typeDateValue(appRef, 'signal-start-date', '2024-03-15');
    expect(app.dateChangeCount()).toBe(1);
    await pickDate(appRef, 'signal-start-date', '2024-03-20');
    expect(app.dateOpenCount()).toBeGreaterThan(0);
    expect(app.dateCloseCount()).toBeGreaterThan(0);
    expect(app.dateChangeCount()).toBe(2);
    expect(app.signalModel().startDate).toBe('2024-03-20');
    expect(datePickerHost('signal-start-date').value).toBe('2024-03-20');

    await typeDateValue(appRef, 'reactive-start-date', '2024-04-02');
    expect(app.reactiveForm.controls.startDate.value).toBe('2024-04-02');
    expect(datePickerHost('reactive-start-date').value).toBe('2024-04-02');

    await typeDateValue(appRef, 'template-start-date', '2024-05-09');
    expect(app.templateModel.startDate).toBe('2024-05-09');
    expect(datePickerHost('template-start-date').value).toBe('2024-05-09');

    await typeDateValue(
      appRef,
      'signal-date-range',
      '2024-03-01/2024-03-05',
    );
    expect(app.signalModel().dateRange).toBe('2024-03-01/2024-03-05');
    expect(datePickerHost('signal-date-range').startValue).toBe('2024-03-01');
    expect(datePickerHost('signal-date-range').endValue).toBe('2024-03-05');

    await pickRange(appRef, 'signal-date-range', '2024-03-10', '2024-03-20');
    expect(app.signalModel().dateRange).toBe('2024-03-10/2024-03-20');
    expect(datePickerHost('signal-date-range').startValue).toBe('2024-03-10');
    expect(datePickerHost('signal-date-range').endValue).toBe('2024-03-20');

    await typeDateValue(
      appRef,
      'reactive-date-range',
      '2024-06-01/2024-06-08',
    );
    expect(app.reactiveForm.controls.dateRange.value).toBe(
      '2024-06-01/2024-06-08',
    );
    expect(datePickerHost('reactive-date-range').startValue).toBe('2024-06-01');
    expect(datePickerHost('reactive-date-range').endValue).toBe('2024-06-08');

    await typeDateValue(
      appRef,
      'template-date-range',
      '2024-07-04/2024-07-10',
    );
    expect(app.templateModel.dateRange).toBe('2024-07-04/2024-07-10');
    expect(datePickerHost('template-date-range').startValue).toBe('2024-07-04');
    expect(datePickerHost('template-date-range').endValue).toBe('2024-07-10');

    await clearDateValue(appRef, 'signal-start-date');
    expect(app.signalModel().startDate).toBe('');
    expect(datePickerHost('signal-start-date').value).toBe('');
    await clearDateValue(appRef, 'signal-date-range');
    expect(app.signalModel().dateRange).toBe('');
    expect(datePickerHost('signal-date-range').startValue).toBe('');
    expect(datePickerHost('signal-date-range').endValue).toBe('');

    app.signalForm.startDate().value.set('2024-08-12');
    app.signalForm.dateRange().value.set('2024-08-01/2024-08-04');
    app.reactiveForm.controls.startDate.setValue('2024-09-01');
    app.reactiveForm.controls.dateRange.setValue('2024-09-02/2024-09-06');
    await typeDateValue(appRef, 'template-start-date', '2024-10-10');
    await typeDateValue(
      appRef,
      'template-date-range',
      '2024-10-11/2024-10-15',
    );
    await waitForControls(appRef, pickers);
    expect(datePickerHost('signal-start-date').value).toBe('2024-08-12');
    expect(datePickerHost('signal-date-range').startValue).toBe('2024-08-01');
    expect(datePickerHost('signal-date-range').endValue).toBe('2024-08-04');
    expect(datePickerHost('reactive-start-date').value).toBe('2024-09-01');
    expect(datePickerHost('reactive-date-range').startValue).toBe('2024-09-02');
    expect(datePickerHost('reactive-date-range').endValue).toBe('2024-09-06');
    expect(datePickerHost('template-start-date').value).toBe('2024-10-10');
    expect(datePickerHost('template-date-range').startValue).toBe('2024-10-11');
    expect(datePickerHost('template-date-range').endValue).toBe('2024-10-15');

    expectDatePickerDisabled(pickers, false);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(true);
    await waitForControls(appRef, pickers);
    expectDatePickerDisabled(pickers, true);

    dateToggle('signal-start-date').click();
    await appRef.whenStable();
    expect(app.signalModel().startDate).toBe('2024-08-12');
    expect(datePickerHost('signal-start-date').open).toBe(false);

    app.toggleSignalDisabled();
    app.toggleReactiveDisabled();
    app.templateDisabled.set(false);
    await waitForControls(appRef, pickers);
    expectDatePickerDisabled(pickers, false);

    app.resetSignal();
    app.reactiveForm.reset(emptyModel);
    const reset = document.querySelector('[data-testid="template-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing template reset button');
    }
    reset.click();
    await waitForControls(appRef, pickers);
    expect(app.signalModel().startDate).toBe('');
    expect(app.signalModel().dateRange).toBe('');
    expect(app.reactiveForm.controls.startDate.value).toBe('');
    expect(app.reactiveForm.controls.dateRange.value).toBe('');
    expect(app.templateModel.startDate).toBe('');
    expect(app.templateModel.dateRange).toBe('');
    expect(datePickerHost('signal-start-date').value).toBe('');
    expect(datePickerHost('reactive-start-date').value).toBe('');
    expect(datePickerHost('template-start-date').value).toBe('');
    expect(datePickerHost('signal-date-range').startValue).toBe('');
    expect(datePickerHost('signal-date-range').endValue).toBe('');
    expect(datePickerHost('reactive-date-range').startValue).toBe('');
    expect(datePickerHost('reactive-date-range').endValue).toBe('');
    expect(datePickerHost('template-date-range').startValue).toBe('');
    expect(datePickerHost('template-date-range').endValue).toBe('');
  });

  test('ds-pagination syncs [(page)] from Angular signals and user clicks', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, [
      'bound-pagination',
      'disabled-pagination',
      'static-pagination',
      'static-items-pagination',
    ]);

    expect(app.paginationPage()).toBe(2);
    expect(paginationHost('bound-pagination').page).toBe(2);
    expect(paginationHost('bound-pagination').totalPages).toBe(6);
    expect(paginationHost('bound-pagination').showEdges).toBe(true);
    expect(Number.isNaN(paginationHost('bound-pagination').page)).toBe(false);
    expect(Number.isNaN(paginationHost('bound-pagination').totalPages)).toBe(
      false,
    );

    const setPage = document.querySelector(
      '[data-testid="bound-pagination-set"]',
    );
    if (!(setPage instanceof HTMLButtonElement)) {
      throw new Error('missing bound pagination set button');
    }
    setPage.click();
    await waitForControls(appRef, ['bound-pagination']);
    expect(app.paginationPage()).toBe(4);
    expect(paginationHost('bound-pagination').page).toBe(4);
    expect(
      host('bound-pagination')
        .shadowRoot?.querySelector('[aria-current="page"]')
        ?.textContent?.trim(),
    ).toBe('4');

    await clickPagination(appRef, 'bound-pagination', 'next');
    expect(app.paginationPage()).toBe(5);
    expect(paginationHost('bound-pagination').page).toBe(5);
    expect(app.paginationDetailPage()).toBe(5);
    expect(app.paginationDetailPrevious()).toBe(4);

    const pageThree = host('bound-pagination').shadowRoot?.querySelector(
      '[data-pagination="page"][data-page="3"]',
    );
    if (!(pageThree instanceof HTMLButtonElement)) {
      throw new Error('missing page 3 button');
    }
    pageThree.click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-pagination');
    expect(app.paginationPage()).toBe(3);
    expect(paginationHost('bound-pagination').page).toBe(3);
    expect(app.paginationDetailPage()).toBe(3);
    expect(app.paginationDetailPrevious()).toBe(5);

    expect(paginationHost('static-pagination').page).toBe(3);
    expect(paginationHost('static-pagination').totalPages).toBe(8);
    expect(paginationHost('static-pagination').siblingCount).toBe(2);
    expect(paginationHost('static-pagination').boundaryCount).toBe(2);
    expect(paginationHost('static-pagination').showEdges).toBe(true);
    expect(paginationHost('static-pagination').compact).toBe(true);
    expect(paginationHost('static-pagination').label).toBe('Static pages');
    expect(host('static-pagination').getAttribute('total-pages')).toBe('8');
    expect(host('static-pagination').getAttribute('label')).toBe('Static pages');
    expect(Number.isNaN(paginationHost('static-pagination').totalPages)).toBe(
      false,
    );
    expect(Number.isNaN(paginationHost('static-pagination').page)).toBe(false);

    expect(paginationHost('static-items-pagination').page).toBe(2);
    expect(paginationHost('static-items-pagination').totalItems).toBe(80);
    expect(paginationHost('static-items-pagination').pageSize).toBe(20);
    expect(Number.isNaN(paginationHost('static-items-pagination').totalItems)).toBe(
      false,
    );

    const disabledEvents: number[] = [];
    host('disabled-pagination').addEventListener('ds-page-change', (event) => {
      disabledEvents.push(
        (event as CustomEvent<{ page: number }>).detail.page,
      );
    });
    expect(paginationHost('disabled-pagination').disabled).toBe(true);
    expect(paginationHost('disabled-pagination').page).toBe(2);
    expect(paginationControl('disabled-pagination', 'next').disabled).toBe(true);
    await clickPagination(appRef, 'disabled-pagination', 'next');
    expect(disabledEvents).toEqual([]);
    expect(app.disabledPaginationPage()).toBe(2);
    expect(paginationHost('disabled-pagination').page).toBe(2);

    const disableToggle = document.querySelector(
      '[data-testid="pagination-disable"]',
    );
    if (!(disableToggle instanceof HTMLButtonElement)) {
      throw new Error('missing pagination disable button');
    }
    disableToggle.click();
    await waitForControls(appRef, ['disabled-pagination']);
    expect(app.paginationDisabled()).toBe(false);
    expect(paginationHost('disabled-pagination').disabled).toBe(false);
    expect(paginationControl('disabled-pagination', 'next').disabled).toBe(
      false,
    );

    await clickPagination(appRef, 'disabled-pagination', 'next');
    expect(disabledEvents).toEqual([3]);
    expect(app.disabledPaginationPage()).toBe(3);
    expect(paginationHost('disabled-pagination').page).toBe(3);
  });

  test('ds-calendar binds values, events, months, range limits, and blackout dates', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForCalendar(appRef, [
      'bound-calendar',
      'range-calendar',
      'static-calendar',
    ]);

    expect(calendarHost('bound-calendar').value).toBe('2024-03-15');
    expect(calendarHost('bound-calendar').months).toBe(2);
    expect(calendarGrids('bound-calendar')).toHaveLength(2);
    expect(calendarDay('bound-calendar', '2024-04-02')).toBeTruthy();

    calendarDay('bound-calendar', '2024-03-20').click();
    await appRef.whenStable();
    await waitForCalendarHost('bound-calendar');
    expect(app.calendarValue()).toBe('2024-03-20');
    expect(calendarHost('bound-calendar').value).toBe('2024-03-20');
    expect(app.calendarChangeCount()).toBe(1);

    const next = host('bound-calendar').shadowRoot?.querySelector(
      '[aria-label="Next month"]',
    );
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('missing next month button');
    }
    next.click();
    await appRef.whenStable();
    await waitForCalendarHost('bound-calendar');
    expect(app.calendarMonth()).toBe(4);
    expect(calendarDay('bound-calendar', '2024-04-10')).toBeTruthy();

    expect(calendarHost('range-calendar').minDays).toBe(2);
    expect(calendarHost('range-calendar').maxDays).toBe(5);
    expect(calendarHost('range-calendar').disabledDates).toEqual(['2024-03-12']);
    expect(
      calendarDay('range-calendar', '2024-03-12').getAttribute('aria-disabled'),
    ).toBe('true');

    calendarDay('range-calendar', '2024-03-10').click();
    await waitForCalendarHost('range-calendar');
    expect(
      calendarDay('range-calendar', '2024-03-10').getAttribute('aria-disabled'),
    ).toBe('true');
    expect(
      calendarDay('range-calendar', '2024-03-16').getAttribute('aria-disabled'),
    ).toBe('true');
    calendarDay('range-calendar', '2024-03-12').click();
    await waitForCalendarHost('range-calendar');
    expect(calendarHost('range-calendar').endValue).toBe('2024-03-14');
    calendarDay('range-calendar', '2024-03-14').click();
    await appRef.whenStable();
    await waitForCalendarHost('range-calendar');
    expect(app.calendarStart()).toBe('2024-03-10');
    expect(app.calendarEnd()).toBe('2024-03-14');
    expect(
      calendarDay('range-calendar', '2024-03-12').classList.contains(
        'is-in-range',
      ),
    ).toBe(true);
    expect(
      calendarDay('range-calendar', '2024-03-12').getAttribute('aria-disabled'),
    ).toBe('true');

    expect(calendarHost('static-calendar').value).toBe('2024-03-15');
    expect(calendarHost('static-calendar').months).toBe(2);
    expect(calendarHost('static-calendar').min).toBe('2024-03-01');
    expect(calendarHost('static-calendar').max).toBe('2024-03-31');
    expect(calendarHost('static-calendar').firstDayOfWeek).toBe(1);
    expect(host('static-calendar').getAttribute('months')).toBe('2');
    expect(host('static-calendar').getAttribute('value')).toBe('2024-03-15');
  });

  test('ds-calendar supports slotted days and ng-template day views without leaks', async () => {
    CalendarDayProbe.reset();
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForCalendar(appRef, [
      'slot-calendar',
      'template-calendar',
      'probe-calendar',
      'render-day-calendar',
    ]);
    await flushDayViewCleanup();

    const slotted = calendarDay('slot-calendar', '2024-03-15').querySelector(
      'slot',
    );
    expect(slotted?.getAttribute('name')).toBe('day-2024-03-15');
    expect(
      host('slot-calendar').querySelector('[data-testid="slot-day-content"]')
        ?.textContent,
    ).toBe('Hold');
    expect(calendarHost('slot-calendar').renderDay).toBeUndefined();

    expect(
      calendarDay('template-calendar', '2024-03-15').textContent,
    ).toContain('S15');
    expect(
      calendarDay('template-calendar', '2024-03-16').querySelector(
        '.custom-day',
      )?.textContent,
    ).toBe('16');
    expect(calendarDay('render-day-calendar', '2024-03-15').textContent).toContain(
      'R15',
    );

    calendarDay('template-calendar', '2024-03-20').click();
    await appRef.whenStable();
    await waitForCalendarHost('template-calendar');
    expect(app.templateCalendarValue()).toBe('2024-03-20');
    expect(
      calendarDay('template-calendar', '2024-03-20').textContent,
    ).toContain('S20');

    const focused = calendarDay('template-calendar', '2024-03-20');
    focused.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitForCalendarHost('template-calendar');
    await userEvent.keyboard('{Enter}');
    await appRef.whenStable();
    await waitForCalendarHost('template-calendar');
    expect(app.templateCalendarValue()).toBe('2024-03-21');

    const visibleBefore = visibleCustomDays('template-calendar');
    expect(visibleBefore).toBeGreaterThan(0);
    expect(CalendarDayProbe.live()).toBe(
      visibleCustomDays('template-calendar') +
        visibleCustomDays('probe-calendar'),
    );

    const next = host('template-calendar').shadowRoot?.querySelector(
      '[aria-label="Next month"]',
    );
    if (!(next instanceof HTMLButtonElement)) {
      throw new Error('missing template calendar next month button');
    }
    next.click();
    await appRef.whenStable();
    await waitForCalendarHost('template-calendar');
    await flushDayViewCleanup();
    expect(calendarDay('template-calendar', '2024-04-10')).toBeTruthy();
    expect(
      host('template-calendar').shadowRoot?.querySelector(
        '[part="day"][data-iso="2024-02-25"]',
      ),
    ).toBeNull();
    expect(CalendarDayProbe.destroyed).toBeGreaterThan(0);
    expect(CalendarDayProbe.live()).toBe(
      visibleCustomDays('template-calendar') +
        visibleCustomDays('probe-calendar'),
    );

    const toggle = document.querySelector(
      '[data-testid="probe-calendar-toggle"]',
    );
    if (!(toggle instanceof HTMLButtonElement)) {
      throw new Error('missing probe calendar toggle');
    }
    toggle.click();
    await appRef.whenStable();
    await flushDayViewCleanup();
    expect(document.querySelector('[data-testid="probe-calendar"]')).toBeNull();
    expect(CalendarDayProbe.live()).toBe(visibleCustomDays('template-calendar'));

    appRef.destroy();
    appRef = undefined;
    await flushDayViewCleanup();
    expect(CalendarDayProbe.live()).toBe(0);
    expect(CalendarDayProbe.destroyed).toBe(CalendarDayProbe.created);
  });

  test('DsDatePickerDirective forwards calendar inputs and keeps Signal Forms intact', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, [
      'forwarded-date-picker',
      'template-date-picker',
      'render-day-date-picker',
      'static-months-date-picker',
      'signal-start-date',
    ]);

    expect(datePickerHost('forwarded-date-picker').months).toBe(2);
    expect(datePickerHost('forwarded-date-picker').minDays).toBe(2);
    expect(datePickerHost('forwarded-date-picker').maxDays).toBe(6);
    expect(datePickerHost('forwarded-date-picker').disabledDates).toEqual([
      '2024-03-12',
    ]);
    expect(datePickerHost('static-months-date-picker').months).toBe(2);
    expect(datePickerHost('static-months-date-picker').minDays).toBe(2);
    expect(host('static-months-date-picker').getAttribute('months')).toBe('2');
    expect(host('static-months-date-picker').getAttribute('caption-layout')).toBe(
      'dropdown',
    );
    expect(host('static-months-date-picker').hasAttribute('clearable')).toBe(true);
    expect(host('static-months-date-picker').getAttribute('clear-label')).toBe(
      'Clear trip',
    );
    expect(host('static-required-date').getAttribute('min')).toBe('2024-01-01');
    expect(host('static-required-date').getAttribute('max')).toBe('2024-12-31');

    await typeDateValue(appRef, 'forwarded-date-picker', '2024-03-10/2024-03-14');
    expect(app.forwardedDateModel().trip).toBe('2024-03-10/2024-03-14');

    await openDatePicker(appRef, 'forwarded-date-picker');
    expect(pickerCalendarGrids('forwarded-date-picker')).toHaveLength(2);
    expect(
      dateDay('forwarded-date-picker', '2024-03-12').getAttribute(
        'aria-disabled',
      ),
    ).toBe('true');
    const pickerSlot = dateDay(
      'forwarded-date-picker',
      '2024-03-18',
    ).querySelector('slot');
    expect(pickerSlot?.getAttribute('name')).toBe('day-2024-03-18');
    expect(
      pickerSlot
        ?.assignedNodes({ flatten: true })
        .map((node) => node.textContent)
        .join(''),
    ).toContain('Hold');
    expect(
      host('forwarded-date-picker').querySelector(
        '[data-testid="picker-slot-day"]',
      )?.textContent,
    ).toBe('Hold');

    await openDatePicker(appRef, 'template-date-picker');
    expect(
      dateDay('template-date-picker', '2024-03-15').querySelector(
        '.picker-custom-day',
      )?.textContent,
    ).toBe('15');
    dateDay('template-date-picker', '2024-03-21').click();
    await appRef.whenStable();
    await waitForHostUpdate('template-date-picker');
    expect(app.templateDateModel().stay).toBe('2024-03-21');
    expect(datePickerHost('template-date-picker').value).toBe('2024-03-21');

    await openDatePicker(appRef, 'render-day-date-picker');
    expect(
      dateDay('render-day-date-picker', '2024-03-15').textContent,
    ).toContain('R15');
  });

  test('clears, parses locale dates, and navigates caption dropdowns from Angular', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, [
      'clearable-date-picker',
      'locale-date-picker',
      'dropdown-date-picker',
      'static-months-date-picker',
    ]);
    await waitForCalendar(appRef, ['dropdown-calendar', 'bound-dropdown-calendar']);

    expect(dateInput('clearable-date-picker').value).toBe('03/15/2024');
    const clear = host('clearable-date-picker').shadowRoot?.querySelector(
      '[part="clear"]',
    );
    if (!(clear instanceof HTMLButtonElement)) {
      throw new Error('missing Angular clear button');
    }
    expect(clear.getAttribute('aria-label')).toBe('Reset stay');
    clear.click();
    await appRef.whenStable();
    await waitForHostUpdate('clearable-date-picker');
    expect(app.clearableDateModel().stay).toBe('');
    expect(datePickerHost('clearable-date-picker').value).toBe('');
    expect(dateInput('clearable-date-picker').value).toBe('');

    await typeDateValue(appRef, 'locale-date-picker', '15.03.2024');
    expect(app.localeDateModel().stay).toBe('2024-03-15');
    expect(datePickerHost('locale-date-picker').value).toBe('2024-03-15');
    expect(dateInput('locale-date-picker').value).toBe('15.03.2024');

    await typeDateValue(appRef, 'locale-date-picker', '2024-04-02');
    expect(app.localeDateModel().stay).toBe('2024-04-02');
    expect(dateInput('locale-date-picker').value).toBe('02.04.2024');

    const month = host('dropdown-calendar').shadowRoot?.querySelector(
      '[part="month-select"]',
    );
    const year = host('dropdown-calendar').shadowRoot?.querySelector(
      '[part="year-select"]',
    );
    if (!(month instanceof HTMLSelectElement) || !(year instanceof HTMLSelectElement)) {
      throw new Error('missing Angular calendar dropdowns');
    }
    expect(month.selectedOptions[0]?.textContent?.trim()).toBe('März');
    month.value = '6';
    month.dispatchEvent(new Event('change', { bubbles: true }));
    await appRef.whenStable();
    await waitForCalendarHost('dropdown-calendar');
    expect(app.calendarMonth()).toBe(6);
    expect(calendarDay('dropdown-calendar', '2024-06-15')).toBeTruthy();

    expect(
      (
        host('bound-dropdown-calendar') as HTMLElement & {
          captionLayout: string;
        }
      ).captionLayout,
    ).toBe('dropdown');

    await openDatePicker(appRef, 'dropdown-date-picker');
    const pickerMonth = host('dropdown-date-picker')
      .shadowRoot?.querySelector('ds-calendar')
      ?.shadowRoot?.querySelector('[part="month-select"]');
    if (!(pickerMonth instanceof HTMLSelectElement)) {
      throw new Error('missing picker month dropdown');
    }
    pickerMonth.value = '5';
    pickerMonth.dispatchEvent(new Event('change', { bubbles: true }));
    await appRef.whenStable();
    await waitForHostUpdate('dropdown-date-picker');
    dateDay('dropdown-date-picker', '2024-05-20').click();
    await appRef.whenStable();
    await waitForHostUpdate('dropdown-date-picker');
    expect(app.dropdownDateModel().stay).toBe('2024-05-20');
    expect(dateInput('dropdown-date-picker').value).toBe('05/20/2024');
  });

  test('ds-sidebar syncs [(open)] and [(collapsed)] and preserves static attributes', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, [
      'bound-sidebar',
      'bound-rail',
      'cancel-sidebar',
      'static-sidebar',
    ]);

    expect(app.sidebarOpen()).toBe(false);
    expect(sidebarHost('bound-sidebar').open).toBe(false);
    expect(sidebarHost('bound-sidebar').mode).toBe('drawer');

    host('bound-sidebar-open').click();
    await waitForSidebar(appRef, 'bound-sidebar');
    expect(app.sidebarOpen()).toBe(true);
    expect(sidebarHost('bound-sidebar').open).toBe(true);
    expect(sidebarDialog('bound-sidebar').open).toBe(true);
    expect(app.sidebarOpenDetailSource()).toBe('api');

    await userEvent.keyboard('{Escape}');
    await waitForSidebar(appRef, 'bound-sidebar');
    expect(app.sidebarOpen()).toBe(false);
    expect(sidebarHost('bound-sidebar').open).toBe(false);
    expect(app.sidebarOpenDetailOpen()).toBe(false);
    expect(app.sidebarOpenDetailSource()).toBe('escape');

    host('bound-sidebar-open').click();
    await waitForSidebar(appRef, 'bound-sidebar');
    sidebarCloseButton('bound-sidebar').click();
    await waitForSidebar(appRef, 'bound-sidebar');
    expect(app.sidebarOpen()).toBe(false);
    expect(app.sidebarOpenDetailSource()).toBe('close-button');

    host('bound-sidebar-open').click();
    await waitForSidebar(appRef, 'bound-sidebar');
    const boundDialog = sidebarDialog('bound-sidebar');
    boundDialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    boundDialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await waitForSidebar(appRef, 'bound-sidebar');
    expect(app.sidebarOpen()).toBe(false);
    expect(app.sidebarOpenDetailSource()).toBe('backdrop');

    expect(app.sidebarCollapsed()).toBe(false);
    expect(sidebarHost('bound-rail').collapsed).toBe(false);
    host('bound-rail-collapse').click();
    await waitForSidebar(appRef, 'bound-rail');
    expect(app.sidebarCollapsed()).toBe(true);
    expect(sidebarHost('bound-rail').collapsed).toBe(true);
    expect(app.sidebarCollapseDetailSource()).toBe('api');

    sidebarToggleButton('bound-rail').click();
    await waitForSidebar(appRef, 'bound-rail');
    expect(app.sidebarCollapsed()).toBe(false);
    expect(sidebarHost('bound-rail').collapsed).toBe(false);
    expect(app.sidebarCollapseDetailCollapsed()).toBe(false);
    expect(app.sidebarCollapseDetailSource()).toBe('toggle');

    host('cancel-sidebar-open').click();
    await waitForSidebar(appRef, 'cancel-sidebar');
    expect(app.cancelSidebarOpen()).toBe(true);
    sidebarCloseButton('cancel-sidebar').click();
    await waitForSidebar(appRef, 'cancel-sidebar');
    expect(app.cancelSidebarOpen()).toBe(true);
    expect(sidebarHost('cancel-sidebar').open).toBe(true);
    expect(sidebarDialog('cancel-sidebar').open).toBe(true);
    expect(app.sidebarRequestCloseSource()).toBe('close-button');

    expect(sidebarHost('static-sidebar').mode).toBe('drawer');
    expect(sidebarHost('static-sidebar').side).toBe('end');
    expect(sidebarHost('static-sidebar').collapsible).toBe(true);
    expect(sidebarHost('static-sidebar').dismissible).toBe(false);
    expect(sidebarHost('static-sidebar').label).toBe('Static drawer');
    expect(sidebarHost('static-sidebar').closeLabel).toBe(
      'Dismiss static drawer',
    );
    expect(host('static-sidebar').getAttribute('mode')).toBe('drawer');
    expect(host('static-sidebar').getAttribute('side')).toBe('end');
    expect(host('static-sidebar').hasAttribute('collapsible')).toBe(true);
    expect(host('static-sidebar').getAttribute('dismissible')).toBe('false');
  });

  test('ds-carousel syncs [(activeIndex)] and preserves static attributes', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, ['bound-carousel', 'static-carousel']);
    await waitForCarouselSlides('bound-carousel', 3);
    await waitForCarouselSlides('static-carousel', 2);

    expect(app.carouselIndex()).toBe(0);
    expect(carouselHost('bound-carousel').activeIndex).toBe(0);
    expect(carouselHost('bound-carousel').label).toBe('Bound carousel');
    expect(
      host('bound-carousel').querySelector('[data-testid="bound-slide-0"]')
        ?.textContent,
    ).toBe('Slide 1');

    const nativeEvents: DsCarouselSlideChangeDetail[] = [];
    host('bound-carousel').addEventListener('ds-slide-change', (event) => {
      nativeEvents.push(
        (event as CustomEvent<DsCarouselSlideChangeDetail>).detail,
      );
    });

    host('bound-carousel-set').click();
    await waitForCarousel(appRef, 'bound-carousel');
    expect(app.carouselIndex()).toBe(2);
    expect(carouselHost('bound-carousel').activeIndex).toBe(2);
    expect(app.carouselDetailIndex()).toBe(2);
    expect(app.carouselDetailPrevious()).toBe(0);
    expect(app.carouselDetailSource()).toBe('api');
    expect(app.carouselChangeCount()).toBe(1);
    expect(nativeEvents).toHaveLength(1);
    expect(nativeEvents[0]?.source).toBe('api');

    carouselButton('bound-carousel', 'prev-button').click();
    await waitForCarousel(appRef, 'bound-carousel');
    expect(app.carouselIndex()).toBe(1);
    expect(carouselHost('bound-carousel').activeIndex).toBe(1);
    expect(app.carouselDetailSource()).toBe('prev');
    expect(app.carouselChangeCount()).toBe(2);
    expect(nativeEvents).toHaveLength(2);

    carouselButton('bound-carousel', 'next-button').click();
    await waitForCarousel(appRef, 'bound-carousel');
    expect(app.carouselIndex()).toBe(2);
    expect(app.carouselDetailSource()).toBe('next');
    expect(app.carouselChangeCount()).toBe(3);
    expect(nativeEvents).toHaveLength(3);

    carouselIndicator('bound-carousel', 0).click();
    await waitForCarousel(appRef, 'bound-carousel');
    expect(app.carouselIndex()).toBe(0);
    expect(carouselHost('bound-carousel').activeIndex).toBe(0);
    expect(app.carouselDetailSource()).toBe('indicator');
    expect(app.carouselChangeCount()).toBe(4);
    expect(nativeEvents).toHaveLength(4);

    carouselTrack('bound-carousel').focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitForCarousel(appRef, 'bound-carousel');
    expect(app.carouselIndex()).toBe(1);
    expect(carouselHost('bound-carousel').activeIndex).toBe(1);
    expect(app.carouselDetailSource()).toBe('keyboard');
    expect(app.carouselChangeCount()).toBe(5);
    expect(nativeEvents).toHaveLength(5);

    expect(carouselHost('static-carousel').showControls).toBe(false);
    expect(carouselHost('static-carousel').showIndicators).toBe(false);
    expect(carouselHost('static-carousel').loop).toBe(true);
    expect(carouselHost('static-carousel').label).toBe('Featured');
    expect(carouselHost('static-carousel').prevLabel).toBe('Previous featured');
    expect(carouselHost('static-carousel').nextLabel).toBe('Next featured');
    expect(host('static-carousel').getAttribute('show-controls')).toBe('false');
    expect(host('static-carousel').getAttribute('show-indicators')).toBe(
      'false',
    );
    expect(host('static-carousel').hasAttribute('loop')).toBe(true);
    expect(host('static-carousel').getAttribute('label')).toBe('Featured');
    expect(
      host('static-carousel').querySelector('[data-testid="static-slide-0"]')
        ?.textContent,
    ).toBe('Featured 1');
    expect(
      carouselButton('static-carousel', 'prev-button').hidden,
    ).toBe(true);
    expect(
      host('static-carousel').shadowRoot?.querySelector('[part="indicators"]')
        ?.hasAttribute('hidden'),
    ).toBe(true);
  });

  test('ds-data-table syncs typed sorting, selection, and preserves static attributes', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, [
      'bound-data-table',
      'static-data-table',
      'empty-data-table',
      'loading-data-table',
    ]);
    await waitForDataTableRows('bound-data-table', 3);

    const bound = dataTableHost('bound-data-table');
    expect(bound.columns.map((column) => column.id)).toEqual([
      'name',
      'role',
      'hours',
    ]);
    expect(bound.rows.map((row) => row.personKey)).toEqual([
      'ada',
      'alan',
      'grace',
    ]);
    expect(bound.getRowId?.(bound.rows[1]!, 1)).toBe('alan');
    expect(dataTableCellTexts('bound-data-table')[0]).toEqual([
      '',
      'Ada Lovelace',
      'Analyst',
      '32',
    ]);
    expect(
      host('bound-data-table').querySelector(
        '[data-testid="bound-table-toolbar"]',
      )?.textContent,
    ).toContain('Sort a column or select rows.');
    expect(
      host('bound-data-table').querySelector(
        '[data-testid="bound-table-caption"]',
      )?.textContent,
    ).toContain('Bound roster');
    const captionSlot = host('bound-data-table').shadowRoot?.querySelector(
      'slot[name="caption"]',
    );
    expect(captionSlot).toBeInstanceOf(HTMLSlotElement);
    expect(
      (captionSlot as HTMLSlotElement)
        .assignedNodes()
        .map((node) => node.textContent ?? '')
        .join(''),
    ).toContain('Bound roster');

    const nativeSortEvents: Array<{
      columnId?: string;
      direction?: string | null;
    }> = [];
    host('bound-data-table').addEventListener('ds-sort-change', (event) => {
      nativeSortEvents.push(
        (
          event as CustomEvent<{
            columnId?: string;
            direction?: string | null;
          }>
        ).detail,
      );
    });

    dataTableSortButton('bound-data-table', 'Name').click();
    await waitForDataTable(appRef, 'bound-data-table');
    expect(app.tableSorting()).toEqual([{ id: 'name', desc: false }]);
    expect(bound.sorting).toEqual([{ id: 'name', desc: false }]);
    expect(app.tableSortColumn()).toBe('name');
    expect(app.tableSortDirection()).toBe('asc');
    expect(app.tableSortCount()).toBe(1);
    expect(nativeSortEvents).toHaveLength(1);
    expect(dataTableCellTexts('bound-data-table').map((row) => row[1])).toEqual([
      'Ada Lovelace',
      'Alan Turing',
      'Grace Hopper',
    ]);

    host('bound-table-sort-hours').click();
    await waitForDataTable(appRef, 'bound-data-table');
    expect(app.tableSorting()).toEqual([{ id: 'hours', desc: false }]);
    expect(bound.sorting).toEqual([{ id: 'hours', desc: false }]);
    expect(app.tableSortCount()).toBe(1);
    expect(nativeSortEvents).toHaveLength(1);
    expect(dataTableCellTexts('bound-data-table').map((row) => row[1])).toEqual([
      'Alan Turing',
      'Ada Lovelace',
      'Grace Hopper',
    ]);

    const evenRow = dataTableBodyRows('bound-data-table')[1];
    expect(evenRow?.textContent).toContain('Ada Lovelace');
    const evenCheckbox = evenRow?.querySelector('input[type="checkbox"]');
    if (!(evenCheckbox instanceof HTMLInputElement)) {
      throw new Error('missing even-row checkbox');
    }
    evenCheckbox.click();
    await waitForDataTable(appRef, 'bound-data-table');
    expect(app.tableSelectedRowIds()).toEqual(['ada']);
    expect(bound.selectedRowIds).toEqual(['ada']);
    expect(app.tableSelectionIds()).toBe('ada');
    expect(app.tableSelectionSource()).toBe('row');
    expect(app.tableSelectionLast()).toBe('ada');
    expect(app.tableSelectionCount()).toBe(1);
    expect(evenRow?.getAttribute('aria-selected')).toBe('true');

    const alanRow = dataTableBodyRows('bound-data-table').find((row) =>
      row.textContent?.includes('Alan Turing'),
    );
    const alanCheckbox = alanRow?.querySelector('input[type="checkbox"]');
    if (!(alanCheckbox instanceof HTMLInputElement)) {
      throw new Error('missing Alan checkbox');
    }
    alanCheckbox.click();
    await waitForDataTable(appRef, 'bound-data-table');
    expect(app.tableSelectedRowIds()).toEqual(['ada', 'alan']);
    expect(app.tableSelectionIds()).toBe('ada,alan');
    expect(app.tableSelectionCount()).toBe(2);

    host('bound-table-update-rows').click();
    await waitForDataTable(appRef, 'bound-data-table');
    await waitForDataTableRows('bound-data-table', 2);
    expect(bound.rows.map((row) => row.personKey)).toEqual([
      'katherine',
      'ada',
    ]);
    expect(bound.getRowId?.(bound.rows[0]!, 0)).toBe('katherine');
    expect(app.tableSelectedRowIds()).toEqual(['ada']);
    expect(bound.selectedRowIds).toEqual(['ada']);
    expect(app.tableSelectionSource()).toBe('api');
    expect(app.tableSelectionIds()).toBe('ada');
    expect(dataTableCellTexts('bound-data-table').map((row) => row[1])).toEqual([
      'Katherine Johnson',
      'Ada Lovelace',
    ]);

    const selectionCountAfterPrune = app.tableSelectionCount();
    host('bound-table-toggle-striped').click();
    await waitForDataTable(appRef, 'bound-data-table');
    expect(app.tableStriped()).toBe(false);
    expect(bound.striped).toBe(false);
    expect(app.tableSelectedRowIds()).toEqual(['ada']);
    expect(bound.selectedRowIds).toEqual(['ada']);
    expect(app.tableSelectionCount()).toBe(selectionCountAfterPrune);
    expect(app.tableSelectionIds()).toBe('ada');

    const staticTable = dataTableHost('static-data-table');
    expect(staticTable.striped).toBe(true);
    expect(staticTable.selectable).toBe('multi');
    expect(staticTable.emptyText).toBe('No roster rows.');
    expect(staticTable.density).toBe('compact');
    expect(staticTable.stickyHeader).toBe(true);
    expect(staticTable.manualSorting).toBe(true);
    expect(staticTable.caption).toBe('Static empty roster');
    expect(staticTable.label).toBe('Static roster');
    expect(host('static-data-table').hasAttribute('striped')).toBe(true);
    expect(host('static-data-table').getAttribute('selectable')).toBe('multi');
    expect(host('static-data-table').getAttribute('empty-text')).toBe(
      'No roster rows.',
    );
    expect(host('static-data-table').getAttribute('density')).toBe('compact');
    expect(host('static-data-table').hasAttribute('sticky-header')).toBe(true);
    expect(host('static-data-table').hasAttribute('manual-sorting')).toBe(true);
    expect(
      host('static-data-table').shadowRoot?.querySelector('[part="empty"]')
        ?.textContent,
    ).toContain('No roster rows.');

    expect(
      host('empty-data-table').querySelector('[data-testid="empty-table-slot"]')
        ?.textContent,
    ).toContain('Nobody is listed.');
    const emptySlot = host('empty-data-table').shadowRoot?.querySelector(
      'slot[name="empty"]',
    );
    expect(emptySlot).toBeInstanceOf(HTMLSlotElement);
    expect(
      (emptySlot as HTMLSlotElement)
        .assignedNodes()
        .map((node) => node.textContent ?? '')
        .join(''),
    ).toContain('Nobody is listed.');
    expect(
      host('loading-data-table').querySelector(
        '[data-testid="loading-table-slot"]',
      )?.textContent,
    ).toContain('Fetching roster…');
    const loadingSlot = host('loading-data-table').shadowRoot?.querySelector(
      'slot[name="loading"]',
    );
    expect(loadingSlot).toBeInstanceOf(HTMLSlotElement);
    expect(
      (loadingSlot as HTMLSlotElement)
        .assignedNodes()
        .map((node) => node.textContent ?? '')
        .join(''),
    ).toContain('Fetching roster…');
    expect(dataTableHost('loading-data-table').loading).toBe(true);
  });

  test('ds-data-table prune updates DsDataTableDirective selectedRowIds without a stale rewrite', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, ['bound-data-table']);
    await waitForDataTableRows('bound-data-table', 3);

    const bound = dataTableHost('bound-data-table');
    const adaCheckbox = dataTableBodyRows('bound-data-table')
      .find((row) => row.textContent?.includes('Ada Lovelace'))
      ?.querySelector('input[type="checkbox"]');
    const alanCheckbox = dataTableBodyRows('bound-data-table')
      .find((row) => row.textContent?.includes('Alan Turing'))
      ?.querySelector('input[type="checkbox"]');
    if (!(adaCheckbox instanceof HTMLInputElement) || !(alanCheckbox instanceof HTMLInputElement)) {
      throw new Error('missing roster checkboxes');
    }
    adaCheckbox.click();
    await waitForDataTable(appRef, 'bound-data-table');
    alanCheckbox.click();
    await waitForDataTable(appRef, 'bound-data-table');
    expect(app.tableSelectedRowIds()).toEqual(['ada', 'alan']);
    expect(bound.selectedRowIds).toEqual(['ada', 'alan']);

    const selectionEvents: Array<{ selectedRowIds: string[]; source: string }> = [];
    host('bound-data-table').addEventListener('ds-selection-change', (event) => {
      const detail = (
        event as CustomEvent<{ selectedRowIds: string[]; source: string }>
      ).detail;
      selectionEvents.push({
        selectedRowIds: [...detail.selectedRowIds],
        source: detail.source,
      });
    });

    host('bound-table-update-rows').click();
    await waitForDataTable(appRef, 'bound-data-table');
    await waitForDataTableRows('bound-data-table', 2);
    expect(app.tableSelectedRowIds()).toEqual(['ada']);
    expect(bound.selectedRowIds).toEqual(['ada']);
    expect(app.tableSelectionSource()).toBe('api');
    expect(selectionEvents).toEqual([{ selectedRowIds: ['ada'], source: 'api' }]);

    host('bound-table-toggle-striped').click();
    await waitForDataTable(appRef, 'bound-data-table');
    expect(app.tableStriped()).toBe(false);
    expect(bound.striped).toBe(false);
    expect(app.tableSelectedRowIds()).toEqual(['ada']);
    expect(bound.selectedRowIds).toEqual(['ada']);
    expect(selectionEvents).toEqual([{ selectedRowIds: ['ada'], source: 'api' }]);
    expect(
      dataTableBodyRows('bound-data-table').some((row) =>
        row.textContent?.includes('Alan Turing'),
      ),
    ).toBe(false);
  });

  test('ds-data-table directive filters rows, hides columns, and renders safe custom cells', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForControls(appRef, ['filtered-data-table']);
    await waitForDataTableRows('filtered-data-table', 3);

    const filtered = dataTableHost('filtered-data-table');
    expect(filtered.globalFilter).toBe('');
    expect(
      host('filtered-data-table').shadowRoot?.querySelector(
        '[data-testid="filtered-table-role-badge"]',
      )?.textContent,
    ).toContain('Analyst');
    expect(dataTableCellTexts('filtered-data-table')[0]?.[0]).toBe('Ada Lovelace');

    host('filtered-table-set-filter').click();
    await waitForDataTable(appRef, 'filtered-data-table');
    await waitForDataTableRows('filtered-data-table', 1);
    expect(app.tableGlobalFilter()).toBe('Ada');
    expect(filtered.globalFilter).toBe('Ada');
    expect(dataTableCellTexts('filtered-data-table').map((row) => row[0])).toEqual([
      'Ada Lovelace',
    ]);

    filtered.setGlobalFilter('nobody');
    await waitForDataTable(appRef, 'filtered-data-table');
    expect(app.tableFilterSource()).toBe('global');
    expect(app.tableFilterGlobal()).toBe('nobody');
    expect(app.tableGlobalFilter()).toBe('nobody');
    expect(
      host('filtered-data-table').shadowRoot?.querySelector('[part="empty"]')
        ?.textContent,
    ).toContain('No rows match the current filters.');

    host('filtered-table-clear').click();
    await waitForDataTable(appRef, 'filtered-data-table');
    await waitForDataTableRows('filtered-data-table', 3);

    host('filtered-table-hide-hours').click();
    await waitForDataTable(appRef, 'filtered-data-table');
    expect(app.tableColumnVisibility()).toEqual({ hours: false });
    expect(filtered.columnVisibility).toEqual({ hours: false });
    const headers = Array.from(
      host('filtered-data-table').shadowRoot?.querySelectorAll('thead th') ?? [],
    ).map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    expect(headers.some((header) => header.includes('Hours'))).toBe(false);
    expect(dataTableCellTexts('filtered-data-table')[0]).toEqual([
      'Ada Lovelace',
      'Analyst',
    ]);

    filtered.toggleColumnVisibility('hours');
    await waitForDataTable(appRef, 'filtered-data-table');
    expect(app.tableColumnVisibility().hours).toBe(true);
    expect(
      Array.from(
        host('filtered-data-table').shadowRoot?.querySelectorAll('thead th') ?? [],
      ).some((cell) => cell.textContent?.includes('Hours')),
    ).toBe(true);
  });
});

function calendarHost(testId: string): HTMLElement & {
  value: string;
  startValue: string;
  endValue: string;
  months: number;
  min: string;
  max: string;
  minDays: number | undefined;
  maxDays: number | undefined;
  disabledDates: readonly string[] | undefined;
  firstDayOfWeek: number;
  renderDay: unknown;
} {
  return host(testId) as HTMLElement & {
    value: string;
    startValue: string;
    endValue: string;
    months: number;
    min: string;
    max: string;
    minDays: number | undefined;
    maxDays: number | undefined;
    disabledDates: readonly string[] | undefined;
    firstDayOfWeek: number;
    renderDay: unknown;
  };
}

function calendarDay(testId: string, iso: string): HTMLButtonElement {
  const day = host(testId).shadowRoot?.querySelector(
    `[part="day"][data-iso="${iso}"]`,
  );
  if (!(day instanceof HTMLButtonElement)) {
    throw new Error(`missing calendar day ${iso} for ${testId}`);
  }
  return day;
}

function calendarGrids(testId: string): NodeListOf<Element> {
  return (
    host(testId).shadowRoot?.querySelectorAll('[part="grid"]') ??
    document.querySelectorAll('[data-missing-grid]')
  );
}

function pickerCalendarGrids(testId: string): NodeListOf<Element> {
  const calendar = host(testId).shadowRoot?.querySelector('ds-calendar');
  return (
    calendar?.shadowRoot?.querySelectorAll('[part="grid"]') ??
    document.querySelectorAll('[data-missing-grid]')
  );
}

async function waitForCalendarHost(testId: string): Promise<void> {
  await waitForHostUpdate(testId);
  await waitForHostUpdate(testId);
}

async function waitForCalendar(
  appRef: ApplicationRef,
  testIds: string[],
): Promise<void> {
  await appRef.whenStable();
  await Promise.all(testIds.map((testId) => waitForCalendarHost(testId)));
}

function visibleCustomDays(testId: string): number {
  return (
    host(testId).shadowRoot?.querySelectorAll('.custom-day').length ?? 0
  );
}

async function flushDayViewCleanup(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

function sidebarHost(testId: string): HTMLElement & {
  mode: string;
  side: string;
  open: boolean;
  collapsible: boolean;
  collapsed: boolean;
  label: string;
  dismissible: boolean;
  closeLabel: string;
} {
  return host(testId) as HTMLElement & {
    mode: string;
    side: string;
    open: boolean;
    collapsible: boolean;
    collapsed: boolean;
    label: string;
    dismissible: boolean;
    closeLabel: string;
  };
}

function sidebarDialog(testId: string): HTMLDialogElement {
  const dialog = host(testId).shadowRoot?.querySelector('dialog');
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error(`missing sidebar dialog for ${testId}`);
  }
  return dialog;
}

function sidebarCloseButton(testId: string): HTMLButtonElement {
  const button = host(testId).shadowRoot?.querySelector('[part="close-button"]');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing sidebar close button for ${testId}`);
  }
  return button;
}

function sidebarToggleButton(testId: string): HTMLButtonElement {
  const button = host(testId).shadowRoot?.querySelector(
    '[part="toggle-button"]',
  );
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing sidebar toggle button for ${testId}`);
  }
  return button;
}

async function waitForSidebar(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  await appRef.whenStable();
  await waitForHostUpdate(testId);
  await waitForHostUpdate(testId);
}

interface DsCarouselSlideChangeDetail {
  index: number;
  previousIndex: number;
  source: string;
}

function carouselHost(testId: string): HTMLElement & {
  activeIndex: number;
  loop: boolean;
  label: string;
  showControls: boolean;
  showIndicators: boolean;
  showCounter: boolean;
  prevLabel: string;
  nextLabel: string;
} {
  return host(testId) as HTMLElement & {
    activeIndex: number;
    loop: boolean;
    label: string;
    showControls: boolean;
    showIndicators: boolean;
    showCounter: boolean;
    prevLabel: string;
    nextLabel: string;
  };
}

function carouselButton(testId: string, part: string): HTMLButtonElement {
  const button = host(testId).shadowRoot?.querySelector(`[part="${part}"]`);
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing carousel ${part} for ${testId}`);
  }
  return button;
}

function carouselIndicator(testId: string, index: number): HTMLButtonElement {
  const buttons = host(testId).shadowRoot?.querySelectorAll('[part="indicator"]');
  const button = buttons?.[index];
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing carousel indicator ${index} for ${testId}`);
  }
  return button;
}

function carouselTrack(testId: string): HTMLElement {
  const track = host(testId).shadowRoot?.querySelector('[part="track"]');
  if (!(track instanceof HTMLElement)) {
    throw new Error(`missing carousel track for ${testId}`);
  }
  return track;
}

async function waitForCarousel(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  await appRef.whenStable();
  await waitForHostUpdate(testId);
  await waitForHostUpdate(testId);
}

async function waitForCarouselSlides(
  testId: string,
  count: number,
): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < 2000) {
    const indicators =
      host(testId).shadowRoot?.querySelectorAll('[part="indicator"]').length ??
      0;
    const slides = host(testId).querySelectorAll(':scope > *').length;
    if (slides === count && (indicators === count || indicators === 0)) {
      await waitForHostUpdate(testId);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`carousel ${testId} did not project ${count} slides`);
}

interface FixturePersonRow {
  personKey: string;
  name: string;
  role: string;
  hours: number;
}

function dataTableHost(testId: string): HTMLElement & {
  columns: Array<{ id?: string }>;
  rows: FixturePersonRow[];
  sorting: Array<{ id: string; desc: boolean }>;
  selectedRowIds: string[];
  getRowId?: (row: FixturePersonRow, index: number) => string;
  striped: boolean;
  selectable: string;
  emptyText: string;
  density: string;
  stickyHeader: boolean;
  manualSorting: boolean;
  caption: string;
  label: string;
  loading: boolean;
  globalFilter: string;
  columnVisibility: Record<string, boolean>;
  setGlobalFilter: (value: string) => void;
  toggleColumnVisibility: (columnId: string) => void;
} {
  return host(testId) as HTMLElement & {
    columns: Array<{ id?: string }>;
    rows: FixturePersonRow[];
    sorting: Array<{ id: string; desc: boolean }>;
    selectedRowIds: string[];
    getRowId?: (row: FixturePersonRow, index: number) => string;
    striped: boolean;
    selectable: string;
    emptyText: string;
    density: string;
    stickyHeader: boolean;
    manualSorting: boolean;
    caption: string;
    label: string;
    loading: boolean;
    globalFilter: string;
    columnVisibility: Record<string, boolean>;
    setGlobalFilter: (value: string) => void;
    toggleColumnVisibility: (columnId: string) => void;
  };
}

function dataTableBodyRows(testId: string): HTMLTableRowElement[] {
  return Array.from(
    host(testId).shadowRoot?.querySelectorAll('tbody tr') ?? [],
  );
}

function dataTableCellTexts(testId: string): string[][] {
  return dataTableBodyRows(testId).map((row) =>
    Array.from(row.querySelectorAll('td')).map(
      (cell) => cell.textContent?.trim() ?? '',
    ),
  );
}

function dataTableSortButton(testId: string, header: string): HTMLButtonElement {
  const buttons = Array.from(
    host(testId).shadowRoot?.querySelectorAll<HTMLButtonElement>(
      '.sort-button',
    ) ?? [],
  );
  const button = buttons.find((entry) => entry.textContent?.includes(header));
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing sort button ${header} for ${testId}`);
  }
  return button;
}

async function waitForDataTable(
  appRef: ApplicationRef,
  testId: string,
): Promise<void> {
  await appRef.whenStable();
  await waitForHostUpdate(testId);
  await waitForHostUpdate(testId);
}

async function waitForDataTableRows(
  testId: string,
  count: number,
): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < 2000) {
    const rows = dataTableBodyRows(testId).filter(
      (row) => row.querySelectorAll('td').length > 1,
    );
    if (rows.length === count) {
      await waitForHostUpdate(testId);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`data table ${testId} did not render ${count} rows`);
}
