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
});
