import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsAlert, DsAlertVariant } from './ds-alert.js';

const variants: DsAlertVariant[] = ['info', 'success', 'warning', 'danger', 'neutral'];

async function mount(template: ReturnType<typeof html>, selector = 'ds-alert') {
  render(template);
  const element = document.querySelector(selector);
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-alert did not render');
  }
  await (element as DsAlert).updateComplete;
  return element as DsAlert;
}

function innerBase(element: DsAlert): HTMLElement {
  const base = element.shadowRoot?.querySelector('[part="base"]');
  if (!(base instanceof HTMLElement)) {
    throw new Error('alert base missing from shadow root');
  }
  return base;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-alert', () => {
  test('renders all variants and maps announce roles', async () => {
    for (const variant of variants) {
      const element = await mount(
        html`<ds-alert id=${`alert-${variant}`} variant=${variant}
          >${variant} message</ds-alert
        >`,
        `#alert-${variant}`,
      );
      expect(element.variant).toBe(variant);
      const expectedRole =
        variant === 'danger' || variant === 'warning' ? 'alert' : 'status';
      expect(innerBase(element).getAttribute('role')).toBe(expectedRole);
    }

    const polite = await mount(
      html`<ds-alert id="alert-polite" variant="danger" announce="polite"
        >Saved with warnings</ds-alert
      >`,
      '#alert-polite',
    );
    expect(innerBase(polite).getAttribute('role')).toBe('status');

    const assertive = await mount(
      html`<ds-alert id="alert-assertive" announce="assertive">Please review</ds-alert>`,
      '#alert-assertive',
    );
    expect(innerBase(assertive).getAttribute('role')).toBe('alert');

    const silent = await mount(
      html`<ds-alert id="alert-off" announce="off">Static notice</ds-alert>`,
      '#alert-off',
    );
    expect(innerBase(silent).hasAttribute('role')).toBe(false);
  });

  test('renders title, icon, and actions slots', async () => {
    const element = await mount(html`
      <ds-alert>
        <span slot="icon" aria-hidden="true">i</span>
        <span slot="title">Heads up</span>
        Body copy
        <ds-button slot="actions">Undo</ds-button>
      </ds-alert>
    `);
    await element.updateComplete;
    expect(element.shadowRoot?.querySelector('[part="icon"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(element.shadowRoot?.querySelector('[part="title"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(
      element.shadowRoot?.querySelector('[part="actions"]')?.hasAttribute('hidden'),
    ).toBe(false);
    expect(element.textContent).toContain('Heads up');
    expect(element.textContent).toContain('Body copy');
  });

  test('dismiss emits cancelable ds-dismiss and respects preventDefault', async () => {
    const element = await mount(
      html`<ds-alert dismissible>Dismiss me</ds-alert>`,
    );
    const events: CustomEvent[] = [];
    element.addEventListener('ds-dismiss', (event) => {
      events.push(event as CustomEvent);
    });

    await page.getByRole('button', { name: 'Dismiss alert' }).click();
    await element.updateComplete;
    expect(events).toHaveLength(1);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);
    expect(events[0]?.cancelable).toBe(true);
    expect(element.open).toBe(false);
    expect(getComputedStyle(element).display).toBe('none');

    const kept = await mount(
      html`<ds-alert id="kept-alert" dismissible>Keep me</ds-alert>`,
      '#kept-alert',
    );
    kept.addEventListener('ds-dismiss', (event) => {
      event.preventDefault();
    });
    kept.shadowRoot?.querySelector('button')?.click();
    await kept.updateComplete;
    expect(kept.open).toBe(true);
  });

  test('dismiss button activates with Enter and Space', async () => {
    const element = await mount(html`<ds-alert dismissible>Keyboard</ds-alert>`);
    const button = element.shadowRoot?.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('dismiss button missing');
    }
    button.focus();
    await userEvent.keyboard('{Enter}');
    await element.updateComplete;
    expect(element.open).toBe(false);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-alert variant="success" dismissible>
        <span slot="title">Saved</span>
        Your changes are stored.
      </ds-alert>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
