import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsTextInput } from './ds-text-input.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-text-input');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-text-input did not render');
  }
  await (element as DsTextInput).updateComplete;
  return element as DsTextInput;
}

function innerInput(element: DsTextInput): HTMLInputElement {
  const input = element.shadowRoot?.querySelector('input');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('native input missing from shadow root');
  }
  return input;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-text-input', () => {
  test('prefers the label slot over the label property', async () => {
    const slotted = await mount(html`
      <ds-text-input label="Property label">
        <span slot="label">Slot label</span>
      </ds-text-input>
    `);
    await expect.element(page.getByRole('textbox', { name: 'Slot label' })).toBeVisible();
    const labelSlot = slotted.shadowRoot?.querySelector('slot[name="label"]');
    expect(labelSlot).toBeTruthy();
    expect(
      (labelSlot as HTMLSlotElement)
        .assignedNodes({ flatten: true })
        .map((node) => node.textContent?.trim())
        .join(''),
    ).toContain('Slot label');
  });

  test('uses the label property when the label slot is empty', async () => {
    const propertyOnly = await mount(html`<ds-text-input label="Email address"></ds-text-input>`);
    await expect
      .element(page.getByRole('textbox', { name: 'Email address' }))
      .toBeVisible();
    expect(propertyOnly.label).toBe('Email address');
  });

  test('associates label, help, and error inside the same shadow root', async () => {
    const element = await mount(html`
      <ds-text-input label="Username" invalid error-message="Required">
        <span slot="help">Use 3–16 characters.</span>
      </ds-text-input>
    `);
    await element.updateComplete;

    const input = innerInput(element);
    const label = element.shadowRoot?.querySelector('label');
    const help = element.shadowRoot?.querySelector('[part="help"]');
    const error = element.shadowRoot?.querySelector('[part="error"]');

    expect(label?.getAttribute('for')).toBe(input.id);
    expect(help?.id).toBeTruthy();
    expect(error?.id).toBeTruthy();
    expect(input.getAttribute('aria-describedby')?.split(' ')).toEqual(
      expect.arrayContaining([help?.id, error?.id]),
    );
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(element.shadowRoot?.getElementById(help?.id ?? '')).toBe(help);
    expect(element.shadowRoot?.getElementById(error?.id ?? '')).toBe(error);
  });

  test('renders prefix and suffix slots', async () => {
    const element = await mount(html`
      <ds-text-input label="Amount">
        <span slot="prefix">$</span>
        <span slot="suffix">USD</span>
      </ds-text-input>
    `);

    expect(element.shadowRoot?.querySelector('slot[name="prefix"]')).toBeTruthy();
    expect(element.shadowRoot?.querySelector('slot[name="suffix"]')).toBeTruthy();
    expect(element.textContent).toContain('$');
    expect(element.textContent).toContain('USD');
  });

  test('fires composed ds-input and ds-change payloads', async () => {
    const element = await mount(html`<ds-text-input label="Name"></ds-text-input>`);
    const inputs: CustomEvent[] = [];
    const changes: CustomEvent[] = [];
    document.body.addEventListener('ds-input', (event) => {
      inputs.push(event as CustomEvent);
    });
    document.body.addEventListener('ds-change', (event) => {
      changes.push(event as CustomEvent);
    });

    const input = innerInput(element);
    input.focus();
    await userEvent.keyboard('Ada');
    input.blur();
    await element.updateComplete;

    expect(inputs.length).toBeGreaterThan(0);
    expect(inputs[0]?.bubbles).toBe(true);
    expect(inputs[0]?.composed).toBe(true);
    expect(inputs.at(-1)?.detail.value).toBe('Ada');
    expect(inputs.at(-1)?.detail.originalEvent).toBeInstanceOf(Event);
    expect(changes).toHaveLength(1);
    expect(changes[0]?.detail.value).toBe('Ada');
    expect(element.value).toBe('Ada');
    expect(element.hasAttribute('value')).toBe(false);
  });

  test('re-enables the inner input after disabled flips true to false', async () => {
    const element = await mount(
      html`<form><ds-text-input label="Name"></ds-text-input></form>`,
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

  test('does not dispatch events when disabled', async () => {
    const disabled = await mount(
      html`<ds-text-input label="Disabled" disabled value="Locked"></ds-text-input>`,
    );
    let events = 0;
    disabled.addEventListener('ds-input', () => {
      events += 1;
    });
    disabled.addEventListener('ds-change', () => {
      events += 1;
    });
    innerInput(disabled).dispatchEvent(new Event('input', { bubbles: true }));
    expect(events).toBe(0);
    expect(innerInput(disabled).disabled).toBe(true);
  });

  test('blocks typing when readonly', async () => {
    const readonly = await mount(
      html`<ds-text-input label="Readonly" readonly value="Fixed"></ds-text-input>`,
    );
    expect(readonly.readonly).toBe(true);
    expect(innerInput(readonly).readOnly).toBe(true);
    innerInput(readonly).focus();
    await userEvent.keyboard('x');
    expect(readonly.value).toBe('Fixed');
  });

  test('submits FormData and resets to the initial attribute default', async () => {
    render(html`
      <form id="text-form">
        <ds-text-input name="email" label="Email" value="start@example.com"></ds-text-input>
      </form>
    `);
    const element = document.querySelector('ds-text-input') as DsTextInput;
    const form = document.querySelector('#text-form') as HTMLFormElement;
    await element.updateComplete;

    expect(new FormData(form).get('email')).toBe('start@example.com');

    element.value = 'changed@example.com';
    await element.updateComplete;
    expect(element.getAttribute('value')).toBe('start@example.com');
    expect(new FormData(form).get('email')).toBe('changed@example.com');

    form.reset();
    await element.updateComplete;
    expect(element.value).toBe('start@example.com');
    expect(new FormData(form).get('email')).toBe('start@example.com');
  });

  test('honors formDisabledCallback from a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-text-input name="city" label="City" value="Oslo"></ds-text-input>
        </fieldset>
      </form>
    `);
    const element = document.querySelector('ds-text-input') as DsTextInput;
    await element.updateComplete;

    expect(innerInput(element).disabled).toBe(true);
    let events = 0;
    element.addEventListener('ds-input', () => {
      events += 1;
    });
    innerInput(element).dispatchEvent(new Event('input', { bubbles: true }));
    expect(events).toBe(0);
    expect(element.hasAttribute('disabled')).toBe(false);
    applyTheme('light');
    expect(getComputedStyle(element).opacity).toBe('0.5');
    expect(getComputedStyle(innerInput(element)).cursor).toBe('not-allowed');
    const field = element.shadowRoot?.querySelector('.field');
    if (!(field instanceof HTMLElement)) {
      throw new Error('text-input field missing');
    }
    expect(getComputedStyle(field).backgroundColor).toBe('rgb(243, 244, 246)');
  });

  test('resets to the HTML attribute default after a pre-connect property write', async () => {
    const form = document.createElement('form');
    const element = document.createElement('ds-text-input');
    element.value = 'typed-before-connect';
    form.append(element);
    document.body.append(form);
    await element.updateComplete;

    expect(element.value).toBe('typed-before-connect');
    form.reset();
    await element.updateComplete;
    expect(element.value).toBe('');
    form.remove();
  });

  test('clears custom validity on form reset', async () => {
    render(html`
      <form id="text-reset-validity">
        <ds-text-input name="email" label="Email" value="ok@example.com"></ds-text-input>
      </form>
    `);
    const element = document.querySelector('ds-text-input') as DsTextInput;
    const form = document.querySelector('#text-reset-validity') as HTMLFormElement;
    await element.updateComplete;

    element.setCustomValidity('msg');
    expect(element.validity.customError).toBe(true);
    form.reset();
    await element.updateComplete;
    expect(element.validity.customError).toBe(false);
  });

  test('validates required, pattern, minlength, and maxlength constraints', async () => {
    const element = await mount(html`
      <ds-text-input
        label="Code"
        required
        pattern="[A-Z]+"
        minlength="2"
        maxlength="4"
      ></ds-text-input>
    `);

    expect(element.checkValidity()).toBe(false);
    expect(element.validity.valueMissing).toBe(true);
    expect(element.reportValidity()).toBe(false);

    element.value = 'a';
    await element.updateComplete;
    expect(element.validity.tooShort || element.validity.patternMismatch).toBe(true);

    element.value = 'AB';
    await element.updateComplete;
    innerInput(element).focus();
    await userEvent.keyboard('CDEF');
    await element.updateComplete;
    expect(innerInput(element).maxLength).toBe(4);
    expect(element.value.length).toBeLessThanOrEqual(4);

    element.value = 'ABCD';
    await element.updateComplete;
    expect(element.checkValidity()).toBe(true);

    element.setCustomValidity('Nope');
    expect(element.checkValidity()).toBe(false);
    expect(element.validity.customError).toBe(true);
    expect(element.validationMessage).toBe('Nope');

    element.setCustomValidity('');
    expect(element.validity.customError).toBe(false);
    expect(element.checkValidity()).toBe(true);

    element.value = '';
    await element.updateComplete;
    element.setCustomValidity('Temporary');
    element.setCustomValidity('');
    expect(element.validity.valueMissing).toBe(true);
    expect(element.checkValidity()).toBe(false);
  });

  test('delegates focus and selects the inner value', async () => {
    const element = await mount(
      html`<ds-text-input label="Select me" value="hello"></ds-text-input>`,
    );

    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(innerInput(element));

    element.select();
    expect(innerInput(element).selectionStart).toBe(0);
    expect(innerInput(element).selectionEnd).toBe(5);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-text-input label="Accessible field" value="Ready">
        <span slot="help">Helper text</span>
      </ds-text-input>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
