import '@acme-ds/tokens/tokens.css';
import { type ApplicationRef } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { importDefineWhenBrowser } from '@acme-ds/ui-angular';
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

async function waitForHostUpdate(testId: string): Promise<void> {
  const element = host(testId) as HTMLElement & {
    updateComplete?: Promise<unknown>;
  };
  await element.updateComplete;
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

    await typeInto(appRef, 'signal-name', 'Ada');
    await toggleCheckbox(appRef, 'signal-subscribe');

    expect(app.signalModel()).toEqual({ name: 'Ada', subscribe: true });
    expect(app.signalForm.name().dirty()).toBe(true);
    expect(app.signalForm.name().touched()).toBe(true);

    app.toggleSignalDisabled();
    await appRef.whenStable();
    expect(app.signalForm.name().disabled()).toBe(true);
    expect(innerInput('signal-name').disabled).toBe(true);

    await typeInto(appRef, 'signal-name', 'Grace');
    expect(app.signalModel().name).toBe('Ada');

    app.toggleSignalDisabled();
    await appRef.whenStable();
    await waitForHostUpdate('signal-name');
    expect(host('signal-name').hasAttribute('disabled')).toBe(false);
    expect((host('signal-name') as HTMLElement & { disabled: boolean }).disabled).toBe(
      false,
    );
    await Promise.resolve();
    await waitForHostUpdate('signal-name');
    expect(innerInput('signal-name').disabled).toBe(false);
    app.resetSignal();
    await appRef.whenStable();
    expect(app.signalModel()).toEqual({ name: '', subscribe: false });
    expect(innerInput('signal-name').value).toBe('');
  });

  test('Reactive Forms reads, writes, disables, resets, and records dirty timing', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;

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

    app.toggleReactiveDisabled();
    await appRef.whenStable();
    expect(app.reactiveForm.disabled).toBe(true);
    expect(innerInput('reactive-name').disabled).toBe(true);

    await typeInto(appRef, 'reactive-name', 'Grace');
    expect(app.reactiveForm.controls.name.value).toBe('Ada');

    app.toggleReactiveDisabled();
    await appRef.whenStable();
    await Promise.resolve();
    await waitForHostUpdate('reactive-name');
    expect(innerInput('reactive-name').disabled).toBe(false);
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

    await typeInto(appRef, 'template-name', 'Ada');
    await toggleCheckbox(appRef, 'template-subscribe');

    expect(app.templateModel).toEqual({ name: 'Ada', subscribe: true });

    app.templateDisabled.set(true);
    await appRef.whenStable();
    expect(innerInput('template-name').disabled).toBe(true);

    await typeInto(appRef, 'template-name', 'Grace');
    expect(app.templateModel.name).toBe('Ada');

    app.templateDisabled.set(false);
    await appRef.whenStable();
    await Promise.resolve();
    await waitForHostUpdate('template-name');
    expect(innerInput('template-name').disabled).toBe(false);
    const reset = document.querySelector('[data-testid="template-reset"]');
    if (!(reset instanceof HTMLButtonElement)) {
      throw new Error('missing template reset button');
    }
    reset.click();
    await appRef.whenStable();
    expect(app.templateModel).toEqual({ name: '', subscribe: false });
    expect(innerInput('template-name').value).toBe('');
  });
});
