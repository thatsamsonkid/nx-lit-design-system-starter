import '@acme-ds/tokens/tokens.css';
import { type ApplicationRef } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';
import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, test } from 'vitest';

import { App } from './app/app';
import { appConfig } from './app/app.config';

async function registerFixtureElements(): Promise<void> {
  await importDefineWhenBrowser(() => import('@acme-ds/ui/text-input/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/checkbox/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/switch/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/radio-group/define'));
  await importDefineWhenBrowser(() => import('@acme-ds/ui/select/define'));
  await customElements.whenDefined('ds-text-input');
  await customElements.whenDefined('ds-checkbox');
  await customElements.whenDefined('ds-switch');
  await customElements.whenDefined('ds-radio-group');
  await customElements.whenDefined('ds-radio');
  await customElements.whenDefined('ds-select');
  await customElements.whenDefined('ds-option');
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

const emptyModel = {
  name: '',
  subscribe: false,
  notifications: false,
  plan: '',
  country: '',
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
    expect(document.querySelector('ds-checkbox')).toBeTruthy();
    expect(document.querySelector('ds-switch')).toBeTruthy();
    expect(document.querySelector('ds-radio-group')).toBeTruthy();
    expect(document.querySelector('ds-radio')).toBeTruthy();
    expect(document.querySelector('ds-select')).toBeTruthy();
    expect(document.querySelector('ds-option')).toBeTruthy();
    expect(innerInput('signal-name')).toBeTruthy();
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
});
