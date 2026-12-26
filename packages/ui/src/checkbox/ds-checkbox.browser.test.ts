import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsCheckbox } from './ds-checkbox.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-checkbox');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-checkbox did not render');
  }
  await (element as DsCheckbox).updateComplete;
  return element as DsCheckbox;
}

function innerInput(element: DsCheckbox): HTMLInputElement {
  const input = element.shadowRoot?.querySelector('input');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('native checkbox missing from shadow root');
  }
  return input;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-checkbox', () => {
  test('exposes checked, unchecked, and indeterminate mixed state', async () => {
    const element = await mount(html`<ds-checkbox>Accept terms</ds-checkbox>`);
    expect(innerInput(element).checked).toBe(false);
    await expect.element(page.getByRole('checkbox', { name: 'Accept terms' })).toBeVisible();

    element.checked = true;
    await element.updateComplete;
    expect(innerInput(element).checked).toBe(true);
    expect(element.hasAttribute('checked')).toBe(false);

    element.indeterminate = true;
    await element.updateComplete;
    expect(innerInput(element).indeterminate).toBe(true);
    expect(innerInput(element).matches(':indeterminate')).toBe(true);
  });

  test('Space clears indeterminate and toggles, Enter does not toggle', async () => {
    const element = await mount(html`<ds-checkbox>Keyboard</ds-checkbox>`);
    element.indeterminate = true;
    await element.updateComplete;

    innerInput(element).focus();
    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(element.indeterminate).toBe(false);
    expect(element.checked).toBe(true);

    await userEvent.keyboard('{Enter}');
    await element.updateComplete;
    expect(element.checked).toBe(true);
  });

  test('re-enables the inner input after disabled flips true to false', async () => {
    const element = await mount(
      html`<form><ds-checkbox>Subscribe</ds-checkbox></form>`,
    );

    element.disabled = true;
    await element.updateComplete;
    expect(innerInput(element).disabled).toBe(true);

    element.disabled = false;
    await element.updateComplete;
    expect(element.disabled).toBe(false);
    expect(element.hasAttribute('disabled')).toBe(false);
    expect(innerInput(element).disabled).toBe(false);
  });

  test('does not dispatch ds-change when disabled', async () => {
    const element = await mount(html`<ds-checkbox disabled>Nope</ds-checkbox>`);
    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });

    innerInput(element).click();
    expect(changes).toBe(0);
    expect(element.checked).toBe(false);
  });

  test('stays focusable when readonly, blocks toggling, preserves mixed state, and still submits', async () => {
    render(html`
      <form id="check-readonly-form">
        <ds-checkbox name="agree" value="yes" checked readonly>Agree</ds-checkbox>
      </form>
    `);
    const element = document.querySelector('ds-checkbox') as DsCheckbox;
    const form = document.querySelector('#check-readonly-form') as HTMLFormElement;
    await element.updateComplete;
    const input = innerInput(element);
    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });

    expect(element.hasAttribute('readonly')).toBe(true);
    expect(input.disabled).toBe(false);
    expect(input.getAttribute('aria-readonly')).toBe('true');
    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(input);

    input.click();
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(changes).toBe(0);

    input.focus();
    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(changes).toBe(0);
    expect(new FormData(form).get('agree')).toBe('yes');

    element.indeterminate = true;
    await element.updateComplete;
    input.click();
    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(element.indeterminate).toBe(true);
    expect(innerInput(element).indeterminate).toBe(true);
    expect(changes).toBe(0);
  });

  test('includes name=value in FormData only when checked and resets to defaultChecked', async () => {
    render(html`
      <form id="check-form">
        <ds-checkbox name="agree" value="yes" checked>Agree</ds-checkbox>
      </form>
    `);
    const element = document.querySelector('ds-checkbox') as DsCheckbox;
    const form = document.querySelector('#check-form') as HTMLFormElement;
    await element.updateComplete;

    expect(element.checked).toBe(true);
    expect(new FormData(form).get('agree')).toBe('yes');

    element.checked = false;
    await element.updateComplete;
    expect(element.hasAttribute('checked')).toBe(true);
    expect(new FormData(form).get('agree')).toBeNull();

    form.reset();
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(new FormData(form).get('agree')).toBe('yes');
  });

  test('fails required validation until checked', async () => {
    const element = await mount(html`<ds-checkbox required>Required</ds-checkbox>`);
    expect(element.checkValidity()).toBe(false);
    expect(element.validity.valueMissing).toBe(true);
    expect(element.reportValidity()).toBe(false);

    element.checked = true;
    await element.updateComplete;
    expect(element.checkValidity()).toBe(true);
  });

  test('honors formDisabledCallback from a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-checkbox name="news">Newsletter</ds-checkbox>
        </fieldset>
      </form>
    `);
    const element = document.querySelector('ds-checkbox') as DsCheckbox;
    await element.updateComplete;
    expect(innerInput(element).disabled).toBe(true);

    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });
    innerInput(element).click();
    expect(changes).toBe(0);
    expect(element.hasAttribute('disabled')).toBe(false);
    applyTheme('light');
    expect(getComputedStyle(element).opacity).toBe('0.5');
    const base = element.shadowRoot?.querySelector('.base');
    if (!(base instanceof HTMLElement)) {
      throw new Error('checkbox base missing');
    }
    expect(getComputedStyle(base).cursor).toBe('not-allowed');
  });

  test('resets to the HTML attribute default after a pre-connect property write', async () => {
    const form = document.createElement('form');
    const element = document.createElement('ds-checkbox');
    element.checked = true;
    form.append(element);
    document.body.append(form);
    await element.updateComplete;

    expect(element.checked).toBe(true);
    form.reset();
    await element.updateComplete;
    expect(element.checked).toBe(false);
    form.remove();
  });

  test('clears custom validity on form reset', async () => {
    render(html`
      <form id="check-reset-validity">
        <ds-checkbox name="agree" checked>Agree</ds-checkbox>
      </form>
    `);
    const element = document.querySelector('ds-checkbox') as DsCheckbox;
    const form = document.querySelector('#check-reset-validity') as HTMLFormElement;
    await element.updateComplete;

    element.setCustomValidity('msg');
    expect(element.validity.customError).toBe(true);
    form.reset();
    await element.updateComplete;
    expect(element.validity.customError).toBe(false);
  });

  test('delegates focus to the native checkbox', async () => {
    const element = await mount(html`<ds-checkbox>Focusable</ds-checkbox>`);
    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(innerInput(element));
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-checkbox>
        Accessible checkbox
        <span slot="help">Optional helper</span>
      </ds-checkbox>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
