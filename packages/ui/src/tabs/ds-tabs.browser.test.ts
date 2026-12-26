import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsTab } from './ds-tab.js';
import type { DsTabPanel } from './ds-tab-panel.js';
import type { DsTabChangeEventDetail, DsTabs } from './ds-tabs.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-tabs');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-tabs did not render');
  }
  await (element as DsTabs).updateComplete;
  const tabs = queryTabs(element as DsTabs);
  const panels = queryPanels(element as DsTabs);
  await Promise.all([...tabs, ...panels].map((node) => node.updateComplete));
  await (element as DsTabs).updateComplete;
  return element as DsTabs;
}

function queryTabs(host: DsTabs): DsTab[] {
  return Array.from(host.querySelectorAll('ds-tab')) as DsTab[];
}

function queryPanels(host: DsTabs): DsTabPanel[] {
  return Array.from(host.querySelectorAll('ds-tab-panel')) as DsTabPanel[];
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

function tablistOf(host: DsTabs): HTMLElement {
  const tablist = host.shadowRoot?.querySelector('[part="tablist"]');
  if (!(tablist instanceof HTMLElement)) {
    throw new Error('tablist missing');
  }
  return tablist;
}

function scrollButton(host: DsTabs, label: string): HTMLButtonElement {
  const button = host.shadowRoot?.querySelector(`button[aria-label="${label}"]`);
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing ${label} button`);
  }
  return button;
}

async function waitForOverflow(host: DsTabs): Promise<void> {
  const tablist = tablistOf(host);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await host.updateComplete;
    if (tablist.scrollWidth > tablist.clientWidth + 1) {
      const next = scrollButton(host, 'Next tabs');
      if (!next.hidden) {
        return;
      }
    }
    await new Promise((resolve) => {
      requestAnimationFrame(() => resolve(undefined));
    });
  }
  throw new Error('tablist did not overflow');
}

async function waitForScrollChange(tablist: HTMLElement, previous: number): Promise<void> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (Math.abs(tablist.scrollLeft - previous) > 1) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
  }
  throw new Error('tablist scroll position did not change');
}

function isTabVisible(tablist: HTMLElement, tab: DsTab | undefined): boolean {
  if (!tab) {
    return false;
  }
  const tabRect = tab.getBoundingClientRect();
  const listRect = tablist.getBoundingClientRect();
  return tabRect.left < listRect.right - 1 && tabRect.right > listRect.left + 1;
}

async function waitForButtonState(
  button: HTMLButtonElement,
  disabled: boolean,
): Promise<void> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (button.disabled === disabled) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
  }
  throw new Error(`scroll button disabled state did not become ${disabled}`);
}

async function waitForTabVisible(tablist: HTMLElement, tab: DsTab | undefined): Promise<void> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (isTabVisible(tablist, tab)) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
  }
  throw new Error('focused tab did not scroll into view');
}

describe('ds-tabs', () => {
  test('exposes tablist, tab, and tabpanel semantics with paired ids', async () => {
    const tabs = await mount(html`
      <ds-tabs label="Account">
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    const tablist = tabs.shadowRoot?.querySelector('[part="tablist"]');
    const items = queryTabs(tabs);
    const panels = queryPanels(tabs);

    expect(tablist?.getAttribute('role')).toBe('tablist');
    expect(tablist?.getAttribute('aria-orientation')).toBe('horizontal');
    expect(tablist?.getAttribute('aria-label')).toBe('Account');
    expect(items[0]?.getAttribute('role')).toBe('tab');
    expect(items[0]?.getAttribute('aria-selected')).toBe('true');
    expect(items[0]?.getAttribute('aria-controls')).toBe(panels[0]?.id);
    expect(panels[0]?.getAttribute('role')).toBe('tabpanel');
    expect(panels[0]?.getAttribute('aria-labelledby')).toBe(items[0]?.id);
    expect(panels[0]?.hasAttribute('hidden')).toBe(false);
    expect(panels[1]?.hasAttribute('hidden')).toBe(true);
    await expect.element(page.getByRole('tab', { name: 'Profile' })).toBeVisible();
    await expect.element(page.getByRole('tabpanel', { name: 'Profile' })).toBeVisible();
  });

  test('selects a tab on click and fires ds-tab-change', async () => {
    const tabs = await mount(html`
      <ds-tabs>
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    const events: DsTabChangeEventDetail[] = [];
    tabs.addEventListener('ds-tab-change', (event) => {
      events.push((event as CustomEvent<DsTabChangeEventDetail>).detail);
    });

    queryTabs(tabs)[1]?.click();
    await tabs.updateComplete;
    await Promise.all(queryTabs(tabs).map((tab) => tab.updateComplete));

    expect(tabs.activeTab).toBe('billing');
    expect(queryTabs(tabs)[1]?.selected).toBe(true);
    expect(queryPanels(tabs)[1]?.active).toBe(true);
    expect(events).toHaveLength(1);
    expect(events[0]?.name).toBe('billing');
    expect(events[0]?.previousName).toBe('profile');
  });

  test('does not fire ds-tab-change for disabled or already active tabs', async () => {
    const tabs = await mount(html`
      <ds-tabs>
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing" disabled>Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    let changes = 0;
    tabs.addEventListener('ds-tab-change', () => {
      changes += 1;
    });

    queryTabs(tabs)[0]?.click();
    queryTabs(tabs)[1]?.click();
    expect(changes).toBe(0);
    expect(tabs.activeTab).toBe('profile');
  });

  test('automatic activation moves selection with arrow keys and wraps', async () => {
    const tabs = await mount(html`
      <ds-tabs>
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing" disabled>Billing</ds-tab>
        <ds-tab slot="tab" name="team">Team</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
        <ds-tab-panel name="team">Team panel</ds-tab-panel>
      </ds-tabs>
    `);
    const items = queryTabs(tabs);
    items[0]?.focus();

    await userEvent.keyboard('{ArrowRight}');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('team');
    expect(document.activeElement).toBe(items[2]);

    await userEvent.keyboard('{ArrowRight}');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('profile');

    await userEvent.keyboard('{End}');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('team');

    await userEvent.keyboard('{Home}');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('profile');
  });

  test('manual activation moves focus until Enter or Space', async () => {
    const tabs = await mount(html`
      <ds-tabs activation="manual">
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    const items = queryTabs(tabs);
    items[0]?.focus();

    await userEvent.keyboard('{ArrowRight}');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('profile');
    expect(document.activeElement).toBe(items[1]);

    await userEvent.keyboard('{Enter}');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('billing');
  });

  test('uses vertical arrow keys when orientation is vertical', async () => {
    const tabs = await mount(html`
      <ds-tabs orientation="vertical">
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    queryTabs(tabs)[0]?.focus();
    await userEvent.keyboard('{ArrowDown}');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('billing');
    expect(tabs.shadowRoot?.querySelector('[part="tablist"]')?.getAttribute('aria-orientation')).toBe(
      'vertical',
    );
  });

  test('selectTab() activates a named tab', async () => {
    const tabs = await mount(html`
      <ds-tabs>
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    tabs.selectTab('billing');
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('billing');
  });

  test('resyncs after a dynamic slotchange', async () => {
    const tabs = await mount(html`
      <ds-tabs>
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
      </ds-tabs>
    `);
    const tab = document.createElement('ds-tab') as DsTab;
    tab.slot = 'tab';
    tab.name = 'billing';
    tab.textContent = 'Billing';
    const panel = document.createElement('ds-tab-panel') as DsTabPanel;
    panel.name = 'billing';
    panel.textContent = 'Billing panel';
    tabs.append(tab, panel);
    await tab.updateComplete;
    await panel.updateComplete;
    await tabs.updateComplete;

    tab.click();
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('billing');
    expect(panel.active).toBe(true);
  });

  test('keeps boolean hidden on inactive panels by default', async () => {
    const tabs = await mount(html`
      <ds-tabs>
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    expect(queryPanels(tabs)[1]?.getAttribute('hidden')).toBe('');
  });

  test('uses hidden=until-found and activates the matching tab on beforematch', async () => {
    const tabs = await mount(html`
      <ds-tabs hidden-until-found label="Account">
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab slot="tab" name="secret" disabled>Secret</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Findable billing history</ds-tab-panel>
        <ds-tab-panel name="secret">Secret panel</ds-tab-panel>
      </ds-tabs>
    `);
    const panels = queryPanels(tabs);
    const events: DsTabChangeEventDetail[] = [];
    tabs.addEventListener('ds-tab-change', (event) => {
      events.push((event as CustomEvent<DsTabChangeEventDetail>).detail);
    });

    expect(panels[0]?.hasAttribute('hidden')).toBe(false);
    expect(panels[1]?.getAttribute('hidden')).toBe('until-found');
    expect(panels[2]?.getAttribute('hidden')).toBe('until-found');

    panels[2]?.dispatchEvent(new Event('beforematch', { cancelable: true }));
    await tabs.updateComplete;
    expect(tabs.activeTab).toBe('profile');
    expect(events).toHaveLength(0);
    expect(panels[2]?.getAttribute('hidden')).toBe('until-found');

    panels[1]?.dispatchEvent(new Event('beforematch', { cancelable: true }));
    await tabs.updateComplete;
    await Promise.all(queryPanels(tabs).map((panel) => panel.updateComplete));
    expect(tabs.activeTab).toBe('billing');
    expect(panels[1]?.active).toBe(true);
    expect(panels[1]?.hasAttribute('hidden')).toBe(false);
    expect(panels[0]?.getAttribute('hidden')).toBe('until-found');
    expect(events).toHaveLength(1);
    expect(events[0]?.name).toBe('billing');
    expect(events[0]?.previousName).toBe('profile');

    tabs.selectTab('profile');
    await tabs.updateComplete;
    await Promise.all(queryPanels(tabs).map((panel) => panel.updateComplete));
    expect(queryPanels(tabs)[1]?.getAttribute('hidden')).toBe('until-found');

    const results = await axe.run(tabs);
    expect(results.violations).toEqual([]);
  });

  test('honors hidden-until-found on a single panel', async () => {
    const tabs = await mount(html`
      <ds-tabs>
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing" hidden-until-found>Billing panel</ds-tab-panel>
      </ds-tabs>
    `);
    expect(queryPanels(tabs)[1]?.getAttribute('hidden')).toBe('until-found');
  });

  test('shows overflow buttons only when the horizontal tablist overflows', async () => {
    const tabs = await mount(html`
      <ds-tabs label="Overflow" style="width: 12rem; max-width: 12rem;">
        <ds-tab slot="tab" name="profile">Profile details</ds-tab>
        <ds-tab slot="tab" name="billing">Billing history</ds-tab>
        <ds-tab slot="tab" name="team">Team members</ds-tab>
        <ds-tab slot="tab" name="security">Security settings</ds-tab>
        <ds-tab slot="tab" name="notifications">Notification preferences</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
        <ds-tab-panel name="team">Team panel</ds-tab-panel>
        <ds-tab-panel name="security">Security panel</ds-tab-panel>
        <ds-tab-panel name="notifications">Notifications panel</ds-tab-panel>
      </ds-tabs>
    `);
    await waitForOverflow(tabs);

    const tablist = tablistOf(tabs);
    const prev = scrollButton(tabs, 'Previous tabs');
    const next = scrollButton(tabs, 'Next tabs');
    expect(tablist.scrollWidth).toBeGreaterThan(tablist.clientWidth);
    expect(prev.hidden).toBe(false);
    expect(next.hidden).toBe(false);
    expect(prev.disabled).toBe(true);
    expect(next.disabled).toBe(false);

    const results = await axe.run(tabs);
    expect(results.violations).toEqual([]);
  });

  test('scroll controls shift the tablist and disable at the bounds', async () => {
    const tabs = await mount(html`
      <ds-tabs label="Overflow" style="width: 12rem; max-width: 12rem;">
        <ds-tab slot="tab" name="profile">Profile details</ds-tab>
        <ds-tab slot="tab" name="billing">Billing history</ds-tab>
        <ds-tab slot="tab" name="team">Team members</ds-tab>
        <ds-tab slot="tab" name="security">Security settings</ds-tab>
        <ds-tab slot="tab" name="notifications">Notification preferences</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
        <ds-tab-panel name="team">Team panel</ds-tab-panel>
        <ds-tab-panel name="security">Security panel</ds-tab-panel>
        <ds-tab-panel name="notifications">Notifications panel</ds-tab-panel>
      </ds-tabs>
    `);
    await waitForOverflow(tabs);

    const tablist = tablistOf(tabs);
    const prev = scrollButton(tabs, 'Previous tabs');
    const next = scrollButton(tabs, 'Next tabs');
    const start = tablist.scrollLeft;
    next.click();
    await waitForScrollChange(tablist, start);
    expect(tablist.scrollLeft).toBeGreaterThan(start);
    expect(prev.disabled).toBe(false);

    tablist.scrollLeft = tablist.scrollWidth - tablist.clientWidth;
    tablist.dispatchEvent(new Event('scroll'));
    await waitForButtonState(next, true);
    expect(next.disabled).toBe(true);
    expect(prev.disabled).toBe(false);

    const end = tablist.scrollLeft;
    prev.click();
    await waitForScrollChange(tablist, end);
    expect(tablist.scrollLeft).toBeLessThan(end);
  });

  test('keyboard navigation scrolls the focused tab into view', async () => {
    const tabs = await mount(html`
      <ds-tabs label="Overflow" style="width: 12rem; max-width: 12rem;">
        <ds-tab slot="tab" name="profile">Profile details</ds-tab>
        <ds-tab slot="tab" name="billing">Billing history</ds-tab>
        <ds-tab slot="tab" name="team">Team members</ds-tab>
        <ds-tab slot="tab" name="security">Security settings</ds-tab>
        <ds-tab slot="tab" name="notifications">Notification preferences</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
        <ds-tab-panel name="team">Team panel</ds-tab-panel>
        <ds-tab-panel name="security">Security panel</ds-tab-panel>
        <ds-tab-panel name="notifications">Notifications panel</ds-tab-panel>
      </ds-tabs>
    `);
    await waitForOverflow(tabs);

    const tablist = tablistOf(tabs);
    const items = queryTabs(tabs);
    items[0]?.focus();
    const start = tablist.scrollLeft;

    await userEvent.keyboard('{End}');
    await tabs.updateComplete;
    await waitForScrollChange(tablist, start);
    expect(tabs.activeTab).toBe('notifications');
    expect(document.activeElement).toBe(items[4]);
    await waitForTabVisible(tablist, items[4]);
    expect(isTabVisible(tablist, items[4])).toBe(true);

    await userEvent.keyboard('{Home}');
    await tabs.updateComplete;
    await waitForTabVisible(tablist, items[0]);
    expect(tabs.activeTab).toBe('profile');
    expect(isTabVisible(tablist, items[0])).toBe(true);

    tabs.selectTab('notifications');
    await tabs.updateComplete;
    await waitForTabVisible(tablist, items[4]);
    expect(isTabVisible(tablist, items[4])).toBe(true);
  });

  test('keeps vertical orientation free of overflow scrolling', async () => {
    const tabs = await mount(html`
      <ds-tabs orientation="vertical" label="Vertical" style="width: 12rem; max-width: 12rem;">
        <ds-tab slot="tab" name="profile">Profile details</ds-tab>
        <ds-tab slot="tab" name="billing">Billing history</ds-tab>
        <ds-tab slot="tab" name="team">Team members</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
        <ds-tab-panel name="team">Team panel</ds-tab-panel>
      </ds-tabs>
    `);
    await tabs.updateComplete;
    const prev = scrollButton(tabs, 'Previous tabs');
    const next = scrollButton(tabs, 'Next tabs');
    expect(prev.hidden).toBe(true);
    expect(next.hidden).toBe(true);
    expect(getComputedStyle(tablistOf(tabs)).overflowX).not.toBe('auto');
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const tabs = await mount(html`
      <ds-tabs label="Account settings">
        <ds-tab slot="tab" name="profile">Profile</ds-tab>
        <ds-tab slot="tab" name="billing">Billing</ds-tab>
        <ds-tab-panel name="profile">Profile panel</ds-tab-panel>
        <ds-tab-panel name="billing">Billing panel</ds-tab-panel>
      </ds-tabs>
    `);

    applyTheme('light');
    const light = await axe.run(tabs);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await tabs.updateComplete;
    await Promise.all(queryTabs(tabs).map((tab) => tab.updateComplete));
    await new Promise((resolve) => {
      setTimeout(resolve, 200);
    });
    const dark = await axe.run(tabs);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
  });

  test('does not hijack outer tab selection when pressing arrow keys inside nested tabs', async () => {
    const outer = await mount(html`
      <ds-tabs id="outer-tabs" label="Outer">
        <ds-tab slot="tab" name="examples">Examples</ds-tab>
        <ds-tab slot="tab" name="api">API</ds-tab>
        <ds-tab-panel name="examples">
          <ds-tabs id="inner-tabs" label="Inner">
            <ds-tab slot="tab" name="vanilla">Vanilla</ds-tab>
            <ds-tab slot="tab" name="angular">Angular</ds-tab>
            <ds-tab-panel name="vanilla">Vanilla snippet</ds-tab-panel>
            <ds-tab-panel name="angular">Angular snippet</ds-tab-panel>
          </ds-tabs>
        </ds-tab-panel>
        <ds-tab-panel name="api">API table</ds-tab-panel>
      </ds-tabs>
    `);
    const inner = outer.querySelector('#inner-tabs') as DsTabs;
    await inner.updateComplete;
    const vanillaTab = inner.querySelector('ds-tab[name="vanilla"]') as DsTab;
    const angularTab = inner.querySelector('ds-tab[name="angular"]') as DsTab;
    await Promise.all([vanillaTab.updateComplete, angularTab.updateComplete]);

    vanillaTab.focus();
    await userEvent.keyboard('{ArrowRight}');
    await Promise.all([outer.updateComplete, inner.updateComplete]);

    expect(inner.activeTab).toBe('angular');
    expect(outer.activeTab).toBe('examples');
    expect(document.activeElement).toBe(angularTab);
  });
});
