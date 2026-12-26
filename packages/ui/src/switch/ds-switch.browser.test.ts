import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsSwitch } from './ds-switch.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-switch');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-switch did not render');
  }
  await (element as DsSwitch).updateComplete;
  return element as DsSwitch;
}

function innerButton(element: DsSwitch): HTMLButtonElement {
  const button = element.shadowRoot?.querySelector('button');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('switch button missing from shadow root');
  }
  return button;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-switch', () => {
  test('exposes role=switch and aria-checked', async () => {
    const element = await mount(html`<ds-switch>Airplane mode</ds-switch>`);
    const button = innerButton(element);

    expect(button.getAttribute('role')).toBe('switch');
    expect(button.getAttribute('aria-checked')).toBe('false');
    await expect.element(page.getByRole('switch', { name: 'Airplane mode' })).toBeVisible();

    element.checked = true;
    await element.updateComplete;
    expect(button.getAttribute('aria-checked')).toBe('true');
    expect(element.hasAttribute('checked')).toBe(false);
  });

  test('toggles with click, Space, and Enter', async () => {
    const element = await mount(html`<ds-switch>Toggle</ds-switch>`);
    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });

    await page.getByRole('switch', { name: 'Toggle' }).click();
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(changes).toBe(1);

    innerButton(element).focus();
    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(element.checked).toBe(false);

    await userEvent.keyboard('{Enter}');
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(changes).toBe(3);
  });

  test('clicking the label toggles exactly once', async () => {
    const element = await mount(html`<ds-switch>Label click</ds-switch>`);
    let changes = 0;
    const details: boolean[] = [];
    element.addEventListener('ds-change', (event) => {
      changes += 1;
      details.push((event as CustomEvent<{ checked: boolean }>).detail.checked);
    });

    const label = element.shadowRoot?.querySelector('label');
    if (!(label instanceof HTMLLabelElement)) {
      throw new Error('switch label missing');
    }
    label.click();
    await element.updateComplete;

    expect(changes).toBe(1);
    expect(details).toEqual([true]);
    expect(element.checked).toBe(true);
    expect(innerButton(element).getAttribute('aria-checked')).toBe('true');
  });

  test('re-enables the inner button after disabled flips true to false', async () => {
    const element = await mount(
      html`<form><ds-switch>Airplane mode</ds-switch></form>`,
    );

    element.disabled = true;
    await element.updateComplete;
    expect(innerButton(element).disabled).toBe(true);

    element.disabled = false;
    await element.updateComplete;
    expect(element.disabled).toBe(false);
    expect(element.hasAttribute('disabled')).toBe(false);
    expect(innerButton(element).disabled).toBe(false);
  });

  test('keeps the inner button disabled when host disabled flips inside a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-switch name="wifi">Wi-Fi</ds-switch>
        </fieldset>
      </form>
    `);
    const element = document.querySelector('ds-switch') as DsSwitch;
    await element.updateComplete;
    expect(innerButton(element).disabled).toBe(true);

    element.disabled = true;
    await element.updateComplete;
    expect(innerButton(element).disabled).toBe(true);

    element.disabled = false;
    await element.updateComplete;
    expect(element.disabled).toBe(false);
    expect(element.hasAttribute('disabled')).toBe(false);
    expect(innerButton(element).disabled).toBe(true);
  });

  test('does not dispatch ds-change when disabled', async () => {
    const element = await mount(html`<ds-switch disabled>Nope</ds-switch>`);
    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });

    innerButton(element).click();
    expect(changes).toBe(0);
    expect(element.checked).toBe(false);
  });

  test('reflects invalid and sets aria-invalid from the attribute or failed validation', async () => {
    const element = await mount(html`<ds-switch invalid>Alerts</ds-switch>`);
    expect(element.hasAttribute('invalid')).toBe(true);
    expect(innerButton(element).getAttribute('aria-invalid')).toBe('true');

    element.invalid = false;
    await element.updateComplete;
    expect(element.hasAttribute('invalid')).toBe(false);
    expect(innerButton(element).getAttribute('aria-invalid')).toBe('false');

    element.required = true;
    await element.updateComplete;
    expect(element.reportValidity()).toBe(false);
    await element.updateComplete;
    expect(innerButton(element).getAttribute('aria-invalid')).toBe('true');
  });

  test('stays focusable when readonly, blocks toggling, and still submits', async () => {
    render(html`
      <form id="switch-readonly-form">
        <ds-switch name="alerts" value="yes" checked readonly>Alerts</ds-switch>
      </form>
    `);
    const element = document.querySelector('ds-switch') as DsSwitch;
    const form = document.querySelector('#switch-readonly-form') as HTMLFormElement;
    await element.updateComplete;
    const button = innerButton(element);
    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });

    expect(element.hasAttribute('readonly')).toBe(true);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-readonly')).toBe('true');
    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(button);

    button.click();
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(changes).toBe(0);

    button.focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Enter}');
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(changes).toBe(0);
    expect(new FormData(form).get('alerts')).toBe('yes');
  });

  test('submits FormData only when checked and resets to the initial default', async () => {
    render(html`
      <form id="switch-form">
        <ds-switch name="alerts" value="yes" checked>Alerts</ds-switch>
      </form>
    `);
    const element = document.querySelector('ds-switch') as DsSwitch;
    const form = document.querySelector('#switch-form') as HTMLFormElement;
    await element.updateComplete;

    expect(new FormData(form).get('alerts')).toBe('yes');
    element.checked = false;
    await element.updateComplete;
    expect(new FormData(form).get('alerts')).toBeNull();

    form.reset();
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(new FormData(form).get('alerts')).toBe('yes');
  });

  test('fails required validation until checked', async () => {
    const element = await mount(html`<ds-switch required>Required</ds-switch>`);
    expect(element.checkValidity()).toBe(false);
    expect(element.validity.valueMissing).toBe(true);
    expect(element.reportValidity()).toBe(false);

    element.checked = true;
    await element.updateComplete;
    expect(element.checkValidity()).toBe(true);
  });

  test('hides slotted error until reportValidity fails and after the switch becomes valid', async () => {
    render(html`
      <form id="switch-error-form">
        <ds-switch required>
          Enable alerts
          <span slot="error">Must enable</span>
        </ds-switch>
      </form>
    `);
    const element = document.querySelector('ds-switch') as DsSwitch;
    const form = document.querySelector('#switch-error-form') as HTMLFormElement;
    await element.updateComplete;

    const error = element.shadowRoot?.querySelector('.error');
    if (!(error instanceof HTMLElement)) {
      throw new Error('switch error container missing');
    }
    const button = innerButton(element);

    expect(error.hidden).toBe(true);
    expect(element.textContent).toContain('Must enable');
    expect(button.getAttribute('aria-describedby') ?? '').not.toContain(error.id);

    expect(element.reportValidity()).toBe(false);
    await element.updateComplete;
    expect(error.hidden).toBe(false);
    expect(button.getAttribute('aria-describedby')?.split(' ')).toContain(error.id);

    button.click();
    await element.updateComplete;
    expect(element.checked).toBe(true);
    expect(error.hidden).toBe(true);
    expect(button.getAttribute('aria-describedby') ?? '').not.toContain(error.id);

    button.click();
    await element.updateComplete;
    expect(element.reportValidity()).toBe(false);
    await element.updateComplete;
    expect(error.hidden).toBe(false);

    button.click();
    await element.updateComplete;
    expect(element.checked).toBe(true);

    form.reset();
    await element.updateComplete;
    expect(element.checked).toBe(false);
    expect(error.hidden).toBe(true);
    expect(innerButton(element).getAttribute('aria-describedby') ?? '').not.toContain(error.id);
  });

  test('honors formDisabledCallback from a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-switch name="wifi">Wi-Fi</ds-switch>
        </fieldset>
      </form>
    `);
    const element = document.querySelector('ds-switch') as DsSwitch;
    await element.updateComplete;
    expect(innerButton(element).disabled).toBe(true);

    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });
    innerButton(element).click();
    expect(changes).toBe(0);
    expect(element.hasAttribute('disabled')).toBe(false);
    applyTheme('light');
    expect(getComputedStyle(element).opacity).toBe('0.5');
    expect(getComputedStyle(innerButton(element)).cursor).toBe('not-allowed');
  });

  test('resets to the HTML attribute default after a pre-connect property write', async () => {
    const form = document.createElement('form');
    const element = document.createElement('ds-switch');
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
      <form id="switch-reset-validity">
        <ds-switch name="alerts" checked>Alerts</ds-switch>
      </form>
    `);
    const element = document.querySelector('ds-switch') as DsSwitch;
    const form = document.querySelector('#switch-reset-validity') as HTMLFormElement;
    await element.updateComplete;

    element.setCustomValidity('msg');
    expect(element.validity.customError).toBe(true);
    form.reset();
    await element.updateComplete;
    expect(element.validity.customError).toBe(false);
  });

  test('reflects label-position and disables thumb motion when requested', async () => {
    const element = await mount(
      html`<ds-switch label-position="start">Start label</ds-switch>`,
    );
    expect(element.getAttribute('label-position')).toBe('start');

    const thumb = element.shadowRoot?.querySelector('[part="thumb"]');
    if (!(thumb instanceof HTMLElement)) {
      throw new Error('thumb missing');
    }
    const styleText = [...(element.shadowRoot?.adoptedStyleSheets ?? [])]
      .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
      .join('\n');
    expect(styleText).toContain('prefers-reduced-motion');
    expect(styleText).toContain('transition: none');
  });

  test('delegates focus to the inner switch button', async () => {
    const element = await mount(html`<ds-switch>Focusable</ds-switch>`);
    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(innerButton(element));
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-switch>
        Accessible switch
        <span slot="help">Optional helper</span>
      </ds-switch>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
