import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsCard, DsCardPadding, DsCardVariant } from './ds-card.js';

const variants: DsCardVariant[] = ['outlined', 'elevated', 'subtle'];
const paddings: DsCardPadding[] = ['none', 'sm', 'md', 'lg'];

async function mount(template: ReturnType<typeof html>, selector = 'ds-card') {
  render(template);
  const element = document.querySelector(selector);
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-card did not render');
  }
  await (element as DsCard).updateComplete;
  return element as DsCard;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-card', () => {
  test('reflects variant and padding and stays a non-interactive container', async () => {
    const element = await mount(html`<ds-card>Body</ds-card>`);
    expect(element.variant).toBe('outlined');
    expect(element.getAttribute('variant')).toBe('outlined');
    expect(element.hasAttribute('role')).toBe(false);
    expect(element.hasAttribute('tabindex')).toBe(false);

    for (const variant of variants) {
      element.variant = variant;
      await element.updateComplete;
      expect(element.getAttribute('variant')).toBe(variant);
    }

    for (const padding of paddings) {
      element.padding = padding;
      await element.updateComplete;
      expect(element.getAttribute('padding')).toBe(padding);
    }
  });

  test('collapses empty named slots and shows slotted regions', async () => {
    const empty = await mount(html`<ds-card>Only body</ds-card>`);
    expect(empty.shadowRoot?.querySelector('[part="media"]')?.hasAttribute('hidden')).toBe(
      true,
    );
    expect(empty.shadowRoot?.querySelector('[part="header"]')?.hasAttribute('hidden')).toBe(
      true,
    );
    expect(empty.shadowRoot?.querySelector('[part="footer"]')?.hasAttribute('hidden')).toBe(
      true,
    );

    const filled = await mount(
      html`
        <ds-card id="filled-card">
          <img
            slot="media"
            alt=""
            src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          />
          <h2 slot="header">Title</h2>
          Body copy
          <ds-link slot="footer" href="#card">Details</ds-link>
        </ds-card>
      `,
      '#filled-card',
    );
    await filled.updateComplete;
    expect(filled.shadowRoot?.querySelector('[part="media"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(filled.shadowRoot?.querySelector('[part="header"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(filled.shadowRoot?.querySelector('[part="footer"]')?.hasAttribute('hidden')).toBe(
      false,
    );
  });

  test('interactive cards expose hover and focus-within styles', async () => {
    const element = await mount(html`
      <ds-card interactive>
        <h2 slot="header">Interactive</h2>
        <ds-button>Open</ds-button>
      </ds-card>
    `);
    expect(element.interactive).toBe(true);
    const styleText = [...(element.shadowRoot?.adoptedStyleSheets ?? [])]
      .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
      .join('\n');
    expect(styleText).toContain('interactive');
    expect(styleText).toContain('focus-within');
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-card>
        <h2 slot="header">Account</h2>
        Manage your profile.
        <ds-button slot="footer">Edit</ds-button>
      </ds-card>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
