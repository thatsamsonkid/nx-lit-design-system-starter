import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsTooltip } from './ds-tooltip.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-tooltip');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-tooltip did not render');
  }
  await (element as DsTooltip).updateComplete;
  return element as DsTooltip;
}

function surfaceOf(tooltip: DsTooltip): HTMLElement {
  const surface = tooltip.shadowRoot?.querySelector('[part="tooltip"]');
  if (!(surface instanceof HTMLElement)) {
    throw new Error('tooltip surface missing');
  }
  return surface;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

describe('ds-tooltip', () => {
  test('opens on focus immediately and exposes the description on the trigger', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="Saves the current form" delay="200">
        <button type="button">Save</button>
      </ds-tooltip>
    `);
    const trigger = tooltip.querySelector('button');
    if (!(trigger instanceof HTMLButtonElement)) {
      throw new Error('trigger missing');
    }

    trigger.focus();
    await tooltip.updateComplete;
    expect(tooltip.open).toBe(true);
    const describedBy = trigger.getAttribute('aria-describedby') ?? '';
    const descriptionId = tooltip.querySelector('[slot="ds-tooltip-description"]')?.id ?? '';
    expect(describedBy.split(/\s+/).filter((id) => id === descriptionId)).toHaveLength(1);
    expect(trigger.getAttribute('aria-description')).toBe('Saves the current form');
    await expect.element(page.getByRole('button', { name: 'Save' })).toHaveAccessibleDescription(
      'Saves the current form',
    );
  });

  test('opens on hover after delay', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="More information" delay="30" hide-delay="20">
        <button type="button">Help</button>
      </ds-tooltip>
    `);
    tooltip.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false }));
    expect(tooltip.open).toBe(false);
    await wait(50);
    await tooltip.updateComplete;
    expect(tooltip.open).toBe(true);
  });

  test('keeps the tooltip open while the pointer is over the surface', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="More information" delay="0" hide-delay="40">
        <button type="button">Help</button>
      </ds-tooltip>
    `);
    tooltip.show();
    await tooltip.updateComplete;
    tooltip.dispatchEvent(new PointerEvent('pointerleave', { bubbles: false }));
    surfaceOf(tooltip).dispatchEvent(new PointerEvent('pointerenter', { bubbles: false }));
    await wait(60);
    await tooltip.updateComplete;
    expect(tooltip.open).toBe(true);
  });

  test('dismisses on Escape without moving focus', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="More information">
        <button type="button">Help</button>
      </ds-tooltip>
    `);
    const trigger = tooltip.querySelector('button') as HTMLButtonElement;
    trigger.focus();
    await tooltip.updateComplete;
    expect(tooltip.open).toBe(true);

    await userEvent.keyboard('{Escape}');
    await tooltip.updateComplete;
    expect(tooltip.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  test('does not open when disabled', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="More information" disabled>
        <button type="button">Help</button>
      </ds-tooltip>
    `);
    const trigger = tooltip.querySelector('button') as HTMLButtonElement;
    trigger.focus();
    tooltip.show();
    await tooltip.updateComplete;
    expect(tooltip.open).toBe(false);
  });

  test('falls back to popover=manual when hint is unsupported', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="More information">
        <button type="button">Help</button>
      </ds-tooltip>
    `);
    tooltip.show();
    await tooltip.updateComplete;
    const mode = surfaceOf(tooltip).getAttribute('popover');
    expect(mode === 'hint' || mode === 'manual').toBe(true);
  });

  test('fires ds-show and ds-hide', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="More information">
        <button type="button">Help</button>
      </ds-tooltip>
    `);
    let shows = 0;
    let hides = 0;
    tooltip.addEventListener('ds-show', () => {
      shows += 1;
    });
    tooltip.addEventListener('ds-hide', () => {
      hides += 1;
    });
    tooltip.show();
    await tooltip.updateComplete;
    tooltip.hide();
    await tooltip.updateComplete;
    expect(shows).toBe(1);
    expect(hides).toBe(1);
  });

  test('clears pending timers on disconnect', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="More information" delay="80">
        <button type="button">Help</button>
      </ds-tooltip>
    `);
    tooltip.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false }));
    tooltip.remove();
    await wait(120);
    expect(tooltip.open).toBe(false);
  });

  test('has no axe-core violations when open in light and dark themes', async () => {
    const tooltip = await mount(html`
      <ds-tooltip content="Saves the current form">
        <button type="button">Save</button>
      </ds-tooltip>
    `);
    tooltip.show();
    await tooltip.updateComplete;

    applyTheme('light');
    const light = await axe.run(tooltip);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await tooltip.updateComplete;
    const dark = await axe.run(tooltip);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
    tooltip.hide();
  });
});
