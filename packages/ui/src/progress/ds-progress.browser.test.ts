import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsProgress } from './ds-progress.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-progress');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-progress did not render');
  }
  await (element as DsProgress).updateComplete;
  return element as DsProgress;
}

function progressbar(element: DsProgress): HTMLElement {
  const bar = element.shadowRoot?.querySelector('[role="progressbar"]');
  if (!(bar instanceof HTMLElement)) {
    throw new Error('progressbar missing from shadow root');
  }
  return bar;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-progress', () => {
  test('clamps determinate values and exposes aria-valuenow/min/max', async () => {
    const element = await mount(
      html`<ds-progress label="Upload" value="150" min="0" max="100"></ds-progress>`,
    );
    const bar = progressbar(element);
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
    const indicator = element.shadowRoot?.querySelector('[part="indicator"]');
    if (!(indicator instanceof HTMLElement)) {
      throw new Error('indicator missing');
    }
    expect(indicator.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(indicator.getBoundingClientRect().height).toBeGreaterThan(0);

    element.value = -10;
    await element.updateComplete;
    expect(progressbar(element).getAttribute('aria-valuenow')).toBe('0');
  });

  test('guards max <= min as 0%', async () => {
    const element = await mount(
      html`<ds-progress label="Broken range" value="40" min="10" max="10"></ds-progress>`,
    );
    const indicator = element.shadowRoot?.querySelector('[part="indicator"]');
    if (!(indicator instanceof HTMLElement)) {
      throw new Error('indicator missing');
    }
    expect(indicator.style.width).toBe('0%');
    expect(progressbar(element).getAttribute('aria-valuenow')).toBe('10');
  });

  test('omits aria-valuenow when value is omitted or indeterminate is set', async () => {
    const omitted = await mount(html`<ds-progress label="Loading"></ds-progress>`);
    expect(progressbar(omitted).hasAttribute('aria-valuenow')).toBe(false);

    omitted.value = 40;
    omitted.indeterminate = true;
    await omitted.updateComplete;
    expect(progressbar(omitted).hasAttribute('aria-valuenow')).toBe(false);
  });

  test('names the progressbar from the label property and label slot', async () => {
    const propertyLabel = await mount(html`<ds-progress label="Saving" value="20"></ds-progress>`);
    expect(progressbar(propertyLabel).getAttribute('aria-label')).toBe('Saving');
  });

  test('names the progressbar from the label slot', async () => {
    const slotted = await mount(html`
      <ds-progress value="20">
        <span slot="label">Uploading files</span>
      </ds-progress>
    `);
    await slotted.updateComplete;
    const bar = progressbar(slotted);
    expect(bar.getAttribute('aria-labelledby')).toBeTruthy();
    expect(bar.hasAttribute('aria-label')).toBe(false);
    const slot = slotted.shadowRoot?.querySelector('slot[name="label"]');
    expect(slot).toBeInstanceOf(HTMLSlotElement);
    expect(
      (slot as HTMLSlotElement).assignedNodes({ flatten: true })[0]?.textContent,
    ).toContain('Uploading files');
  });

  test('shows percentage text when show-value is set in determinate mode', async () => {
    const element = await mount(
      html`<ds-progress label="Upload" value="42" show-value></ds-progress>`,
    );
    const value = element.shadowRoot?.querySelector('[part="value"]');
    expect(value?.hasAttribute('hidden')).toBe(false);
    expect(value?.textContent?.trim()).toBe('42%');
  });

  test('renders bar and ring variants', async () => {
    const bar = await mount(html`<ds-progress label="Bar" value="30"></ds-progress>`);
    expect(bar.shadowRoot?.querySelector('.track')).toBeTruthy();
    expect(bar.shadowRoot?.querySelector('svg.ring')).toBeFalsy();

    bar.variant = 'ring';
    await bar.updateComplete;
    expect(bar.shadowRoot?.querySelector('svg.ring')).toBeTruthy();
    const circle = bar.shadowRoot?.querySelector('circle.indicator');
    expect(circle?.getAttribute('stroke-dasharray')).toBeTruthy();
    expect(circle?.getAttribute('stroke-dashoffset')).toBeTruthy();
  });

  test('includes a reduced-motion rule that disables continuous animation', async () => {
    const element = await mount(html`<ds-progress label="Loading"></ds-progress>`);
    const cssText = Array.from(element.shadowRoot?.adoptedStyleSheets ?? [])
      .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
      .join('\n');
    const styleText =
      cssText ||
      Array.from(element.shadowRoot?.querySelectorAll('style') ?? [])
        .map((style) => style.textContent ?? '')
        .join('\n');
    expect(styleText).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(styleText).toMatch(/animation:[^;]*none/);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-progress value="64" show-value>
        <span slot="label">Storage used</span>
      </ds-progress>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
