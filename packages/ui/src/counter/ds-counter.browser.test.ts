import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsCounter, DsCounterChangeEventDetail } from './ds-counter.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-counter');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-counter did not render');
  }
  await (element as DsCounter).updateComplete;
  return element as DsCounter;
}

function part<T extends Element>(element: DsCounter, name: string): T {
  const node = element.shadowRoot?.querySelector(`[part="${name}"]`);
  if (!node) {
    throw new Error(`missing part="${name}"`);
  }
  return node as T;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-counter', () => {
  test('increments and decrements with buttons and fires ds-change', async () => {
    const element = await mount(html`
      <ds-counter label="Quantity" value="1" min="0" max="3"></ds-counter>
    `);
    const events: DsCounterChangeEventDetail[] = [];
    element.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsCounterChangeEventDetail>).detail);
    });

    part<HTMLButtonElement>(element, 'increment').click();
    await element.updateComplete;
    expect(element.value).toBe(2);
    expect(events).toHaveLength(1);
    expect(events[0]?.value).toBe(2);
    expect(events[0]?.previousValue).toBe(1);
    expect(events[0]?.originalEvent).toBeInstanceOf(Event);

    part<HTMLButtonElement>(element, 'decrement').click();
    await element.updateComplete;
    expect(element.value).toBe(1);
    expect(events).toHaveLength(2);
    await expect.element(page.getByRole('spinbutton', { name: 'Quantity' })).toBeVisible();
  });

  test('clamps to min and max and disables bound buttons', async () => {
    const element = await mount(html`
      <ds-counter label="Quantity" value="0" min="0" max="1"></ds-counter>
    `);
    expect(part<HTMLButtonElement>(element, 'decrement').disabled).toBe(true);

    part<HTMLButtonElement>(element, 'increment').click();
    await element.updateComplete;
    expect(element.value).toBe(1);
    expect(part<HTMLButtonElement>(element, 'increment').disabled).toBe(true);

    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });
    part<HTMLButtonElement>(element, 'increment').click();
    element.stepUp();
    expect(changes).toBe(0);
    expect(element.value).toBe(1);
  });

  test('steps fractional values without floating-point drift', async () => {
    const element = await mount(html`
      <ds-counter label="Amount" value="0.1" min="0" step="0.1"></ds-counter>
    `);
    element.stepUp();
    await element.updateComplete;
    expect(element.value).toBe(0.2);
    element.stepUp();
    await element.updateComplete;
    expect(element.value).toBe(0.3);
    expect(part<HTMLElement>(element, 'value').textContent?.trim()).toBe('0.3');
  });

  test('supports ArrowUp, ArrowDown, Home, and End on the spinbutton', async () => {
    const element = await mount(html`
      <ds-counter label="Quantity" value="2" min="0" max="5"></ds-counter>
    `);
    const spinbutton = part<HTMLElement>(element, 'value');
    spinbutton.focus();
    expect(spinbutton.getAttribute('role')).toBe('spinbutton');
    expect(spinbutton.getAttribute('aria-valuemin')).toBe('0');
    expect(spinbutton.getAttribute('aria-valuemax')).toBe('5');
    expect(spinbutton.getAttribute('aria-valuenow')).toBe('2');

    await userEvent.keyboard('{ArrowUp}');
    await element.updateComplete;
    expect(element.value).toBe(3);

    await userEvent.keyboard('{ArrowDown}');
    await element.updateComplete;
    expect(element.value).toBe(2);

    await userEvent.keyboard('{Home}');
    await element.updateComplete;
    expect(element.value).toBe(0);

    await userEvent.keyboard('{End}');
    await element.updateComplete;
    expect(element.value).toBe(5);
  });

  test('re-enables the inner controls after disabled flips true to false', async () => {
    const element = await mount(html`
      <form>
        <ds-counter label="Quantity" value="2" min="0" max="9"></ds-counter>
      </form>
    `);
    const spinbutton = part<HTMLElement>(element, 'value');

    element.disabled = true;
    await element.updateComplete;
    expect(part<HTMLButtonElement>(element, 'decrement').disabled).toBe(true);
    expect(part<HTMLButtonElement>(element, 'increment').disabled).toBe(true);
    expect(spinbutton.getAttribute('aria-disabled')).toBe('true');
    expect(spinbutton.tabIndex).toBe(-1);

    element.disabled = false;
    await element.updateComplete;
    expect(element.disabled).toBe(false);
    expect(element.hasAttribute('disabled')).toBe(false);
    expect(part<HTMLButtonElement>(element, 'decrement').disabled).toBe(false);
    expect(part<HTMLButtonElement>(element, 'increment').disabled).toBe(false);
    expect(spinbutton.getAttribute('aria-disabled')).toBe('false');
    expect(spinbutton.tabIndex).toBe(0);
  });

  test('keeps the inner controls disabled when host disabled flips inside a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-counter name="qty" label="Quantity" value="2" min="0" max="9"></ds-counter>
        </fieldset>
      </form>
    `);
    const element = document.querySelector('ds-counter') as DsCounter;
    await element.updateComplete;
    const spinbutton = part<HTMLElement>(element, 'value');
    expect(part<HTMLButtonElement>(element, 'decrement').disabled).toBe(true);
    expect(part<HTMLButtonElement>(element, 'increment').disabled).toBe(true);
    expect(spinbutton.getAttribute('aria-disabled')).toBe('true');

    element.disabled = true;
    await element.updateComplete;
    expect(part<HTMLButtonElement>(element, 'decrement').disabled).toBe(true);
    expect(part<HTMLButtonElement>(element, 'increment').disabled).toBe(true);

    element.disabled = false;
    await element.updateComplete;
    expect(element.disabled).toBe(false);
    expect(element.hasAttribute('disabled')).toBe(false);
    expect(part<HTMLButtonElement>(element, 'decrement').disabled).toBe(true);
    expect(part<HTMLButtonElement>(element, 'increment').disabled).toBe(true);
    expect(spinbutton.getAttribute('aria-disabled')).toBe('true');
    expect(spinbutton.tabIndex).toBe(-1);
  });

  test('does not dispatch ds-change when disabled or readonly', async () => {
    const disabled = await mount(html`
      <ds-counter label="Disabled" value="1" disabled></ds-counter>
    `);
    let changes = 0;
    disabled.addEventListener('ds-change', () => {
      changes += 1;
    });
    disabled.stepUp();
    part<HTMLButtonElement>(disabled, 'increment').click();
    expect(changes).toBe(0);
    expect(disabled.value).toBe(1);

    render(html`<ds-counter id="readonly-counter" label="Readonly" value="1" readonly></ds-counter>`);
    const readonly = document.querySelector('#readonly-counter') as DsCounter;
    await readonly.updateComplete;
    readonly.addEventListener('ds-change', () => {
      changes += 1;
    });
    readonly.stepUp();
    expect(changes).toBe(0);
    expect(readonly.value).toBe(1);
    expect(part<HTMLElement>(readonly, 'value').getAttribute('aria-readonly')).toBe('true');
  });

  test('submits FormData and resets to the initial attribute default', async () => {
    render(html`
      <form id="counter-form">
        <ds-counter name="qty" label="Quantity" value="2" min="0" max="9"></ds-counter>
      </form>
    `);
    const element = document.querySelector('ds-counter') as DsCounter;
    const form = document.querySelector('#counter-form') as HTMLFormElement;
    await element.updateComplete;

    expect(new FormData(form).get('qty')).toBe('2');
    element.stepUp();
    await element.updateComplete;
    expect(element.getAttribute('value')).toBe('2');
    expect(new FormData(form).get('qty')).toBe('3');

    form.reset();
    await element.updateComplete;
    expect(element.value).toBe(2);
    expect(new FormData(form).get('qty')).toBe('2');
  });

  test('honors formDisabledCallback from a disabled fieldset without mutating disabled', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-counter name="qty" label="Quantity" value="2"></ds-counter>
        </fieldset>
      </form>
    `);
    const element = document.querySelector('ds-counter') as DsCounter;
    await element.updateComplete;

    expect(element.hasAttribute('disabled')).toBe(false);
    expect(part<HTMLButtonElement>(element, 'increment').disabled).toBe(true);
    applyTheme('light');
    expect(getComputedStyle(element).opacity).toBe('0.5');

    let changes = 0;
    element.addEventListener('ds-change', () => {
      changes += 1;
    });
    element.stepUp();
    expect(changes).toBe(0);
    expect(element.value).toBe(2);
  });

  test('associates label, help, and error inside the same shadow root', async () => {
    const element = await mount(html`
      <ds-counter label="Quantity">
        <span slot="help">Choose a quantity.</span>
        <span slot="error">Quantity is required.</span>
      </ds-counter>
    `);
    await element.updateComplete;
    const spinbutton = part<HTMLElement>(element, 'value');
    const label = part<HTMLElement>(element, 'label');
    const help = part<HTMLElement>(element, 'help');
    const error = part<HTMLElement>(element, 'error');
    expect(label.getAttribute('for')).toBe(spinbutton.id);
    expect(spinbutton.getAttribute('aria-labelledby')).toBe(label.id);
    expect(spinbutton.getAttribute('aria-describedby')?.split(' ')).toEqual(
      expect.arrayContaining([help.id, error.id]),
    );
    expect(element.shadowRoot?.getElementById(help.id)).toBe(help);
  });

  test('clears custom validity on form reset', async () => {
    render(html`
      <form id="counter-reset-validity">
        <ds-counter name="qty" label="Quantity" value="1"></ds-counter>
      </form>
    `);
    const element = document.querySelector('ds-counter') as DsCounter;
    const form = document.querySelector('#counter-reset-validity') as HTMLFormElement;
    await element.updateComplete;
    element.setCustomValidity('msg');
    expect(element.validity.customError).toBe(true);
    form.reset();
    await element.updateComplete;
    expect(element.validity.customError).toBe(false);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-counter label="Accessible quantity" value="2" min="0" max="8">
        <span slot="help">Use the stepper to choose a quantity.</span>
      </ds-counter>
    `);

    applyTheme('light');
    const light = await axe.run(element);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    const dark = await axe.run(element);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
  });

  test('handles large step counts in O(1), scientific-notation steps, and pre-connect JS values', async () => {
    render(html`
      <ds-counter id="large-step" label="Large step" value="0" min="0" max="1000000000" step="1"></ds-counter>
      <ds-counter id="tiny-step" label="Tiny step" value="0" min="0" step="0.0000125"></ds-counter>
    `);
    const element = document.querySelector('#large-step') as DsCounter;
    const tiny = document.querySelector('#tiny-step') as DsCounter;
    await Promise.all([element.updateComplete, tiny.updateComplete]);

    element.stepUp(1e9);
    await element.updateComplete;
    expect(element.value).toBe(1e9);

    tiny.stepUp(2);
    await tiny.updateComplete;
    expect(tiny.value).toBe(0.000025);

    const detached = document.createElement('ds-counter') as DsCounter;
    detached.setAttribute('value', '3');
    detached.value = 7;
    document.body.appendChild(detached);
    await detached.updateComplete;
    expect(detached.value).toBe(7);
    detached.remove();
  });
});
