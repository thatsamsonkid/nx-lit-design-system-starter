import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsTextarea } from './ds-textarea.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-textarea');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-textarea did not render');
  }
  await (element as DsTextarea).updateComplete;
  return element as DsTextarea;
}

function innerTextarea(element: DsTextarea): HTMLTextAreaElement {
  const textarea = element.shadowRoot?.querySelector('textarea');
  if (!(textarea instanceof HTMLTextAreaElement)) {
    throw new Error('native textarea missing from shadow root');
  }
  return textarea;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

describe('ds-textarea', () => {
  test('renders a native textarea in Shadow DOM', async () => {
    const element = await mount(html`<ds-textarea label="Notes"></ds-textarea>`);
    expect(element.shadowRoot).toBeTruthy();
    expect(innerTextarea(element)).toBeTruthy();
    await expect.element(page.getByRole('textbox', { name: 'Notes' })).toBeVisible();
  });

  test('prefers the label slot over the label property', async () => {
    const slotted = await mount(html`
      <ds-textarea label="Property label">
        <span slot="label">Slot label</span>
      </ds-textarea>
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
    const propertyOnly = await mount(html`<ds-textarea label="Biography"></ds-textarea>`);
    await expect.element(page.getByRole('textbox', { name: 'Biography' })).toBeVisible();
    expect(propertyOnly.label).toBe('Biography');
  });

  test('associates label, help, and error inside the same shadow root', async () => {
    const element = await mount(html`
      <ds-textarea label="Notes" invalid error-message="Required">
        <span slot="help">Keep it under 200 characters.</span>
      </ds-textarea>
    `);
    await element.updateComplete;

    const textarea = innerTextarea(element);
    const label = element.shadowRoot?.querySelector('label');
    const help = element.shadowRoot?.querySelector('[part="help"]');
    const error = element.shadowRoot?.querySelector('[part="error"]');

    expect(label?.getAttribute('for')).toBe(textarea.id);
    expect(textarea.getAttribute('aria-labelledby')).toBe(label?.id);
    expect(help?.id).toBeTruthy();
    expect(error?.id).toBeTruthy();
    expect(textarea.getAttribute('aria-describedby')?.split(' ')).toEqual(
      expect.arrayContaining([help?.id, error?.id]),
    );
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(element.shadowRoot?.getElementById(help?.id ?? '')).toBe(help);
    expect(element.shadowRoot?.getElementById(error?.id ?? '')).toBe(error);
  });

  test('prefers the help and error slots over string properties', async () => {
    const element = await mount(html`
      <ds-textarea label="Notes" help="Property help" invalid error-message="Property error">
        <span slot="help">Slot help</span>
        <span slot="error">Slot error</span>
      </ds-textarea>
    `);
    await element.updateComplete;

    const helpSlot = element.shadowRoot?.querySelector('slot[name="help"]') as HTMLSlotElement;
    const errorSlot = element.shadowRoot?.querySelector('slot[name="error"]') as HTMLSlotElement;
    expect(
      helpSlot
        .assignedNodes({ flatten: true })
        .map((node) => node.textContent?.trim())
        .join(''),
    ).toContain('Slot help');
    expect(
      errorSlot
        .assignedNodes({ flatten: true })
        .map((node) => node.textContent?.trim())
        .join(''),
    ).toContain('Slot error');
  });

  test('applies rows and resize to the inner textarea', async () => {
    const element = await mount(
      html`<ds-textarea label="Notes" rows="5" resize="none"></ds-textarea>`,
    );
    expect(innerTextarea(element).rows).toBe(5);
    expect(getComputedStyle(innerTextarea(element)).resize).toBe('none');

    element.rows = 4;
    element.resize = 'both';
    await element.updateComplete;
    expect(innerTextarea(element).rows).toBe(4);
    expect(element.getAttribute('resize')).toBe('both');
    expect(getComputedStyle(innerTextarea(element)).resize).toBe('both');
  });

  test('defaults rows to 3 and resize to vertical', async () => {
    const element = await mount(html`<ds-textarea label="Notes"></ds-textarea>`);
    expect(element.rows).toBe(3);
    expect(innerTextarea(element).rows).toBe(3);
    expect(element.resize).toBe('vertical');
    expect(getComputedStyle(innerTextarea(element)).resize).toBe('vertical');
  });

  test('fires composed ds-input and ds-change payloads', async () => {
    const element = await mount(html`<ds-textarea label="Notes"></ds-textarea>`);
    const inputs: CustomEvent[] = [];
    const changes: CustomEvent[] = [];
    document.body.addEventListener('ds-input', (event) => {
      inputs.push(event as CustomEvent);
    });
    document.body.addEventListener('ds-change', (event) => {
      changes.push(event as CustomEvent);
    });

    const textarea = innerTextarea(element);
    textarea.focus();
    await userEvent.keyboard('Ada');
    textarea.blur();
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

  test('accepts keyboard input including newlines', async () => {
    const element = await mount(html`<ds-textarea label="Notes"></ds-textarea>`);
    innerTextarea(element).focus();
    await userEvent.keyboard('Hello{Enter}World');
    await element.updateComplete;
    expect(element.value).toBe('Hello\nWorld');
  });

  test('re-enables the inner textarea after disabled flips true to false', async () => {
    const element = await mount(
      html`<form><ds-textarea label="Notes"></ds-textarea></form>`,
    );

    element.disabled = true;
    await element.updateComplete;
    expect(innerTextarea(element).disabled).toBe(true);

    element.disabled = false;
    await element.updateComplete;
    expect(element.disabled).toBe(false);
    expect(element.hasAttribute('disabled')).toBe(false);
    expect(innerTextarea(element).disabled).toBe(false);
  });

  test('does not dispatch events when disabled', async () => {
    const disabled = await mount(
      html`<ds-textarea label="Disabled" disabled value="Locked"></ds-textarea>`,
    );
    let events = 0;
    disabled.addEventListener('ds-input', () => {
      events += 1;
    });
    disabled.addEventListener('ds-change', () => {
      events += 1;
    });
    innerTextarea(disabled).dispatchEvent(new Event('input', { bubbles: true }));
    innerTextarea(disabled).dispatchEvent(new Event('change', { bubbles: true }));
    expect(events).toBe(0);
    expect(innerTextarea(disabled).disabled).toBe(true);
  });

  test('blocks typing and suppresses events when readonly', async () => {
    const readonly = await mount(
      html`<ds-textarea label="Readonly" readonly value="Fixed"></ds-textarea>`,
    );
    expect(readonly.readonly).toBe(true);
    expect(innerTextarea(readonly).readOnly).toBe(true);
    let events = 0;
    readonly.addEventListener('ds-input', () => {
      events += 1;
    });
    readonly.addEventListener('ds-change', () => {
      events += 1;
    });
    innerTextarea(readonly).focus();
    await userEvent.keyboard('x');
    innerTextarea(readonly).dispatchEvent(new Event('input', { bubbles: true }));
    innerTextarea(readonly).dispatchEvent(new Event('change', { bubbles: true }));
    expect(readonly.value).toBe('Fixed');
    expect(events).toBe(0);
  });

  test('submits FormData and resets to the initial attribute default', async () => {
    render(html`
      <form id="textarea-form">
        <ds-textarea name="notes" label="Notes" value="start notes"></ds-textarea>
      </form>
    `);
    const element = document.querySelector('ds-textarea') as DsTextarea;
    const form = document.querySelector('#textarea-form') as HTMLFormElement;
    await element.updateComplete;

    expect(new FormData(form).get('notes')).toBe('start notes');

    element.value = 'changed notes';
    await element.updateComplete;
    expect(element.getAttribute('value')).toBe('start notes');
    expect(new FormData(form).get('notes')).toBe('changed notes');

    form.reset();
    await element.updateComplete;
    expect(element.value).toBe('start notes');
    expect(new FormData(form).get('notes')).toBe('start notes');
  });

  test('honors formDisabledCallback from a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-textarea name="notes" label="Notes" value="Oslo"></ds-textarea>
        </fieldset>
      </form>
    `);
    const element = document.querySelector('ds-textarea') as DsTextarea;
    await element.updateComplete;

    expect(innerTextarea(element).disabled).toBe(true);
    let events = 0;
    element.addEventListener('ds-input', () => {
      events += 1;
    });
    innerTextarea(element).dispatchEvent(new Event('input', { bubbles: true }));
    expect(events).toBe(0);
    expect(element.hasAttribute('disabled')).toBe(false);
    applyTheme('light');
    expect(getComputedStyle(element).opacity).toBe('0.5');
    expect(getComputedStyle(innerTextarea(element)).cursor).toBe('not-allowed');
    const field = element.shadowRoot?.querySelector('.field');
    if (!(field instanceof HTMLElement)) {
      throw new Error('textarea field missing');
    }
    expect(getComputedStyle(field).backgroundColor).toBe('rgb(243, 244, 246)');
  });

  test('resets to the HTML attribute default after a pre-connect property write', async () => {
    const form = document.createElement('form');
    const element = document.createElement('ds-textarea');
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
      <form id="textarea-reset-validity">
        <ds-textarea name="notes" label="Notes" value="ok"></ds-textarea>
      </form>
    `);
    const element = document.querySelector('ds-textarea') as DsTextarea;
    const form = document.querySelector('#textarea-reset-validity') as HTMLFormElement;
    await element.updateComplete;

    element.setCustomValidity('msg');
    expect(element.validity.customError).toBe(true);
    form.reset();
    await element.updateComplete;
    expect(element.validity.customError).toBe(false);
  });

  test('validates required, minlength, and maxlength constraints', async () => {
    const element = await mount(html`
      <ds-textarea label="Code" required minlength="2" maxlength="4"></ds-textarea>
    `);

    expect(element.checkValidity()).toBe(false);
    expect(element.validity.valueMissing).toBe(true);
    expect(element.reportValidity()).toBe(false);

    innerTextarea(element).focus();
    await userEvent.keyboard('a');
    await element.updateComplete;
    expect(element.validity.tooShort).toBe(true);

    element.value = '';
    await element.updateComplete;
    innerTextarea(element).focus();
    await userEvent.keyboard('AB');
    await element.updateComplete;
    innerTextarea(element).focus();
    await userEvent.keyboard('CDEF');
    await element.updateComplete;
    expect(innerTextarea(element).maxLength).toBe(4);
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
      html`<ds-textarea label="Select me" value="hello"></ds-textarea>`,
    );

    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(innerTextarea(element));

    element.select();
    expect(innerTextarea(element).selectionStart).toBe(0);
    expect(innerTextarea(element).selectionEnd).toBe(5);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-textarea label="Accessible field" value="Ready">
        <span slot="help">Helper text</span>
      </ds-textarea>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
