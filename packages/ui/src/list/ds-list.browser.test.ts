import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsList } from './ds-list.js';
import type { DsListItem, DsListItemSelectEventDetail } from './ds-list-item.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-list');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-list did not render');
  }
  await (element as DsList).updateComplete;
  const items = queryItems(element as DsList);
  await Promise.all(items.map((item) => item.updateComplete));
  return element as DsList;
}

function queryItems(list: DsList): DsListItem[] {
  return Array.from(list.querySelectorAll('ds-list-item')) as DsListItem[];
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-list', () => {
  test('exposes list and listitem roles across shadow roots', async () => {
    const list = await mount(html`
      <ds-list>
        <ds-list-item>Inbox</ds-list-item>
        <ds-list-item>Drafts</ds-list-item>
      </ds-list>
    `);
    const container = list.shadowRoot?.querySelector('[part="base"]');
    expect(container?.getAttribute('role')).toBe('list');
    for (const item of queryItems(list)) {
      expect(item.getAttribute('role')).toBe('listitem');
    }

    await expect.element(page.getByRole('list')).toBeVisible();
    const listItems = page.getByRole('listitem');
    await expect.element(listItems.nth(0)).toBeVisible();
    await expect.element(listItems.nth(1)).toBeVisible();
    expect(document.querySelectorAll('ds-list-item[role="listitem"]')).toHaveLength(2);
  });

  test('renders variants, density, and optional slots', async () => {
    const list = await mount(html`
      <ds-list variant="divided" density="compact">
        <ds-list-item>
          <span slot="leading">★</span>
          Inbox
          <span slot="description">12 unread</span>
          <span slot="trailing">Now</span>
        </ds-list-item>
      </ds-list>
    `);
    expect(list.variant).toBe('divided');
    expect(list.density).toBe('compact');
    const item = queryItems(list)[0]!;
    await item.updateComplete;
    expect(item.shadowRoot?.querySelector('[part="leading"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(item.shadowRoot?.querySelector('[part="trailing"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(item.textContent).toContain('12 unread');
  });

  test('collapses empty optional slot wrappers', async () => {
    const list = await mount(html`
      <ds-list>
        <ds-list-item>Plain row</ds-list-item>
      </ds-list>
    `);
    const item = queryItems(list)[0]!;
    await item.updateComplete;
    expect(item.shadowRoot?.querySelector('[part="leading"]')?.hasAttribute('hidden')).toBe(
      true,
    );
    expect(item.shadowRoot?.querySelector('[part="trailing"]')?.hasAttribute('hidden')).toBe(
      true,
    );
  });

  test('applies compact density, divided and bordered separators, and ordered markers without parent selectors', async () => {
    render(html`
      <ds-list id="compact-divided" density="compact" variant="divided">
        <ds-list-item>Inbox</ds-list-item>
        <ds-list-item>Drafts</ds-list-item>
      </ds-list>
      <ds-list id="bordered-comfortable" variant="bordered">
        <ds-list-item>First</ds-list-item>
        <ds-list-item>Second</ds-list-item>
      </ds-list>
    `);
    const compact = document.querySelector('#compact-divided') as DsList;
    const bordered = document.querySelector('#bordered-comfortable') as DsList;
    await compact.updateComplete;
    await bordered.updateComplete;
    const compactItems = queryItems(compact);
    const borderedItems = queryItems(bordered);
    await Promise.all(
      [...compactItems, ...borderedItems].map((item) => item.updateComplete),
    );

    const compactBase = compactItems[0]?.shadowRoot?.querySelector('.base');
    if (!(compactBase instanceof HTMLElement)) {
      throw new Error('compact row missing');
    }
    expect(getComputedStyle(compactBase).paddingTop).toBe('8px');
    expect(getComputedStyle(compactBase).paddingLeft).toBe('12px');
    expect(getComputedStyle(compactItems[0]!).borderBottomWidth).toBe('1px');
    expect(getComputedStyle(compactItems[1]!).borderBottomWidth).toBe('0px');

    expect(getComputedStyle(borderedItems[0]!).borderBottomWidth).toBe('1px');
    const comfortableBase = borderedItems[0]?.shadowRoot?.querySelector('.base');
    if (!(comfortableBase instanceof HTMLElement)) {
      throw new Error('comfortable row missing');
    }
    expect(getComputedStyle(comfortableBase).paddingTop).toBe('12px');
    expect(getComputedStyle(comfortableBase).paddingLeft).toBe('16px');
  });

  test('renders numbered markers when ordered', async () => {
    const list = await mount(html`
      <ds-list ordered>
        <ds-list-item>First</ds-list-item>
        <ds-list-item>Second</ds-list-item>
      </ds-list>
    `);
    const marker = queryItems(list)[0]?.shadowRoot?.querySelector('.marker');
    if (!(marker instanceof HTMLElement)) {
      throw new Error('ordered marker missing');
    }
    expect(getComputedStyle(marker).display).not.toBe('none');
  });

  test('activates interactive button rows and link rows', async () => {
    const list = await mount(html`
      <ds-list>
        <ds-list-item interactive>Button row</ds-list-item>
        <ds-list-item href="#drafts" selected>Link row</ds-list-item>
        <ds-list-item>Static row</ds-list-item>
      </ds-list>
    `);
    const items = queryItems(list);
    const events: DsListItemSelectEventDetail[] = [];
    list.addEventListener('ds-item-select', (event) => {
      events.push((event as CustomEvent<DsListItemSelectEventDetail>).detail);
    });

    const button = items[0]?.shadowRoot?.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('interactive button missing');
    }
    button.click();
    expect(events).toHaveLength(1);

    const link = items[1]?.shadowRoot?.querySelector('a');
    if (!(link instanceof HTMLAnchorElement)) {
      throw new Error('link row missing');
    }
    expect(link.getAttribute('aria-current')).toBe('page');
    link.click();
    expect(events).toHaveLength(2);

    expect(items[2]?.shadowRoot?.querySelector('button')).toBeNull();
    expect(items[2]?.shadowRoot?.querySelector('a')).toBeNull();
    items[2]?.click();
    expect(events).toHaveLength(2);
  });

  test('suppresses ds-item-select and navigation when disabled', async () => {
    const list = await mount(html`
      <ds-list>
        <ds-list-item interactive disabled>Disabled button</ds-list-item>
        <ds-list-item href="#blocked" disabled>Disabled link</ds-list-item>
      </ds-list>
    `);
    const items = queryItems(list);
    let selects = 0;
    list.addEventListener('ds-item-select', () => {
      selects += 1;
    });

    const button = items[0]?.shadowRoot?.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('disabled button missing');
    }
    expect(button.disabled).toBe(true);
    button.click();

    const link = items[1]?.shadowRoot?.querySelector('a');
    if (!(link instanceof HTMLAnchorElement)) {
      throw new Error('disabled link missing');
    }
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.tabIndex).toBe(-1);
    link.click();
    expect(selects).toBe(0);
  });

  test('drops unsafe URL schemes from link list items', async () => {
    const list = await mount(html`
      <ds-list>
        <ds-list-item href="javascript:void(0)">Blocked</ds-list-item>
        <ds-list-item href="https://example.com">Allowed</ds-list-item>
      </ds-list>
    `);
    const items = queryItems(list);
    expect(items[0]?.shadowRoot?.querySelector('a')?.hasAttribute('href')).toBe(false);
    expect(items[1]?.shadowRoot?.querySelector('a')?.getAttribute('href')).toBe(
      'https://example.com',
    );
  });

  test('activates interactive rows from the keyboard', async () => {
    const list = await mount(html`
      <ds-list>
        <ds-list-item interactive>Keyboard row</ds-list-item>
      </ds-list>
    `);
    const item = queryItems(list)[0]!;
    const button = item.shadowRoot?.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('interactive button missing');
    }
    let selects = 0;
    item.addEventListener('ds-item-select', () => {
      selects += 1;
    });
    button.focus();
    await userEvent.keyboard('{Enter}');
    expect(selects).toBe(1);
    await userEvent.keyboard(' ');
    expect(selects).toBe(2);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const list = await mount(html`
      <ds-list variant="bordered" aria-label="Mailbox">
        <ds-list-item>
          <span slot="leading">●</span>
          Inbox
          <span slot="description">Primary mailbox</span>
        </ds-list-item>
        <ds-list-item href="#sent">Sent</ds-list-item>
        <ds-list-item interactive>Archive</ds-list-item>
      </ds-list>
    `);

    applyTheme('light');
    const light = await axe.run(list);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await list.updateComplete;
    const dark = await axe.run(list);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
  });
});
