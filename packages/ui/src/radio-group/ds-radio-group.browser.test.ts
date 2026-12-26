import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsRadio } from './ds-radio.js';
import type { DsRadioGroup, DsRadioGroupChangeEventDetail } from './ds-radio-group.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-radio-group');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-radio-group did not render');
  }
  await (element as DsRadioGroup).updateComplete;
  const radios = queryRadios(element as DsRadioGroup);
  await Promise.all(radios.map((radio) => radio.updateComplete));
  return element as DsRadioGroup;
}

function queryRadios(group: DsRadioGroup): DsRadio[] {
  return Array.from(group.querySelectorAll('ds-radio')) as DsRadio[];
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-radio-group', () => {
  test('selects a slotted radio and fires ds-change', async () => {
    const group = await mount(html`
      <ds-radio-group name="plan">
        <span slot="label">Plan</span>
        <ds-radio value="starter">Starter</ds-radio>
        <ds-radio value="pro">Pro</ds-radio>
      </ds-radio-group>
    `);
    const radios = queryRadios(group);
    const events: DsRadioGroupChangeEventDetail[] = [];
    group.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsRadioGroupChangeEventDetail>).detail);
    });

    radios[1]?.click();
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));

    expect(group.value).toBe('pro');
    expect(radios[1]?.checked).toBe(true);
    expect(radios[0]?.checked).toBe(false);
    expect(events).toHaveLength(1);
    expect(events[0]?.value).toBe('pro');
    await expect.element(page.getByRole('radio', { name: 'Pro' })).toBeVisible();
  });

  test('re-enables child radios after disabled flips true to false', async () => {
    const group = await mount(html`
      <form>
        <ds-radio-group name="plan" value="starter">
          <span slot="label">Plan</span>
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
      </form>
    `);
    const radios = queryRadios(group);

    group.disabled = true;
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(radios[0]?.getAttribute('aria-disabled')).toBe('true');
    expect(radios[1]?.getAttribute('aria-disabled')).toBe('true');
    expect(radios[0]?.effectivelyDisabled).toBe(true);
    expect(radios[1]?.effectivelyDisabled).toBe(true);

    group.disabled = false;
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(group.disabled).toBe(false);
    expect(group.hasAttribute('disabled')).toBe(false);
    expect(radios[0]?.getAttribute('aria-disabled')).toBe('false');
    expect(radios[1]?.getAttribute('aria-disabled')).toBe('false');
    expect(radios[0]?.effectivelyDisabled).toBe(false);
    expect(radios[1]?.effectivelyDisabled).toBe(false);
    const radiogroup = group.shadowRoot?.querySelector('[part="group"]');
    expect(radiogroup?.getAttribute('aria-disabled')).toBe('false');
  });

  test('keeps child radios disabled when host disabled flips inside a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-radio-group name="plan" value="starter">
            <span slot="label">Plan</span>
            <ds-radio value="starter">Starter</ds-radio>
            <ds-radio value="pro">Pro</ds-radio>
          </ds-radio-group>
        </fieldset>
      </form>
    `);
    const group = document.querySelector('ds-radio-group') as DsRadioGroup;
    await group.updateComplete;
    const radios = queryRadios(group);
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(radios[0]?.getAttribute('aria-disabled')).toBe('true');
    expect(radios[1]?.effectivelyDisabled).toBe(true);

    group.disabled = true;
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(radios[0]?.effectivelyDisabled).toBe(true);

    group.disabled = false;
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(group.disabled).toBe(false);
    expect(group.hasAttribute('disabled')).toBe(false);
    expect(radios[0]?.getAttribute('aria-disabled')).toBe('true');
    expect(radios[1]?.getAttribute('aria-disabled')).toBe('true');
    expect(radios[0]?.effectivelyDisabled).toBe(true);
    expect(radios[1]?.effectivelyDisabled).toBe(true);
    const radiogroup = group.shadowRoot?.querySelector('[part="group"]');
    expect(radiogroup?.getAttribute('aria-disabled')).toBe('true');
  });

  test('stays focusable when readonly, blocks selection, and still submits', async () => {
    render(html`
      <form id="radio-readonly-form">
        <ds-radio-group name="plan" value="starter" readonly>
          <span slot="label">Plan</span>
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
      </form>
    `);
    const group = document.querySelector('ds-radio-group') as DsRadioGroup;
    const form = document.querySelector('#radio-readonly-form') as HTMLFormElement;
    await group.updateComplete;
    const radios = queryRadios(group);
    await Promise.all(radios.map((radio) => radio.updateComplete));
    let changes = 0;
    group.addEventListener('ds-change', () => {
      changes += 1;
    });
    const radiogroup = group.shadowRoot?.querySelector('[part="group"]');

    expect(group.hasAttribute('readonly')).toBe(true);
    expect(radiogroup?.getAttribute('aria-readonly')).toBe('true');
    expect(radios[0]?.effectivelyDisabled).toBe(false);
    radios[0]?.focus();
    expect(document.activeElement).toBe(radios[0]);

    radios[1]?.click();
    await group.updateComplete;
    expect(group.value).toBe('starter');
    expect(changes).toBe(0);

    radios[0]?.focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(' ');
    await group.updateComplete;
    expect(group.value).toBe('starter');
    expect(changes).toBe(0);
    expect(new FormData(form).get('plan')).toBe('starter');
  });

  test('does not fire ds-change when disabled or re-selecting the current option', async () => {
    const group = await mount(html`
      <ds-radio-group value="starter">
        <span slot="label">Plan</span>
        <ds-radio value="starter">Starter</ds-radio>
        <ds-radio value="pro" disabled>Pro</ds-radio>
      </ds-radio-group>
    `);
    let changes = 0;
    group.addEventListener('ds-change', () => {
      changes += 1;
    });

    queryRadios(group)[0]?.click();
    expect(changes).toBe(0);

    queryRadios(group)[1]?.click();
    expect(changes).toBe(0);
    expect(group.value).toBe('starter');

    group.disabled = true;
    await group.updateComplete;
    queryRadios(group)[0]?.click();
    expect(changes).toBe(0);
  });

  test('arrow keys wrap, skip disabled items, and Space selects the focused radio', async () => {
    const group = await mount(html`
      <ds-radio-group>
        <span slot="label">Plan</span>
        <ds-radio value="starter">Starter</ds-radio>
        <ds-radio value="pro" disabled>Pro</ds-radio>
        <ds-radio value="team">Team</ds-radio>
      </ds-radio-group>
    `);
    const radios = queryRadios(group);
    radios[0]?.focus();
    expect(document.activeElement).toBe(radios[0]);

    await userEvent.keyboard('{ArrowDown}');
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(group.value).toBe('team');
    expect(document.activeElement).toBe(radios[2]);

    await userEvent.keyboard('{ArrowRight}');
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(group.value).toBe('starter');
    expect(document.activeElement).toBe(radios[0]);

    await userEvent.keyboard('{ArrowUp}');
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(group.value).toBe('team');

    radios[0]?.focus();
    await userEvent.keyboard(' ');
    await group.updateComplete;
    expect(group.value).toBe('starter');
  });

  test('uses a single tab stop with roving tabindex', async () => {
    const group = await mount(html`
      <ds-radio-group>
        <span slot="label">Plan</span>
        <ds-radio value="starter">Starter</ds-radio>
        <ds-radio value="pro">Pro</ds-radio>
        <ds-radio value="team">Team</ds-radio>
      </ds-radio-group>
    `);
    const radios = queryRadios(group);
    expect(radios.map((radio) => radio.tabIndex)).toEqual([0, -1, -1]);

    radios[1]?.click();
    await group.updateComplete;
    await Promise.all(radios.map((radio) => radio.updateComplete));
    expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);
  });

  test('submits the selected value in FormData and resets to the attribute default', async () => {
    render(html`
      <form id="radio-form">
        <ds-radio-group name="plan" value="pro">
          <span slot="label">Plan</span>
          <ds-radio value="starter">Starter</ds-radio>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
      </form>
    `);
    const group = document.querySelector('ds-radio-group') as DsRadioGroup;
    const form = document.querySelector('#radio-form') as HTMLFormElement;
    await group.updateComplete;
    await Promise.all(queryRadios(group).map((radio) => radio.updateComplete));

    expect(new FormData(form).get('plan')).toBe('pro');

    queryRadios(group)[0]?.click();
    await group.updateComplete;
    expect(group.hasAttribute('value')).toBe(true);
    expect(group.getAttribute('value')).toBe('pro');
    expect(new FormData(form).get('plan')).toBe('starter');

    form.reset();
    await group.updateComplete;
    await Promise.all(queryRadios(group).map((radio) => radio.updateComplete));
    expect(group.value).toBe('pro');
    expect(queryRadios(group)[1]?.checked).toBe(true);
    expect(new FormData(form).get('plan')).toBe('pro');
  });

  test('resets to the HTML attribute default after a pre-connect property write', async () => {
    const form = document.createElement('form');
    const group = document.createElement('ds-radio-group') as DsRadioGroup;
    const starter = document.createElement('ds-radio') as DsRadio;
    starter.value = 'starter';
    starter.textContent = 'Starter';
    const pro = document.createElement('ds-radio') as DsRadio;
    pro.value = 'pro';
    pro.textContent = 'Pro';
    group.append(starter, pro);
    group.value = 'starter';
    form.append(group);
    document.body.append(form);
    await group.updateComplete;
    await Promise.all(queryRadios(group).map((radio) => radio.updateComplete));

    expect(group.value).toBe('starter');
    form.reset();
    await group.updateComplete;
    expect(group.value).toBe('');
    form.remove();
  });

  test('clears custom validity on form reset', async () => {
    render(html`
      <form id="radio-reset-validity">
        <ds-radio-group name="plan" value="pro">
          <span slot="label">Plan</span>
          <ds-radio value="pro">Pro</ds-radio>
        </ds-radio-group>
      </form>
    `);
    const group = document.querySelector('ds-radio-group') as DsRadioGroup;
    const form = document.querySelector('#radio-reset-validity') as HTMLFormElement;
    await group.updateComplete;

    group.setCustomValidity('msg');
    expect(group.validity.customError).toBe(true);
    form.reset();
    await group.updateComplete;
    expect(group.validity.customError).toBe(false);
  });

  test('fails required validation until a value is selected', async () => {
    const group = await mount(html`
      <ds-radio-group required>
        <span slot="label">Plan</span>
        <ds-radio value="starter">Starter</ds-radio>
        <ds-radio value="pro">Pro</ds-radio>
      </ds-radio-group>
    `);
    expect(group.checkValidity()).toBe(false);
    expect(group.validity.valueMissing).toBe(true);
    expect(group.reportValidity()).toBe(false);

    queryRadios(group)[0]?.click();
    await group.updateComplete;
    expect(group.checkValidity()).toBe(true);
  });

  test('honors formDisabledCallback from a disabled fieldset without mutating disabled', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-radio-group name="plan" value="starter">
            <span slot="label">Plan</span>
            <ds-radio value="starter">Starter</ds-radio>
            <ds-radio value="pro">Pro</ds-radio>
          </ds-radio-group>
        </fieldset>
      </form>
    `);
    const group = document.querySelector('ds-radio-group') as DsRadioGroup;
    await group.updateComplete;
    const radios = queryRadios(group);
    await Promise.all(radios.map((radio) => radio.updateComplete));

    expect(group.hasAttribute('disabled')).toBe(false);
    expect(radios[0]?.hasAttribute('disabled')).toBe(false);
    expect(radios[0]?.getAttribute('aria-disabled')).toBe('true');
    applyTheme('light');
    expect(getComputedStyle(group).opacity).toBe('0.5');

    let changes = 0;
    group.addEventListener('ds-change', () => {
      changes += 1;
    });
    radios[1]?.click();
    expect(changes).toBe(0);
    expect(group.value).toBe('starter');
  });

  test('lays out horizontally when orientation is horizontal', async () => {
    const group = await mount(html`
      <ds-radio-group orientation="horizontal">
        <span slot="label">Plan</span>
        <ds-radio value="starter">Starter</ds-radio>
        <ds-radio value="pro">Pro</ds-radio>
      </ds-radio-group>
    `);
    const radiogroup = group.shadowRoot?.querySelector('[part="group"]');
    if (!(radiogroup instanceof HTMLElement)) {
      throw new Error('radiogroup container missing');
    }
    expect(getComputedStyle(radiogroup).flexDirection).toBe('row');
    expect(radiogroup.getAttribute('aria-orientation')).toBe('horizontal');
  });

  test('resyncs radios after a dynamic slotchange', async () => {
    const group = await mount(html`
      <ds-radio-group value="starter">
        <span slot="label">Plan</span>
        <ds-radio value="starter">Starter</ds-radio>
      </ds-radio-group>
    `);
    const extra = document.createElement('ds-radio') as DsRadio;
    extra.value = 'pro';
    extra.textContent = 'Pro';
    group.append(extra);
    await extra.updateComplete;
    await group.updateComplete;
    await extra.updateComplete;
    await group.updateComplete;

    extra.click();
    await group.updateComplete;
    await extra.updateComplete;
    expect(group.value).toBe('pro');
    expect(extra.checked).toBe(true);
    expect(extra.tabIndex).toBe(0);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const group = await mount(html`
      <ds-radio-group value="starter">
        <span slot="label">Accessible plan</span>
        <span slot="help">Choose one option</span>
        <ds-radio value="starter">Starter</ds-radio>
        <ds-radio value="pro">Pro</ds-radio>
      </ds-radio-group>
    `);

    applyTheme('light');
    const light = await axe.run(group);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await group.updateComplete;
    const dark = await axe.run(group);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
  });
});
