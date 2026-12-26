import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsAccordion } from './ds-accordion.js';
import type {
  DsAccordionItem,
  DsAccordionToggleEventDetail,
} from './ds-accordion-item.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-accordion');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-accordion did not render');
  }
  await (element as DsAccordion).updateComplete;
  const items = queryItems(element as DsAccordion);
  await Promise.all(items.map((item) => item.updateComplete));
  return element as DsAccordion;
}

function queryItems(accordion: DsAccordion): DsAccordionItem[] {
  return Array.from(accordion.querySelectorAll('ds-accordion-item')) as DsAccordionItem[];
}

function trigger(item: DsAccordionItem): HTMLButtonElement {
  const button = item.shadowRoot?.querySelector('[part="trigger"]');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('accordion trigger missing');
  }
  return button;
}

function panel(item: DsAccordionItem): HTMLElement {
  const region = item.shadowRoot?.querySelector('[part="panel"]');
  if (!(region instanceof HTMLElement)) {
    throw new Error('accordion panel missing');
  }
  return region;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-accordion', () => {
  test('opens one item at a time by default and fires ds-toggle', async () => {
    const accordion = await mount(html`
      <ds-accordion>
        <ds-accordion-item heading="First">First panel</ds-accordion-item>
        <ds-accordion-item heading="Second">Second panel</ds-accordion-item>
      </ds-accordion>
    `);
    const items = queryItems(accordion);
    const events: DsAccordionToggleEventDetail[] = [];
    accordion.addEventListener('ds-toggle', (event) => {
      events.push((event as CustomEvent<DsAccordionToggleEventDetail>).detail);
    });

    trigger(items[0]!).click();
    await items[0]!.updateComplete;
    expect(items[0]?.open).toBe(true);
    expect(trigger(items[0]!).getAttribute('aria-expanded')).toBe('true');
    expect(events[0]?.open).toBe(true);

    trigger(items[1]!).click();
    await Promise.all(items.map((item) => item.updateComplete));
    expect(items[1]?.open).toBe(true);
    expect(items[0]?.open).toBe(false);
  });

  test('keeps multiple items open when multiple is set', async () => {
    const accordion = await mount(html`
      <ds-accordion multiple>
        <ds-accordion-item heading="First">First panel</ds-accordion-item>
        <ds-accordion-item heading="Second">Second panel</ds-accordion-item>
      </ds-accordion>
    `);
    const items = queryItems(accordion);
    trigger(items[0]!).click();
    trigger(items[1]!).click();
    await Promise.all(items.map((item) => item.updateComplete));
    expect(items[0]?.open).toBe(true);
    expect(items[1]?.open).toBe(true);
  });

  test('propagates heading-level and wires aria ids inside the item shadow root', async () => {
    const accordion = await mount(html`
      <ds-accordion heading-level="2">
        <ds-accordion-item heading="Account">Panel</ds-accordion-item>
      </ds-accordion>
    `);
    const item = queryItems(accordion)[0]!;
    await item.updateComplete;
    expect(item.headingLevel).toBe(2);
    expect(item.shadowRoot?.querySelector('h2')).toBeTruthy();

    const button = trigger(item);
    const region = panel(item);
    expect(button.getAttribute('aria-controls')).toBe(region.id);
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('aria-labelledby')).toBe(button.id);
    expect(item.shadowRoot?.getElementById(button.id)).toBe(button);
    expect(item.shadowRoot?.getElementById(region.id)).toBe(region);
    expect(item.shadowRoot?.querySelector('[part="icon"]')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  test('keeps collapsed panel content inert and unfocusable', async () => {
    const accordion = await mount(html`
      <ds-accordion>
        <ds-accordion-item heading="First">
          <button id="inside-panel" type="button">Inside</button>
        </ds-accordion-item>
      </ds-accordion>
    `);
    const item = queryItems(accordion)[0]!;
    expect(panel(item).hasAttribute('inert')).toBe(true);

    const inner = accordion.querySelector('#inside-panel');
    if (!(inner instanceof HTMLButtonElement)) {
      throw new Error('inner button missing');
    }
    inner.focus();
    expect(document.activeElement).not.toBe(inner);

    trigger(item).click();
    await item.updateComplete;
    expect(panel(item).hasAttribute('inert')).toBe(false);
    inner.focus();
    expect(document.activeElement).toBe(inner);
  });

  test('toggles with Enter and Space and moves header focus with arrows', async () => {
    const accordion = await mount(html`
      <ds-accordion>
        <ds-accordion-item heading="First">First panel</ds-accordion-item>
        <ds-accordion-item heading="Second" disabled>Second panel</ds-accordion-item>
        <ds-accordion-item heading="Third">Third panel</ds-accordion-item>
      </ds-accordion>
    `);
    const items = queryItems(accordion);
    expect(trigger(items[0]!).tabIndex).toBe(0);
    expect(trigger(items[2]!).tabIndex).toBe(0);

    trigger(items[0]!).focus();
    await userEvent.keyboard('{Enter}');
    await items[0]!.updateComplete;
    expect(items[0]?.open).toBe(true);

    await userEvent.keyboard(' ');
    await items[0]!.updateComplete;
    expect(items[0]?.open).toBe(false);

    trigger(items[0]!).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(itemIsFocused(items[2]!)).toBe(true);

    await userEvent.keyboard('{ArrowUp}');
    expect(itemIsFocused(items[0]!)).toBe(true);

    await userEvent.keyboard('{End}');
    expect(itemIsFocused(items[2]!)).toBe(true);

    await userEvent.keyboard('{Home}');
    expect(itemIsFocused(items[0]!)).toBe(true);
  });

  test('does not fire ds-toggle when disabled', async () => {
    const accordion = await mount(html`
      <ds-accordion>
        <ds-accordion-item heading="Locked" disabled>Panel</ds-accordion-item>
      </ds-accordion>
    `);
    const item = queryItems(accordion)[0]!;
    let toggles = 0;
    item.addEventListener('ds-toggle', () => {
      toggles += 1;
    });
    item.toggle();
    trigger(item).click();
    expect(toggles).toBe(0);
    expect(item.open).toBe(false);
  });

  test('includes a reduced-motion rule for panel transitions', async () => {
    const accordion = await mount(html`
      <ds-accordion>
        <ds-accordion-item heading="First">Panel</ds-accordion-item>
      </ds-accordion>
    `);
    const item = queryItems(accordion)[0]!;
    const cssText = Array.from(item.shadowRoot?.adoptedStyleSheets ?? [])
      .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
      .join('\n');
    const styleText = item.shadowRoot?.querySelector('style')?.textContent ?? cssText;
    expect(styleText).toContain('prefers-reduced-motion: reduce');
    expect(styleText).toContain('grid-template-rows');
  });

  test('keeps default closed panels inert when hidden-until-found is unset', async () => {
    const accordion = await mount(html`
      <ds-accordion>
        <ds-accordion-item heading="First">First panel</ds-accordion-item>
      </ds-accordion>
    `);
    const item = queryItems(accordion)[0]!;
    expect(panel(item).hasAttribute('inert')).toBe(true);
    expect(panel(item).hasAttribute('hidden')).toBe(false);
  });

  test('uses hidden=until-found and expands on beforematch', async () => {
    const accordion = await mount(html`
      <ds-accordion hidden-until-found>
        <ds-accordion-item heading="First" open>First panel</ds-accordion-item>
        <ds-accordion-item heading="Second">Secret shipping details</ds-accordion-item>
        <ds-accordion-item heading="Locked" disabled>Locked panel</ds-accordion-item>
      </ds-accordion>
    `);
    const items = queryItems(accordion);
    const events: DsAccordionToggleEventDetail[] = [];
    accordion.addEventListener('ds-toggle', (event) => {
      events.push((event as CustomEvent<DsAccordionToggleEventDetail>).detail);
    });

    expect(panel(items[1]!).getAttribute('hidden')).toBe('until-found');
    expect(panel(items[1]!).hasAttribute('inert')).toBe(false);
    expect(panel(items[2]!).getAttribute('hidden')).toBe('until-found');

    panel(items[2]!).dispatchEvent(new Event('beforematch', { cancelable: true }));
    await items[2]!.updateComplete;
    expect(items[2]?.open).toBe(false);
    expect(events).toHaveLength(0);

    panel(items[1]!).dispatchEvent(new Event('beforematch', { cancelable: true }));
    await Promise.all(items.map((item) => item.updateComplete));
    expect(items[1]?.open).toBe(true);
    expect(items[0]?.open).toBe(false);
    expect(panel(items[1]!).hasAttribute('hidden')).toBe(false);
    expect(events).toHaveLength(1);
    expect(events[0]?.open).toBe(true);

    trigger(items[1]!).click();
    await items[1]!.updateComplete;
    expect(items[1]?.open).toBe(false);
    expect(panel(items[1]!).getAttribute('hidden')).toBe('until-found');

    const results = await axe.run(accordion);
    expect(results.violations).toEqual([]);
  });

  test('honors hidden-until-found on a single item', async () => {
    const accordion = await mount(html`
      <ds-accordion multiple>
        <ds-accordion-item heading="Plain">Plain panel</ds-accordion-item>
        <ds-accordion-item heading="Findable" hidden-until-found>Findable panel</ds-accordion-item>
      </ds-accordion>
    `);
    const items = queryItems(accordion);
    expect(panel(items[0]!).hasAttribute('inert')).toBe(true);
    expect(panel(items[0]!).hasAttribute('hidden')).toBe(false);
    expect(panel(items[1]!).getAttribute('hidden')).toBe('until-found');
    expect(panel(items[1]!).hasAttribute('inert')).toBe(false);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const accordion = await mount(html`
      <ds-accordion>
        <ds-accordion-item heading="Accessible first" open>
          First panel content
        </ds-accordion-item>
        <ds-accordion-item heading="Accessible second">Second panel content</ds-accordion-item>
      </ds-accordion>
    `);

    applyTheme('light');
    const light = await axe.run(accordion);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await accordion.updateComplete;
    const dark = await axe.run(accordion);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
    await expect.element(page.getByRole('button', { name: 'Accessible first' })).toBeVisible();
  });

  test('does not collapse an outer item or leak arrow keys from a nested accordion', async () => {
    const outer = await mount(html`
      <ds-accordion id="outer">
        <ds-accordion-item id="outer-1" heading="Outer 1" open>
          <ds-accordion id="inner">
            <ds-accordion-item id="inner-1" heading="Inner 1">Inner panel 1</ds-accordion-item>
            <ds-accordion-item id="inner-2" heading="Inner 2">Inner panel 2</ds-accordion-item>
          </ds-accordion>
        </ds-accordion-item>
        <ds-accordion-item id="outer-2" heading="Outer 2">Outer panel 2</ds-accordion-item>
      </ds-accordion>
    `);
    const outer1 = outer.querySelector('#outer-1') as DsAccordionItem;
    const outer2 = outer.querySelector('#outer-2') as DsAccordionItem;
    const inner1 = outer.querySelector('#inner-1') as DsAccordionItem;
    await Promise.all([outer1.updateComplete, outer2.updateComplete, inner1.updateComplete]);

    trigger(inner1).click();
    await Promise.all([outer1.updateComplete, inner1.updateComplete]);
    expect(inner1.open).toBe(true);
    expect(outer1.open).toBe(true);

    trigger(outer1).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(itemIsFocused(outer2)).toBe(true);
  });
});

function itemIsFocused(item: DsAccordionItem): boolean {
  return item.shadowRoot?.activeElement === trigger(item);
}
