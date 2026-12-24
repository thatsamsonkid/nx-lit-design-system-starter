import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import { DsPagination, type DsPageChangeDetail } from './ds-pagination.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-pagination');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-pagination did not render');
  }
  await (element as DsPagination).updateComplete;
  return element as DsPagination;
}

function nav(element: DsPagination): HTMLElement {
  const landmark = element.shadowRoot?.querySelector('nav');
  if (!(landmark instanceof HTMLElement)) {
    throw new Error('nav landmark missing from shadow root');
  }
  return landmark;
}

function buttons(element: DsPagination): HTMLButtonElement[] {
  return Array.from(element.shadowRoot?.querySelectorAll('button') ?? []);
}

function pageButtons(element: DsPagination): HTMLButtonElement[] {
  return Array.from(
    element.shadowRoot?.querySelectorAll('button[data-pagination="page"]') ?? [],
  ) as HTMLButtonElement[];
}

function control(element: DsPagination, name: string): HTMLButtonElement {
  const button = element.shadowRoot?.querySelector(`button[data-pagination="${name}"]`);
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing ${name} button`);
  }
  return button;
}

function visibleSequence(element: DsPagination): string[] {
  const items = Array.from(element.shadowRoot?.querySelectorAll('.pages li') ?? []);
  return items.map((item) => {
    const ellipsis = item.querySelector('.ellipsis');
    if (ellipsis) {
      return '…';
    }
    return item.textContent?.trim() ?? '';
  });
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-pagination', () => {
  test('exposes a named nav landmark, list, and aria-current page', async () => {
    const element = await mount(
      html`<ds-pagination page="2" total-pages="5" label="Results pages"></ds-pagination>`,
    );
    expect(nav(element).getAttribute('aria-label')).toBe('Results pages');
    expect(element.shadowRoot?.querySelector('ul')).toBeTruthy();
    const current = pageButtons(element).find(
      (button) => button.getAttribute('aria-current') === 'page',
    );
    expect(current?.textContent?.trim()).toBe('2');
    await expect.element(page.getByRole('navigation', { name: 'Results pages' })).toBeVisible();
  });

  test('falls back to the Pagination label when blank', async () => {
    const element = await mount(html`<ds-pagination label="   " total-pages="3"></ds-pagination>`);
    expect(nav(element).getAttribute('aria-label')).toBe('Pagination');
  });

  test('windows ellipsis for small, start, middle, and end ranges', async () => {
    const element = await mount(html`<ds-pagination page="1" total-pages="5"></ds-pagination>`);
    expect(visibleSequence(element)).toEqual(['1', '2', '3', '4', '5']);
    expect(element.shadowRoot?.querySelector('.ellipsis')).toBeNull();

    element.totalPages = 10;
    element.page = 1;
    await element.updateComplete;
    expect(visibleSequence(element)).toEqual(['1', '2', '3', '4', '5', '…', '10']);

    element.page = 5;
    await element.updateComplete;
    expect(visibleSequence(element)).toEqual(['1', '…', '4', '5', '6', '…', '10']);

    element.page = 10;
    await element.updateComplete;
    expect(visibleSequence(element)).toEqual(['1', '…', '6', '7', '8', '9', '10']);

    const ellipsis = element.shadowRoot?.querySelectorAll('.ellipsis') ?? [];
    expect(ellipsis.length).toBeGreaterThan(0);
    for (const node of ellipsis) {
      expect(node.getAttribute('aria-hidden')).toBe('true');
      expect(node.closest('button')).toBeNull();
    }
  });

  test('honors custom siblingCount and boundaryCount', async () => {
    const element = await mount(html`
      <ds-pagination
        page="10"
        total-pages="20"
        sibling-count="2"
        boundary-count="1"
      ></ds-pagination>
    `);
    expect(visibleSequence(element)).toEqual([
      '1',
      '…',
      '8',
      '9',
      '10',
      '11',
      '12',
      '…',
      '20',
    ]);

    element.siblingCount = 1;
    element.boundaryCount = 2;
    await element.updateComplete;
    expect(visibleSequence(element)).toEqual([
      '1',
      '2',
      '…',
      '9',
      '10',
      '11',
      '…',
      '19',
      '20',
    ]);
  });

  test('derives pages from totalItems and pageSize', async () => {
    const derived = await mount(html`
      <ds-pagination page="1" total-items="120" page-size="20" total-pages="99"></ds-pagination>
    `);
    expect(derived.effectiveTotalPages).toBe(6);
    expect(pageButtons(derived).map((button) => button.textContent?.trim())).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ]);
  });

  test('uses explicit totalPages when totalItems is omitted', async () => {
    const explicit = await mount(html`
      <ds-pagination page="1" total-pages="4"></ds-pagination>
    `);
    expect(explicit.effectiveTotalPages).toBe(4);
    expect(pageButtons(explicit).map((button) => button.textContent?.trim())).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);
  });

  test('clamps out-of-range page values without throwing', async () => {
    const element = await mount(html`<ds-pagination page="0" total-pages="4"></ds-pagination>`);
    expect(element.page).toBe(1);

    element.page = 99;
    await element.updateComplete;
    expect(element.page).toBe(4);
  });

  test('navigates with page, previous, next, first, and last controls', async () => {
    const element = await mount(html`
      <ds-pagination page="3" total-pages="8" show-edges></ds-pagination>
    `);
    const events: DsPageChangeDetail[] = [];
    element.addEventListener('ds-page-change', (event) => {
      events.push((event as CustomEvent<DsPageChangeDetail>).detail);
    });

    pageButtons(element)
      .find((button) => button.textContent?.trim() === '4')
      ?.click();
    await element.updateComplete;
    expect(element.page).toBe(4);
    expect(events[0]?.page).toBe(4);
    expect(events[0]?.previousPage).toBe(3);
    expect(events[0]?.originalEvent).toBeInstanceOf(Event);

    control(element, 'prev').click();
    await element.updateComplete;
    expect(element.page).toBe(3);

    control(element, 'next').click();
    await element.updateComplete;
    expect(element.page).toBe(4);

    control(element, 'first').click();
    await element.updateComplete;
    expect(element.page).toBe(1);
    expect(control(element, 'first').disabled).toBe(true);
    expect(control(element, 'prev').disabled).toBe(true);

    control(element, 'last').click();
    await element.updateComplete;
    expect(element.page).toBe(8);
    expect(control(element, 'last').disabled).toBe(true);
    expect(control(element, 'next').disabled).toBe(true);
    expect(events.map((detail) => detail.page)).toEqual([4, 3, 4, 1, 8]);
  });

  test('does not fire ds-page-change for the current page, bounds, or disabled state', async () => {
    const element = await mount(html`
      <ds-pagination page="1" total-pages="3" show-edges></ds-pagination>
    `);
    let changes = 0;
    element.addEventListener('ds-page-change', () => {
      changes += 1;
    });

    pageButtons(element)[0]?.click();
    control(element, 'prev').click();
    control(element, 'first').click();
    expect(changes).toBe(0);
    expect(element.page).toBe(1);

    element.disabled = true;
    await element.updateComplete;
    control(element, 'next').click();
    pageButtons(element)[1]?.click();
    expect(changes).toBe(0);
    expect(element.page).toBe(1);
    expect(buttons(element).every((button) => button.disabled)).toBe(true);
  });

  test('renders compact readout and projects summary and page-size slots', async () => {
    const element = await mount(html`
      <ds-pagination compact page="2" total-pages="9">
        <span slot="summary">Showing 21–40 of 180</span>
        <label slot="page-size">
          Rows
          <select>
            <option>20</option>
          </select>
        </label>
      </ds-pagination>
    `);
    expect(element.shadowRoot?.querySelector('.compact-readout')?.textContent).toContain(
      'Page 2 of 9',
    );
    expect(element.shadowRoot?.querySelector('ul')).toBeNull();
    expect(element.querySelector('[slot="summary"]')?.textContent).toContain('Showing 21–40 of 180');
    const summarySlot = element.shadowRoot?.querySelector('slot[name="summary"]');
    const pageSizeSlot = element.shadowRoot?.querySelector('slot[name="page-size"]');
    expect(summarySlot).toBeInstanceOf(HTMLSlotElement);
    expect(pageSizeSlot).toBeInstanceOf(HTMLSlotElement);
    expect((summarySlot as HTMLSlotElement).assignedElements().length).toBe(1);
    expect((pageSizeSlot as HTMLSlotElement).assignedElements().length).toBe(1);
    expect(element.shadowRoot?.querySelector('[part="summary"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(element.shadowRoot?.querySelector('[part="page-size"]')?.hasAttribute('hidden')).toBe(
      false,
    );
  });

  test('keeps focus on an enabled compact control at the first and last pages', async () => {
    const element = await mount(
      html`<ds-pagination compact page="2" total-pages="3"></ds-pagination>`,
    );
    const next = control(element, 'next');
    next.focus();
    next.click();
    await element.updateComplete;
    expect(element.page).toBe(3);
    expect(control(element, 'next').disabled).toBe(true);
    expect(element.shadowRoot?.activeElement).toBe(control(element, 'prev'));

    const previous = control(element, 'prev');
    previous.click();
    await element.updateComplete;
    previous.click();
    await element.updateComplete;
    expect(element.page).toBe(1);
    expect(control(element, 'prev').disabled).toBe(true);
    expect(element.shadowRoot?.activeElement).toBe(control(element, 'next'));
  });

  test('activates the focused page button with Enter and Space', async () => {
    const element = await mount(html`<ds-pagination page="1" total-pages="4"></ds-pagination>`);
    const events: number[] = [];
    element.addEventListener('ds-page-change', (event) => {
      events.push((event as CustomEvent<DsPageChangeDetail>).detail.page);
    });

    const pageTwo = page.getByRole('button', { name: 'Page 2' });
    await pageTwo.click();
    events.length = 0;
    element.page = 1;
    await element.updateComplete;

    (await pageTwo.element()).focus();
    await userEvent.keyboard('{Enter}');
    await element.updateComplete;
    expect(element.page).toBe(2);

    element.page = 1;
    await element.updateComplete;
    const pageThree = page.getByRole('button', { name: 'Page 3' });
    (await pageThree.element()).focus();
    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(element.page).toBe(3);
    expect(events).toEqual([2, 3]);
  });

  test('includes focus-visible and forced-colors styling', async () => {
    const element = await mount(html`<ds-pagination total-pages="3"></ds-pagination>`);
    const cssText = Array.from(element.shadowRoot?.adoptedStyleSheets ?? [])
      .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
      .join('\n');
    const styles =
      cssText ||
      Array.from(element.shadowRoot?.querySelectorAll('style') ?? [])
        .map((style) => style.textContent ?? '')
        .join('\n');
    expect(styles).toMatch(/:focus-visible/);
    expect(styles).toMatch(/--ds-color-focus/);
    expect(styles).toMatch(/forced-colors:\s*active/);
  });

  test('constructs without throwing', () => {
    expect(() => new DsPagination()).not.toThrow();
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-pagination page="4" total-pages="12" show-edges>
        <span slot="summary">Showing 61–80 of 240</span>
      </ds-pagination>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
