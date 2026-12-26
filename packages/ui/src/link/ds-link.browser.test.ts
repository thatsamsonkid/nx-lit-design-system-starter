import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsLink } from './ds-link.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-link');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-link did not render');
  }
  await (element as DsLink).updateComplete;
  return element as DsLink;
}

function innerAnchor(element: DsLink): HTMLAnchorElement {
  const anchor = element.shadowRoot?.querySelector('a');
  if (!(anchor instanceof HTMLAnchorElement)) {
    throw new Error('native anchor missing from shadow root');
  }
  return anchor;
}

describe('ds-link', () => {
  test('renders default and icon slots through a native anchor in Shadow DOM', async () => {
    const element = await mount(html`
      <ds-link href="#docs">
        <span slot="icon-start" aria-hidden="true">★</span>
        Read the docs
        <span slot="icon-end" aria-hidden="true">→</span>
      </ds-link>
    `);

    expect(element.shadowRoot).toBeTruthy();
    expect(element.shadowRoot?.querySelector('slot:not([name])')).toBeTruthy();
    expect(element.shadowRoot?.querySelector('slot[name="icon-start"]')).toBeTruthy();
    expect(element.shadowRoot?.querySelector('slot[name="icon-end"]')).toBeTruthy();
    await expect.element(page.getByRole('link', { name: 'Read the docs' })).toBeVisible();
    expect(innerAnchor(element).getAttribute('href')).toBe('#docs');
    expect(element.textContent).toContain('Read the docs');
  });

  test('forwards href to the inner anchor', async () => {
    const element = await mount(html`<ds-link href="/guide">Guide</ds-link>`);
    expect(innerAnchor(element).getAttribute('href')).toBe('/guide');
  });

  test('defaults rel to noopener noreferrer for target=_blank without mutating rel', async () => {
    const element = await mount(
      html`<ds-link href="https://example.com" target="_blank">External</ds-link>`,
    );

    expect(element.rel).toBeUndefined();
    expect(element.hasAttribute('rel')).toBe(false);
    expect(innerAnchor(element).getAttribute('target')).toBe('_blank');
    expect(innerAnchor(element).getAttribute('rel')).toBe('noopener noreferrer');
  });

  test('preserves explicit rel and ensures noopener noreferrer when target=_blank', async () => {
    const element = await mount(
      html`<ds-link href="https://example.com" target="_blank" rel="nofollow">External</ds-link>`,
    );

    expect(element.rel).toBe('nofollow');
    expect(innerAnchor(element).getAttribute('rel')).toBe('nofollow noopener noreferrer');
  });

  test('drops unsafe URL schemes from the inner anchor href', async () => {
    const jsLink = await mount(html`<ds-link href="javascript:void(0)">Blocked</ds-link>`);
    expect(innerAnchor(jsLink).hasAttribute('href')).toBe(false);

    jsLink.href = '\tJaVa\nScRiPt:void(0)';
    await jsLink.updateComplete;
    expect(innerAnchor(jsLink).hasAttribute('href')).toBe(false);

    jsLink.href = 'data:text/html,hi';
    await jsLink.updateComplete;
    expect(innerAnchor(jsLink).hasAttribute('href')).toBe(false);

    jsLink.href = 'mailto:team@example.com';
    await jsLink.updateComplete;
    expect(innerAnchor(jsLink).getAttribute('href')).toBe('mailto:team@example.com');
  });

  test('forwards download when defined', async () => {
    const element = await mount(
      html`<ds-link href="/file.txt" download="notes.txt">Download</ds-link>`,
    );
    expect(innerAnchor(element).getAttribute('download')).toBe('notes.txt');
  });

  test('reflects variant, size, underline, href, target, and disabled', async () => {
    const element = await mount(
      html`<ds-link href="#reflect" variant="subtle" size="lg" underline="hover">Reflect</ds-link>`,
    );

    expect(element.variant).toBe('subtle');
    expect(element.size).toBe('lg');
    expect(element.underline).toBe('hover');
    expect(element.getAttribute('variant')).toBe('subtle');
    expect(element.getAttribute('size')).toBe('lg');
    expect(element.getAttribute('underline')).toBe('hover');
    expect(element.getAttribute('href')).toBe('#reflect');
    expect(element.getAttribute('target')).toBe('_self');

    element.variant = 'danger';
    element.size = 'sm';
    element.underline = 'none';
    element.target = '_blank';
    element.disabled = true;
    await element.updateComplete;

    expect(element.getAttribute('variant')).toBe('danger');
    expect(element.getAttribute('size')).toBe('sm');
    expect(element.getAttribute('underline')).toBe('none');
    expect(element.getAttribute('target')).toBe('_blank');
    expect(element.hasAttribute('disabled')).toBe(true);
  });

  test('omits href, sets aria-disabled, and stays out of tab order when disabled', async () => {
    const element = await mount(html`<ds-link href="#disabled" disabled>Disabled</ds-link>`);
    const anchor = innerAnchor(element);

    expect(anchor.hasAttribute('href')).toBe(false);
    expect(anchor.getAttribute('aria-disabled')).toBe('true');
    expect(anchor.getAttribute('tabindex')).toBe('-1');
  });

  test('fires cancelable composed ds-press on click', async () => {
    const element = await mount(html`<ds-link href="#press">Press me</ds-link>`);
    const events: CustomEvent[] = [];
    const onPress = (event: Event) => {
      event.preventDefault();
      events.push(event as CustomEvent);
    };
    document.body.addEventListener('ds-press', onPress);

    await page.getByRole('link', { name: 'Press me' }).click();
    document.body.removeEventListener('ds-press', onPress);

    expect(events).toHaveLength(1);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);
    expect(events[0]?.cancelable).toBe(true);
    expect(events[0]?.detail.originalEvent).toBeInstanceOf(Event);
    expect(element).toBeTruthy();
  });

  test('does not dispatch ds-press when disabled', async () => {
    const element = await mount(html`<ds-link href="#nope" disabled>Nope</ds-link>`);
    let presses = 0;
    element.addEventListener('ds-press', () => {
      presses += 1;
    });

    innerAnchor(element).click();
    expect(presses).toBe(0);
  });

  test('preventDefault on ds-press cancels navigation', async () => {
    const start = window.location.href;
    const element = await mount(html`<ds-link href="#cancelled-nav">Stay</ds-link>`);
    element.addEventListener('ds-press', (event) => {
      event.preventDefault();
    });

    innerAnchor(element).click();
    await element.updateComplete;

    expect(window.location.href).toBe(start);
    expect(window.location.hash).not.toBe('#cancelled-nav');
  });

  test('delegates focus to the native anchor', async () => {
    const element = await mount(html`<ds-link href="#focus">Focusable</ds-link>`);

    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(innerAnchor(element));
  });

  test('activates with Enter and does not treat Space as activation', async () => {
    await mount(html`<ds-link href="#keyboard">Keyboard</ds-link>`);
    let presses = 0;
    const onPress = (event: Event) => {
      event.preventDefault();
      presses += 1;
    };
    document.body.addEventListener('ds-press', onPress);

    const link = page.getByRole('link', { name: 'Keyboard' });
    (await link.element()).focus();
    await userEvent.keyboard('{Enter}');
    expect(presses).toBe(1);

    await userEvent.keyboard(' ');
    expect(presses).toBe(1);
    document.body.removeEventListener('ds-press', onPress);
  });

  test('applies --ds-* token values to the rendered control', async () => {
    document.documentElement.style.setProperty('--ds-color-accent', 'rgb(12, 34, 56)');
    const element = await mount(html`<ds-link href="#token">Token</ds-link>`);
    const styles = getComputedStyle(innerAnchor(element));

    expect(styles.color).toBe('rgb(12, 34, 56)');
    document.documentElement.style.removeProperty('--ds-color-accent');
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`<ds-link href="#a11y">Accessible link</ds-link>`);

    const applyTheme = (theme: 'light' | 'dark') => {
      document.documentElement.setAttribute('data-theme', theme);
      document.body.style.background = 'var(--ds-color-bg)';
      document.body.style.color = 'var(--ds-color-fg)';
    };

    applyTheme('light');
    const light = await axe.run(element);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    const dark = await axe.run(element);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
  });
});
