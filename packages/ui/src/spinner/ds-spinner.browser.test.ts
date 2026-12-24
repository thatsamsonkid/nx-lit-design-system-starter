import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import { DsSpinner } from './ds-spinner.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-spinner');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-spinner did not render');
  }
  await (element as DsSpinner).updateComplete;
  return element as DsSpinner;
}

function statusRegion(element: DsSpinner): HTMLElement {
  const status = element.shadowRoot?.querySelector('[role="status"]');
  if (!(status instanceof HTMLElement)) {
    throw new Error('status region missing from shadow root');
  }
  return status;
}

function indicator(element: DsSpinner): SVGElement {
  const ring = element.shadowRoot?.querySelector('[part="indicator"]');
  if (!(ring instanceof SVGElement)) {
    throw new Error('indicator missing from shadow root');
  }
  return ring;
}

function styleText(element: DsSpinner): string {
  const cssText = Array.from(element.shadowRoot?.adoptedStyleSheets ?? [])
    .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
    .join('\n');
  return (
    cssText ||
    Array.from(element.shadowRoot?.querySelectorAll('style') ?? [])
      .map((style) => style.textContent ?? '')
      .join('\n')
  );
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-spinner', () => {
  test('exposes a polite status with the default Loading label', async () => {
    const element = await mount(html`<ds-spinner></ds-spinner>`);
    const status = statusRegion(element);
    expect(status.getAttribute('role')).toBe('status');
    expect(status.textContent).toContain('Loading');
    expect(element.shadowRoot?.querySelector('[role="progressbar"]')).toBeNull();
  });

  test('overrides the accessible label', async () => {
    const element = await mount(html`<ds-spinner label="Saving changes"></ds-spinner>`);
    expect(statusRegion(element).textContent).toContain('Saving changes');
  });

  test('falls back to Loading when the label is blank', async () => {
    const element = await mount(html`<ds-spinner label="   "></ds-spinner>`);
    expect(statusRegion(element).textContent).toContain('Loading');
  });

  test('reflects size and tone and keeps xs compact', async () => {
    const element = await mount(html`<ds-spinner size="xs"></ds-spinner>`);
    expect(element.getAttribute('size')).toBe('xs');
    expect(element.getAttribute('tone')).toBe('current');

    const xsBox = indicator(element).getBoundingClientRect();
    expect(xsBox.width).toBeGreaterThan(0);
    expect(xsBox.width).toBeLessThanOrEqual(20);
    expect(Math.abs(xsBox.width - xsBox.height)).toBeLessThan(1);

    const sizes = [
      ['sm', 20],
      ['md', 28],
      ['lg', 40],
    ] as const;
    let previous = xsBox.width;
    for (const [size, expected] of sizes) {
      element.size = size;
      await element.updateComplete;
      const box = indicator(element).getBoundingClientRect();
      expect(box.width).toBeGreaterThan(previous);
      expect(box.width).toBeCloseTo(expected, 0);
      previous = box.width;
    }
  });

  test('inherits host color when tone is current', async () => {
    render(html`
      <div style="color: rgb(220, 38, 38)">
        <ds-spinner tone="current"></ds-spinner>
      </div>
    `);
    const element = document.querySelector('ds-spinner');
    if (!(element instanceof HTMLElement)) {
      throw new Error('ds-spinner did not render');
    }
    await (element as DsSpinner).updateComplete;
    const arc = element.shadowRoot?.querySelector('.arc');
    if (!(arc instanceof SVGElement)) {
      throw new Error('arc missing');
    }
    expect(getComputedStyle(arc).stroke).toBe('rgb(220, 38, 38)');
  });

  test('includes a reduced-motion rule that disables continuous spin', async () => {
    const element = await mount(html`<ds-spinner></ds-spinner>`);
    const css = styleText(element);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/animation:[^;]*none/);
  });

  test('includes forced-colors styling', async () => {
    const element = await mount(html`<ds-spinner></ds-spinner>`);
    expect(styleText(element)).toMatch(/forced-colors:\s*active/);
  });

  test('constructs without throwing', () => {
    expect(() => new DsSpinner()).not.toThrow();
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`<ds-spinner></ds-spinner>`);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
