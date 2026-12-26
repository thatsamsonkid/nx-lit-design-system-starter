import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type {
  DsSidebar,
  DsSidebarCloseRequestEventDetail,
  DsSidebarCollapseChangeEventDetail,
  DsSidebarOpenChangeEventDetail,
} from './ds-sidebar.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-sidebar');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-sidebar did not render');
  }
  await (element as DsSidebar).updateComplete;
  return element as DsSidebar;
}

function dialogOf(sidebar: DsSidebar): HTMLDialogElement {
  const dialog = sidebar.shadowRoot?.querySelector('dialog');
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error('native dialog missing');
  }
  return dialog;
}

function navOf(sidebar: DsSidebar): HTMLElement {
  const nav = sidebar.shadowRoot?.querySelector('nav');
  if (!(nav instanceof HTMLElement)) {
    throw new Error('nav landmark missing');
  }
  return nav;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

const slottedNav = html`
  <ds-sidebar label="Primary">
    <strong slot="header">Acme</strong>
    <a href="#overview">Overview</a>
    <a href="#tokens">Tokens</a>
    <button slot="footer" type="button">Sign out</button>
  </ds-sidebar>
`;

describe('ds-sidebar', () => {
  test('renders a rail landmark with header, default, and footer slots', async () => {
    const sidebar = await mount(slottedNav);
    expect(sidebar.mode).toBe('rail');
    expect(sidebar.shadowRoot?.querySelector('aside')).toBeTruthy();
    expect(navOf(sidebar).getAttribute('aria-label')).toBe('Primary');
    expect(sidebar.querySelector('[slot="header"]')?.textContent).toBe('Acme');
    expect(sidebar.querySelector('a[href="#overview"]')).toBeTruthy();
    expect(sidebar.querySelector('[slot="footer"]')?.textContent).toBe('Sign out');
    await expect.element(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  });

  test('falls back to the default navigation label when blank', async () => {
    const sidebar = await mount(html`<ds-sidebar label="   "></ds-sidebar>`);
    expect(navOf(sidebar).getAttribute('aria-label')).toBe('Sidebar navigation');
  });

  test('toggles collapsed rail state and fires ds-collapse-change', async () => {
    const sidebar = await mount(html`
      <ds-sidebar collapsible label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const details: DsSidebarCollapseChangeEventDetail[] = [];
    sidebar.addEventListener('ds-collapse-change', (event) => {
      details.push((event as CustomEvent<DsSidebarCollapseChangeEventDetail>).detail);
    });

    const toggle = sidebar.shadowRoot?.querySelector('[part="toggle-button"]');
    if (!(toggle instanceof HTMLButtonElement)) {
      throw new Error('toggle button missing');
    }
    expect(toggle.hidden).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Collapse sidebar');

    toggle.click();
    await sidebar.updateComplete;
    expect(sidebar.collapsed).toBe(true);
    expect(sidebar.hasAttribute('collapsed')).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe('Expand sidebar');
    expect(details).toEqual([{ collapsed: true, source: 'toggle' }]);

    sidebar.collapsed = false;
    await sidebar.updateComplete;
    expect(details.at(-1)).toEqual({ collapsed: false, source: 'api' });
  });

  test('keeps collapsed rail content inside the host width', async () => {
    const sidebar = await mount(html`
      <ds-sidebar collapsible collapsed label="Primary">
        <strong slot="header">Acme</strong>
        <a href="#overview">Overview</a>
        <button slot="footer" type="button">Sign out</button>
      </ds-sidebar>
    `);
    const hostBox = sidebar.getBoundingClientRect();
    const header = sidebar.shadowRoot?.querySelector('[part="header"]');
    const headerContent = sidebar.shadowRoot?.querySelector('.header-content');
    const toggle = sidebar.shadowRoot?.querySelector('[part="toggle-button"]');
    const nav = sidebar.shadowRoot?.querySelector('[part="nav"]');
    expect(hostBox.width).toBeLessThanOrEqual(80);
    expect(header?.getBoundingClientRect().width).toBeLessThanOrEqual(hostBox.width + 1);
    expect(nav?.getBoundingClientRect().width).toBeLessThanOrEqual(hostBox.width + 1);
    expect(headerContent).toBeTruthy();
    expect(getComputedStyle(headerContent as Element).display).toBe('none');
    expect(headerContent?.getBoundingClientRect().width ?? 0).toBe(0);
    if (!(toggle instanceof HTMLElement) || !(header instanceof HTMLElement)) {
      throw new Error('collapsed header controls missing');
    }
    const toggleBox = toggle.getBoundingClientRect();
    const headerBox = header.getBoundingClientRect();
    expect(toggleBox.left).toBeGreaterThanOrEqual(headerBox.left - 1);
    expect(toggleBox.right).toBeLessThanOrEqual(headerBox.right + 1);
    expect(toggleBox.width).toBeGreaterThan(0);
  });

  test('hides an empty collapsed rail header when the rail is not collapsible', async () => {
    const sidebar = await mount(html`
      <ds-sidebar collapsed label="Primary">
        <strong slot="header">Acme</strong>
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const header = sidebar.shadowRoot?.querySelector('[part="header"]');
    expect(header?.hasAttribute('hidden')).toBe(true);
  });

  test('uses a complementary landmark in rail mode and a dialog landmark in drawer mode', async () => {
    const rail = await mount(html`
      <ds-sidebar label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    expect(rail.shadowRoot?.querySelector('aside[part="sidebar"]')).toBeTruthy();

    render(html`
      <ds-sidebar mode="drawer" open label="Primary">
        <a href="#tokens">Tokens</a>
      </ds-sidebar>
    `);
    const drawer = document.querySelector('ds-sidebar[mode="drawer"]') as DsSidebar;
    await drawer.updateComplete;
    expect(drawer.shadowRoot?.querySelector('aside')).toBeNull();
    expect(drawer.shadowRoot?.querySelector('div[part="sidebar"]')).toBeTruthy();
    expect(dialogOf(drawer).open).toBe(true);
    drawer.close();
  });

  test('reflects side="end" for host styling', async () => {
    const sidebar = await mount(html`
      <ds-sidebar side="end" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    expect(sidebar.side).toBe('end');
    expect(sidebar.getAttribute('side')).toBe('end');
    const aside = sidebar.shadowRoot?.querySelector('aside');
    expect(aside).toBeTruthy();
  });

  test('opens and closes the drawer through show() and close()', async () => {
    const sidebar = await mount(html`
      <ds-sidebar mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const opens: DsSidebarOpenChangeEventDetail[] = [];
    sidebar.addEventListener('ds-open-change', (event) => {
      opens.push((event as CustomEvent<DsSidebarOpenChangeEventDetail>).detail);
    });

    sidebar.show();
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(true);
    expect(dialogOf(sidebar).open).toBe(true);
    expect(opens).toEqual([{ open: true, source: 'api' }]);

    sidebar.close();
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(false);
    expect(dialogOf(sidebar).open).toBe(false);
    expect(opens.at(-1)).toEqual({ open: false, source: 'api' });
  });

  test('syncs the open property and attribute in drawer mode', async () => {
    const sidebar = await mount(html`
      <ds-sidebar mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    sidebar.open = true;
    await sidebar.updateComplete;
    expect(sidebar.hasAttribute('open')).toBe(true);
    expect(dialogOf(sidebar).open).toBe(true);

    sidebar.open = false;
    await sidebar.updateComplete;
    expect(sidebar.hasAttribute('open')).toBe(false);
    expect(dialogOf(sidebar).open).toBe(false);
  });

  test('closes on Escape and restores focus', async () => {
    render(html`
      <button id="open-drawer" type="button">Open</button>
      <ds-sidebar mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const trigger = document.querySelector('#open-drawer') as HTMLButtonElement;
    const sidebar = document.querySelector('ds-sidebar') as DsSidebar;
    await sidebar.updateComplete;
    trigger.focus();
    sidebar.show();
    await sidebar.updateComplete;

    await userEvent.keyboard('{Escape}');
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  test('closes on backdrop pointerdown and click of the dialog itself', async () => {
    const sidebar = await mount(html`
      <ds-sidebar mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    sidebar.show();
    await sidebar.updateComplete;
    const dialog = dialogOf(sidebar);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(false);
  });

  test('blocks user dismissal when dismissible is false', async () => {
    const sidebar = await mount(html`
      <ds-sidebar mode="drawer" label="Primary" dismissible="false">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    sidebar.show();
    await sidebar.updateComplete;
    await userEvent.keyboard('{Escape}');
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(true);

    const dialog = dialogOf(sidebar);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(true);

    const closeButton = sidebar.shadowRoot?.querySelector('[part="close-button"]');
    expect(closeButton?.hasAttribute('hidden')).toBe(true);
    sidebar.close();
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(false);
  });

  test('lets ds-request-close cancel closing', async () => {
    const sidebar = await mount(html`
      <ds-sidebar mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    sidebar.addEventListener('ds-request-close', (event) => {
      event.preventDefault();
    });
    sidebar.show();
    await sidebar.updateComplete;
    sidebar.close();
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(true);
    expect(dialogOf(sidebar).open).toBe(true);
  });

  test('records the close source on ds-request-close', async () => {
    const sidebar = await mount(html`
      <ds-sidebar mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const sources: DsSidebarCloseRequestEventDetail['source'][] = [];
    sidebar.addEventListener('ds-request-close', (event) => {
      sources.push((event as CustomEvent<DsSidebarCloseRequestEventDetail>).detail.source);
    });
    sidebar.show();
    await sidebar.updateComplete;
    const closeButton = sidebar.shadowRoot?.querySelector('[part="close-button"]');
    if (!(closeButton instanceof HTMLButtonElement)) {
      throw new Error('close button missing');
    }
    expect(closeButton.getAttribute('aria-label')).toBe('Close sidebar');
    closeButton.click();
    await sidebar.updateComplete;
    expect(sources).toEqual(['close-button']);
    expect(sidebar.open).toBe(false);
  });

  test('restores focus to the previously focused element', async () => {
    render(html`
      <button id="open-drawer" type="button">Open</button>
      <ds-sidebar mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const trigger = document.querySelector('#open-drawer') as HTMLButtonElement;
    const sidebar = document.querySelector('ds-sidebar') as DsSidebar;
    await sidebar.updateComplete;
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    sidebar.show();
    await sidebar.updateComplete;
    sidebar.close();
    await sidebar.updateComplete;
    expect(document.activeElement).toBe(trigger);
  });

  test('tabs through slotted navigation links', async () => {
    const sidebar = await mount(html`
      <ds-sidebar label="Primary">
        <a id="nav-overview" href="#overview">Overview</a>
        <a id="nav-tokens" href="#tokens">Tokens</a>
      </ds-sidebar>
    `);
    const overview = document.querySelector('#nav-overview') as HTMLAnchorElement;
    const tokens = document.querySelector('#nav-tokens') as HTMLAnchorElement;
    overview.focus();
    expect(document.activeElement).toBe(overview);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(tokens);
    expect(sidebar.contains(tokens)).toBe(true);
  });

  test('keeps Tab focus inside the open drawer', async () => {
    const sidebar = await mount(html`
      <ds-sidebar mode="drawer" label="Primary">
        <a id="drawer-overview" href="#overview">Overview</a>
        <a id="drawer-tokens" href="#tokens">Tokens</a>
      </ds-sidebar>
    `);
    sidebar.show();
    await sidebar.updateComplete;
    const overview = document.querySelector('#drawer-overview') as HTMLAnchorElement;
    const tokens = document.querySelector('#drawer-tokens') as HTMLAnchorElement;
    const closeButton = sidebar.shadowRoot?.querySelector('[part="close-button"]');
    if (!(closeButton instanceof HTMLButtonElement)) {
      throw new Error('close button missing');
    }
    closeButton.focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(overview);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(tokens);
    await userEvent.keyboard('{Tab}');
    expect(sidebar.shadowRoot?.activeElement).toBe(closeButton);
    sidebar.close();
  });

  test('has no axe-core violations for rail and open drawer in light and dark themes', async () => {
    const rail = await mount(html`
      <ds-sidebar collapsible label="Primary">
        <strong slot="header">Acme</strong>
        <a href="#overview">Overview</a>
        <a href="#tokens">Tokens</a>
      </ds-sidebar>
    `);
    applyTheme('light');
    const lightRail = await axe.run(rail);
    expect(lightRail.violations).toEqual([]);

    applyTheme('dark');
    await rail.updateComplete;
    const darkRail = await axe.run(rail);
    expect(darkRail.violations).toEqual([]);
    applyTheme('light');

    render(html`
      <ds-sidebar mode="drawer" open label="Primary">
        <strong slot="header">Acme</strong>
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const drawer = document.querySelector('ds-sidebar[mode="drawer"]') as DsSidebar;
    await drawer.updateComplete;
    expect(dialogOf(drawer).open).toBe(true);
    await expect.element(page.getByRole('dialog', { name: 'Primary' })).toBeVisible();

    const lightDrawer = await axe.run(drawer);
    expect(lightDrawer.violations).toEqual([]);
    applyTheme('dark');
    await drawer.updateComplete;
    const darkDrawer = await axe.run(drawer);
    expect(darkDrawer.violations).toEqual([]);
    applyTheme('light');
    drawer.close();
  });

  test('closes and restores focus when switching from drawer mode to rail mode while open', async () => {
    render(html`
      <button id="sidebar-opener" type="button">Open</button>
      <ds-sidebar id="mode-switch-sidebar" mode="drawer" label="Primary">
        <a href="#overview">Overview</a>
      </ds-sidebar>
    `);
    const opener = document.querySelector('#sidebar-opener') as HTMLButtonElement;
    const sidebar = document.querySelector('#mode-switch-sidebar') as DsSidebar;
    await sidebar.updateComplete;

    opener.focus();
    sidebar.show();
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(true);
    expect(dialogOf(sidebar).open).toBe(true);

    sidebar.mode = 'rail';
    await sidebar.updateComplete;
    expect(sidebar.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });
});
