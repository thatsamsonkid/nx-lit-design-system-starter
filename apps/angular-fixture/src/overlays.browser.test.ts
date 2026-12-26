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

async function waitForHostUpdate(testId: string): Promise<void> {
  const element = host(testId) as HTMLElement & {
    updateComplete?: Promise<unknown>;
  };
  await element.updateComplete;
}

function overlayHost(testId: string): HTMLElement & {
  open: boolean;
  dismissible: boolean;
  size?: string;
  placement?: string;
  dialogRole?: string;
  closeLabel?: string;
  label?: string;
} {
  return host(testId) as HTMLElement & {
    open: boolean;
    dismissible: boolean;
    size?: string;
    placement?: string;
    dialogRole?: string;
    closeLabel?: string;
    label?: string;
  };
}

function overlayDialog(testId: string): HTMLDialogElement {
  const dialog = host(testId).shadowRoot?.querySelector('dialog');
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error(`missing dialog for ${testId}`);
  }
  return dialog;
}

describe('Angular overlay and disclosure directives', () => {
  let appRef: ApplicationRef | undefined;

  afterEach(() => {
    appRef?.destroy();
    appRef = undefined;
    document.body.innerHTML = '';
  });

  test('ds-modal syncs [(open)] and typed outputs', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForHostUpdate('bound-modal');

    expect(app.modalOpen()).toBe(false);
    expect(overlayHost('bound-modal').open).toBe(false);

    host('bound-modal-open').click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-modal');
    expect(app.modalOpen()).toBe(true);
    expect(overlayHost('bound-modal').open).toBe(true);
    expect(overlayDialog('bound-modal').open).toBe(true);
    expect(app.modalOpenCount()).toBe(1);

    await userEvent.keyboard('{Escape}');
    await appRef.whenStable();
    await waitForHostUpdate('bound-modal');
    expect(app.modalOpen()).toBe(false);
    expect(overlayHost('bound-modal').open).toBe(false);
    expect(app.modalRequestSource()).toBe('escape');

    host('bound-modal-open').click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-modal');
    overlayDialog('bound-modal').dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true }),
    );
    overlayDialog('bound-modal').dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    await appRef.whenStable();
    await waitForHostUpdate('bound-modal');
    expect(app.modalOpen()).toBe(false);
    expect(app.modalRequestSource()).toBe('backdrop');

    expect(overlayHost('static-modal').size).toBe('lg');
    expect(overlayHost('static-modal').dismissible).toBe(false);
    expect(overlayHost('static-modal').dialogRole).toBe('alertdialog');
    expect(overlayHost('static-modal').label).toBe('Static modal');
    expect(overlayHost('static-modal').closeLabel).toBe('Dismiss static modal');
  });

  test('non-dismissible ds-modal emits dsDismissAttempt and stays open', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;

    host('required-modal-open').click();
    await appRef.whenStable();
    await waitForHostUpdate('required-modal');
    expect(app.requiredModalOpen()).toBe(true);

    await userEvent.keyboard('{Escape}');
    await appRef.whenStable();
    await waitForHostUpdate('required-modal');
    expect(app.requiredModalOpen()).toBe(true);
    expect(overlayHost('required-modal').open).toBe(true);
    expect(app.modalDismissSource()).toBe('escape');

    overlayDialog('required-modal').dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true }),
    );
    overlayDialog('required-modal').dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    await appRef.whenStable();
    await waitForHostUpdate('required-modal');
    expect(app.requiredModalOpen()).toBe(true);
    expect(app.modalDismissSource()).toBe('backdrop');
  });

  test('ds-drawer syncs [(open)] and typed outputs', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForHostUpdate('bound-drawer');

    host('bound-drawer-open').click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-drawer');
    expect(app.drawerOpen()).toBe(true);
    expect(overlayDialog('bound-drawer').open).toBe(true);
    expect(app.drawerOpenCount()).toBe(1);

    await userEvent.keyboard('{Escape}');
    await appRef.whenStable();
    await waitForHostUpdate('bound-drawer');
    expect(app.drawerOpen()).toBe(false);
    expect(app.drawerRequestSource()).toBe('escape');

    expect(overlayHost('static-drawer').placement).toBe('bottom');
    expect(overlayHost('static-drawer').dismissible).toBe(false);
    expect(overlayHost('static-drawer').label).toBe('Static drawer');
    expect(overlayHost('static-drawer').closeLabel).toBe(
      'Dismiss static drawer',
    );
  });

  test('non-dismissible ds-drawer emits dsDismissAttempt and stays open', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;

    host('required-drawer-open').click();
    await appRef.whenStable();
    await waitForHostUpdate('required-drawer');
    expect(app.requiredDrawerOpen()).toBe(true);

    await userEvent.keyboard('{Escape}');
    await appRef.whenStable();
    await waitForHostUpdate('required-drawer');
    expect(app.requiredDrawerOpen()).toBe(true);
    expect(app.drawerDismissSource()).toBe('escape');

    overlayDialog('required-drawer').dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true }),
    );
    overlayDialog('required-drawer').dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    await appRef.whenStable();
    await waitForHostUpdate('required-drawer');
    expect(app.requiredDrawerOpen()).toBe(true);
    expect(app.drawerDismissSource()).toBe('backdrop');
  });

  test('ds-tabs syncs [(activeTab)] and typed dsTabChange', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForHostUpdate('bound-tabs');
    await waitForHostUpdate('static-tabs');

    const tabs = host('bound-tabs') as HTMLElement & { activeTab: string };
    expect(app.tabsActive()).toBe('profile');
    expect(tabs.activeTab).toBe('profile');

    const billing = host('bound-tabs').querySelector('ds-tab[name="billing"]');
    if (!(billing instanceof HTMLElement)) {
      throw new Error('billing tab missing');
    }
    billing.click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-tabs');
    expect(app.tabsActive()).toBe('billing');
    expect(tabs.activeTab).toBe('billing');
    expect(app.tabsDetailName()).toBe('billing');
    expect(app.tabsDetailPrevious()).toBe('profile');

    host('bound-tabs-set').click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-tabs');
    expect(tabs.activeTab).toBe('billing');

    const staticTabs = host('static-tabs') as HTMLElement & {
      activeTab: string;
      orientation: string;
      activation: string;
      hiddenUntilFound: boolean;
      label: string;
    };
    expect(staticTabs.activeTab).toBe('billing');
    expect(staticTabs.orientation).toBe('vertical');
    expect(staticTabs.activation).toBe('manual');
    expect(staticTabs.hiddenUntilFound).toBe(true);
    expect(staticTabs.label).toBe('Static tabs');
  });

  test('ds-accordion-item syncs [(open)] and typed dsToggle', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForHostUpdate('bound-accordion-item');
    await waitForHostUpdate('static-accordion-item');

    const item = host('bound-accordion-item') as HTMLElement & { open: boolean };
    expect(app.accordionOpen()).toBe(false);
    expect(item.open).toBe(false);

    const trigger = item.shadowRoot?.querySelector('[part="trigger"]');
    if (!(trigger instanceof HTMLButtonElement)) {
      throw new Error('accordion trigger missing');
    }
    trigger.click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-accordion-item');
    expect(app.accordionOpen()).toBe(true);
    expect(item.open).toBe(true);
    expect(app.accordionDetailOpen()).toBe(true);

    host('bound-accordion-set').click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-accordion-item');
    expect(item.open).toBe(true);

    const staticItem = host('static-accordion-item') as HTMLElement & {
      open: boolean;
      heading: string;
      headingLevel: number;
      hiddenUntilFound: boolean;
    };
    expect(staticItem.open).toBe(true);
    expect(staticItem.heading).toBe('Static item');
    expect(staticItem.headingLevel).toBe(2);
    expect(staticItem.hiddenUntilFound).toBe(true);
  });

  test('ds-tooltip syncs [(open)] and typed dsShow / dsHide', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;
    await waitForHostUpdate('bound-tooltip');
    await waitForHostUpdate('static-tooltip');

    const tooltip = host('bound-tooltip') as HTMLElement & { open: boolean };
    expect(app.tooltipOpen()).toBe(false);
    expect(tooltip.open).toBe(false);

    host('bound-tooltip-set').click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-tooltip');
    expect(app.tooltipOpen()).toBe(true);
    expect(tooltip.open).toBe(true);
    expect(app.tooltipShowCount()).toBe(1);

    app.tooltipOpen.set(false);
    await appRef.whenStable();
    await waitForHostUpdate('bound-tooltip');
    expect(tooltip.open).toBe(false);
    expect(app.tooltipHideCount()).toBe(1);

    host('bound-tooltip-trigger').focus();
    await appRef.whenStable();
    await waitForHostUpdate('bound-tooltip');
    expect(app.tooltipOpen()).toBe(true);
    expect(tooltip.open).toBe(true);

    const staticTooltip = host('static-tooltip') as HTMLElement & {
      content: string;
      placement: string;
      mode: string;
      delay: number;
    };
    expect(staticTooltip.content).toBe('Static tooltip');
    expect(staticTooltip.placement).toBe('bottom');
    expect(staticTooltip.mode).toBe('label');
    expect(staticTooltip.delay).toBe(0);
  });

  test('ignores bubbling events from nested children on overlay and disclosure directives', async () => {
    const mounted = await mountApp();
    appRef = mounted.appRef;
    const { app } = mounted;

    host('bound-modal-open').click();
    await appRef.whenStable();
    await waitForHostUpdate('bound-modal');
    expect(app.modalOpen()).toBe(true);

    const modalChild = document.createElement('div');
    host('bound-modal').appendChild(modalChild);
    modalChild.dispatchEvent(
      new CustomEvent('ds-close', { bubbles: true, composed: true }),
    );
    await appRef.whenStable();
    await waitForHostUpdate('bound-modal');
    expect(app.modalOpen()).toBe(true);
    expect(overlayHost('bound-modal').open).toBe(true);

    const tabsChild = document.createElement('div');
    host('bound-tabs').appendChild(tabsChild);
    tabsChild.dispatchEvent(
      new CustomEvent('ds-tab-change', {
        bubbles: true,
        composed: true,
        detail: { name: 'nested', previousName: 'profile' },
      }),
    );
    await appRef.whenStable();
    expect(app.tabsActive()).toBe('profile');

    const item = host('bound-accordion-item') as HTMLElement & { open: boolean };
    app.accordionOpen.set(true);
    await appRef.whenStable();
    await waitForHostUpdate('bound-accordion-item');
    const accordionChild = document.createElement('div');
    item.appendChild(accordionChild);
    accordionChild.dispatchEvent(
      new CustomEvent('ds-toggle', {
        bubbles: true,
        composed: true,
        detail: { open: false },
      }),
    );
    await appRef.whenStable();
    expect(app.accordionOpen()).toBe(true);
  });
});
