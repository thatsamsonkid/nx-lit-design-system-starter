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
  await customElements.whenDefined('ds-text-input');
  await customElements.whenDefined('ds-checkbox');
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
    expect(innerInput('signal-name')).toBeTruthy();
  });

  test('Signal Forms reads, writes, disables, resets, and tracks touched/dirty', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    const controls = ['signal-name', 'signal-subscribe'];

    await typeInto(appRef, 'signal-name', 'Ada');
    await toggleCheckbox(appRef, 'signal-subscribe');

    expect(app.signalModel()).toEqual({ name: 'Ada', subscribe: true });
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
    expect(app.signalModel()).toEqual({ name: '', subscribe: false });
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
    app.reactiveForm.reset({ name: '', subscribe: false });
    await appRef.whenStable();
    expect(app.reactiveForm.getRawValue()).toEqual({
      name: '',
      subscribe: false,
    });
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

    expect(app.templateModel).toEqual({ name: 'Ada', subscribe: true });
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
    expect(app.templateModel).toEqual({ name: '', subscribe: false });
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
});
