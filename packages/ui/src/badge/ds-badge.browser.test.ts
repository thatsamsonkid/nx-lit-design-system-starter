import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsBadge, DsBadgeVariant } from './ds-badge.js';

const variants: DsBadgeVariant[] = [
  'neutral',
  'accent',
  'success',
  'warning',
  'danger',
  'info',
];

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-badge');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-badge did not render');
  }
  await (element as DsBadge).updateComplete;
  return element as DsBadge;
}

function innerBase(element: DsBadge): HTMLSpanElement {
  const base = element.shadowRoot?.querySelector('[part="base"]');
  if (!(base instanceof HTMLSpanElement)) {
    throw new Error('badge base missing from shadow root');
  }
  return base;
}

describe('ds-badge', () => {
  test('renders a presentational label with default and icon-start slots', async () => {
    const element = await mount(html`
      <ds-badge>
        <span slot="icon-start" aria-hidden="true">●</span>
        Ready
      </ds-badge>
    `);

    expect(element.shadowRoot).toBeTruthy();
    expect(innerBase(element).querySelector('slot:not([name])')).toBeTruthy();
    expect(innerBase(element).querySelector('slot[name="icon-start"]')).toBeTruthy();
    expect(element.textContent).toContain('Ready');
    expect(element.getAttribute('role')).toBeNull();
    expect(element.hasAttribute('aria-live')).toBe(false);
    expect(innerBase(element).getAttribute('role')).toBeNull();
  });

  test('defaults to subtle neutral md and reflects variant, size, pill, and subtle', async () => {
    const element = await mount(html`<ds-badge>Draft</ds-badge>`);

    expect(element.variant).toBe('neutral');
    expect(element.size).toBe('md');
    expect(element.pill).toBe(false);
    expect(element.subtle).toBe(true);

    element.variant = 'success';
    element.size = 'sm';
    element.pill = true;
    element.subtle = false;
    await element.updateComplete;

    expect(element.getAttribute('variant')).toBe('success');
    expect(element.getAttribute('size')).toBe('sm');
    expect(element.hasAttribute('pill')).toBe(true);
    expect(element.getAttribute('subtle')).toBe('false');
    expect(element.subtle).toBe(false);
  });

  test('keeps subtle true when the attribute is omitted after upgrade', async () => {
    const element = await mount(html`<ds-badge variant="warning">Queued</ds-badge>`);
    expect(element.subtle).toBe(true);
    expect(getComputedStyle(innerBase(element)).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('renders every variant in subtle and solid modes', async () => {
    render(html`
      <div>
        ${variants.map(
          (variant) => html`
            <ds-badge variant=${variant}>${variant} subtle</ds-badge>
            <ds-badge variant=${variant} subtle="false">${variant} solid</ds-badge>
          `,
        )}
      </div>
    `);

    const badges = [...document.querySelectorAll('ds-badge')] as DsBadge[];
    expect(badges).toHaveLength(variants.length * 2);
    for (const badge of badges) {
      await badge.updateComplete;
      expect(badge.textContent?.trim().length).toBeGreaterThan(0);
    }
  });

  test('applies pill radius and size tokens', async () => {
    const element = await mount(html`<ds-badge pill size="sm">Pill</ds-badge>`);
    const styles = getComputedStyle(innerBase(element));
    expect(styles.borderRadius === '9999px' || Number.parseFloat(styles.borderRadius) > 16).toBe(
      true,
    );
    expect(Number.parseFloat(styles.fontSize)).toBeLessThan(14);
  });

  test('applies --ds-* token values to the rendered label', async () => {
    document.documentElement.style.setProperty('--ds-color-success', 'rgb(12, 34, 56)');
    const element = await mount(
      html`<ds-badge variant="success" subtle="false">Token</ds-badge>`,
    );
    const styles = getComputedStyle(innerBase(element));

    expect(styles.backgroundColor).toBe('rgb(12, 34, 56)');
    document.documentElement.style.removeProperty('--ds-color-success');
  });

  test('has no axe-core violations for every variant in light and dark themes', async () => {
    render(html`
      <div>
        ${variants.map(
          (variant) => html`
            <ds-badge variant=${variant}>${variant} subtle</ds-badge>
            <ds-badge variant=${variant} subtle="false">${variant} solid</ds-badge>
          `,
        )}
        <ds-badge size="sm">Small</ds-badge>
        <ds-badge pill>Pill</ds-badge>
        <ds-badge>
          <span slot="icon-start" aria-hidden="true">●</span>
          Icon
        </ds-badge>
      </div>
    `);

    const root = document.querySelector('div');
    if (!(root instanceof HTMLElement)) {
      throw new Error('badge fixture missing');
    }

    document.documentElement.setAttribute('data-theme', 'light');
    document.body.style.background = 'var(--ds-color-bg)';
    document.body.style.color = 'var(--ds-color-fg)';
    const light = await axe.run(root);
    expect(light.violations).toEqual([]);

    document.documentElement.setAttribute('data-theme', 'dark');
    const dark = await axe.run(root);
    expect(dark.violations).toEqual([]);
    document.documentElement.setAttribute('data-theme', 'light');
  });
});
