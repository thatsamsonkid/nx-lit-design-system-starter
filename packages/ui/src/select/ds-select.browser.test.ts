import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsOption } from './ds-option.js';
import type { DsOptionGroup } from './ds-option-group.js';
import type { DsSelect, DsSelectChangeEventDetail } from './ds-select.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-select');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-select did not render');
  }
  await (element as DsSelect).updateComplete;
  const groups = queryGroups(element as DsSelect);
  await Promise.all(groups.map((group) => group.updateComplete));
  const options = queryOptions(element as DsSelect);
  await Promise.all(options.map((option) => option.updateComplete));
  await (element as DsSelect).updateComplete;
  return element as DsSelect;
}

function queryGroups(select: DsSelect): DsOptionGroup[] {
  return Array.from(select.querySelectorAll('ds-option-group')) as DsOptionGroup[];
}

function queryOptions(select: DsSelect): DsOption[] {
  return Array.from(select.querySelectorAll('ds-option')) as DsOption[];
}

function triggerOf(select: DsSelect): HTMLButtonElement {
  const trigger = select.shadowRoot?.querySelector('[part="trigger"]');
  if (!(trigger instanceof HTMLButtonElement)) {
    throw new Error('combobox trigger missing');
  }
  return trigger;
}

function listboxOf(select: DsSelect): HTMLElement {
  const listbox = select.shadowRoot?.querySelector('[part="listbox"]');
  if (!(listbox instanceof HTMLElement)) {
    throw new Error('listbox missing');
  }
  return listbox;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

async function openWith(select: DsSelect, action: () => Promise<void> | void) {
  triggerOf(select).focus();
  await action();
  await select.updateComplete;
  await Promise.all(queryOptions(select).map((option) => option.updateComplete));
}

describe('ds-select', () => {
  test('opens and closes from click, Enter, Space, ArrowDown, and ArrowUp', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
      </ds-select>
    `);
    const opened: Event[] = [];
    const closed: Event[] = [];
    select.addEventListener('ds-open', (event) => opened.push(event));
    select.addEventListener('ds-close', (event) => closed.push(event));

    triggerOf(select).click();
    await select.updateComplete;
    expect(select.open).toBe(true);
    expect(triggerOf(select).getAttribute('aria-expanded')).toBe('true');
    expect(opened).toHaveLength(1);

    triggerOf(select).click();
    await select.updateComplete;
    expect(select.open).toBe(false);
    expect(closed).toHaveLength(1);

    await openWith(select, () => userEvent.keyboard('{Enter}'));
    expect(select.open).toBe(true);
    await userEvent.keyboard('{Escape}');
    await select.updateComplete;
    expect(select.open).toBe(false);

    await openWith(select, () => userEvent.keyboard(' '));
    expect(select.open).toBe(true);
    await userEvent.keyboard('{Escape}');
    await select.updateComplete;

    await openWith(select, () => userEvent.keyboard('{ArrowDown}'));
    expect(select.open).toBe(true);
    await userEvent.keyboard('{Escape}');
    await select.updateComplete;

    await openWith(select, () => userEvent.keyboard('{ArrowUp}'));
    expect(select.open).toBe(true);
  });

  test('Home and End open to the first and last enabled options', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple" disabled>Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
        <ds-option value="plum">Plum</ds-option>
        <ds-option value="fig" disabled>Fig</ds-option>
      </ds-select>
    `);
    const options = queryOptions(select);

    await openWith(select, () => userEvent.keyboard('{Home}'));
    expect(select.open).toBe(true);
    expect(document.activeElement).toBe(options[1]);

    await userEvent.keyboard('{Escape}');
    await select.updateComplete;

    await openWith(select, () => userEvent.keyboard('{End}'));
    expect(document.activeElement).toBe(options[2]);
  });

  test('moves the active option with arrows, skipping disabled items', async () => {
    const select = await mount(html`
      <ds-select value="pear">
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
        <ds-option value="plum" disabled>Plum</ds-option>
        <ds-option value="fig">Fig</ds-option>
      </ds-select>
    `);
    const options = queryOptions(select);
    await openWith(select, () => userEvent.keyboard('{ArrowDown}'));
    expect(document.activeElement).toBe(options[1]);

    await userEvent.keyboard('{ArrowDown}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[3]);

    await userEvent.keyboard('{ArrowUp}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[1]);

    await userEvent.keyboard('{Home}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[0]);

    await userEvent.keyboard('{End}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[3]);
  });

  test('commits with Enter and restores trigger focus', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
      </ds-select>
    `);
    const events: DsSelectChangeEventDetail[] = [];
    select.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsSelectChangeEventDetail>).detail);
    });

    await openWith(select, () => userEvent.keyboard('{Enter}'));
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Enter}');
    await select.updateComplete;

    expect(select.value).toBe('pear');
    expect(select.open).toBe(false);
    expect(events).toHaveLength(1);
    expect(events[0]?.value).toBe('pear');
    expect(events[0]?.values).toEqual(['pear']);
    expect(select.shadowRoot?.activeElement).toBe(triggerOf(select));
  });

  test('Escape cancels without changing value and restores trigger focus', async () => {
    const select = await mount(html`
      <ds-select value="apple">
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
      </ds-select>
    `);
    let changes = 0;
    select.addEventListener('ds-change', () => {
      changes += 1;
    });

    await openWith(select, () => userEvent.keyboard('{Enter}'));
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Escape}');
    await select.updateComplete;

    expect(select.value).toBe('apple');
    expect(select.open).toBe(false);
    expect(changes).toBe(0);
    expect(select.shadowRoot?.activeElement).toBe(triggerOf(select));
  });

  test('Tab closes the listbox', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
      </ds-select>
    `);
    await openWith(select, () => userEvent.keyboard('{Enter}'));
    expect(select.open).toBe(true);
    await userEvent.keyboard('{Tab}');
    await select.updateComplete;
    expect(select.open).toBe(false);
  });

  test('typeahead selects a match while closed and moves while open', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
        <ds-option value="plum">Plum</ds-option>
      </ds-select>
    `);
    const options = queryOptions(select);
    triggerOf(select).focus();
    await userEvent.keyboard('p');
    await select.updateComplete;
    expect(select.value).toBe('pear');
    expect(select.open).toBe(false);

    await userEvent.keyboard('{Enter}');
    await select.updateComplete;
    await userEvent.keyboard('p');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[2]);
  });

  test('selects a clicked option and skips disabled options', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear" disabled>Pear</ds-option>
        <ds-option value="plum">Plum</ds-option>
      </ds-select>
    `);
    const options = queryOptions(select);
    const events: DsSelectChangeEventDetail[] = [];
    select.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsSelectChangeEventDetail>).detail);
    });

    select.show();
    await select.updateComplete;
    options[1]?.click();
    expect(select.value).toBe('');
    expect(events).toHaveLength(0);

    options[2]?.click();
    await select.updateComplete;
    expect(select.value).toBe('plum');
    expect(select.open).toBe(false);
    expect(events[0]?.value).toBe('plum');
    expect(events[0]?.values).toEqual(['plum']);
    expect(events[0]?.originalEvent).toBeInstanceOf(Event);
    await expect.element(page.getByRole('combobox', { name: /Fruit/ })).toBeVisible();
  });

  test('re-enables the trigger after disabled flips true to false', async () => {
    const select = await mount(html`
      <form>
        <ds-select value="apple">
          <span slot="label">Fruit</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option value="pear">Pear</ds-option>
        </ds-select>
      </form>
    `);

    select.disabled = true;
    await select.updateComplete;
    expect(triggerOf(select).disabled).toBe(true);

    select.disabled = false;
    await select.updateComplete;
    expect(select.disabled).toBe(false);
    expect(select.hasAttribute('disabled')).toBe(false);
    expect(triggerOf(select).disabled).toBe(false);
  });

  test('keeps the trigger disabled when host disabled flips inside a disabled fieldset', async () => {
    render(html`
      <form>
        <fieldset disabled>
          <ds-select name="fruit" value="apple">
            <span slot="label">Fruit</span>
            <ds-option value="apple">Apple</ds-option>
            <ds-option value="pear">Pear</ds-option>
          </ds-select>
        </fieldset>
      </form>
    `);
    const select = document.querySelector('ds-select') as DsSelect;
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));
    await select.updateComplete;
    expect(triggerOf(select).disabled).toBe(true);

    select.disabled = true;
    await select.updateComplete;
    expect(triggerOf(select).disabled).toBe(true);

    select.disabled = false;
    await select.updateComplete;
    expect(select.disabled).toBe(false);
    expect(select.hasAttribute('disabled')).toBe(false);
    expect(triggerOf(select).disabled).toBe(true);
  });

  test('stays focusable when readonly, blocks opening and selection, and still submits', async () => {
    render(html`
      <form id="select-readonly-form">
        <ds-select name="fruit" value="apple" readonly>
          <span slot="label">Fruit</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option value="pear">Pear</ds-option>
        </ds-select>
      </form>
    `);
    const select = document.querySelector('ds-select') as DsSelect;
    const form = document.querySelector('#select-readonly-form') as HTMLFormElement;
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));
    await select.updateComplete;
    let changes = 0;
    let opens = 0;
    select.addEventListener('ds-change', () => {
      changes += 1;
    });
    select.addEventListener('ds-open', () => {
      opens += 1;
    });
    const trigger = triggerOf(select);

    expect(select.hasAttribute('readonly')).toBe(true);
    expect(trigger.disabled).toBe(false);
    expect(trigger.getAttribute('aria-readonly')).toBe('true');
    select.focus();
    expect(select.shadowRoot?.activeElement).toBe(trigger);

    trigger.click();
    await select.updateComplete;
    expect(select.open).toBe(false);

    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('p');
    await select.updateComplete;
    expect(select.open).toBe(false);
    expect(select.value).toBe('apple');
    expect(opens).toBe(0);
    expect(changes).toBe(0);
    expect(new FormData(form).get('fruit')).toBe('apple');
  });

  test('does not open or fire events when disabled', async () => {
    const select = await mount(html`
      <ds-select disabled value="apple">
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
      </ds-select>
    `);
    let opens = 0;
    let changes = 0;
    select.addEventListener('ds-open', () => {
      opens += 1;
    });
    select.addEventListener('ds-change', () => {
      changes += 1;
    });

    select.show();
    triggerOf(select).click();
    queryOptions(select)[1]?.click();
    await select.updateComplete;
    expect(select.open).toBe(false);
    expect(opens).toBe(0);
    expect(changes).toBe(0);
    expect(select.value).toBe('apple');
  });

  test('submits the selected value in FormData and resets to the attribute default', async () => {
    render(html`
      <form id="select-form">
        <ds-select name="fruit" value="pear">
          <span slot="label">Fruit</span>
          <ds-option value="apple">Apple</ds-option>
          <ds-option value="pear">Pear</ds-option>
        </ds-select>
      </form>
    `);
    const select = document.querySelector('ds-select') as DsSelect;
    const form = document.querySelector('#select-form') as HTMLFormElement;
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));
    await select.updateComplete;

    expect(new FormData(form).get('fruit')).toBe('pear');

    select.show();
    await select.updateComplete;
    queryOptions(select)[0]?.click();
    await select.updateComplete;
    expect(select.getAttribute('value')).toBe('pear');
    expect(new FormData(form).get('fruit')).toBe('apple');

    form.reset();
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));
    expect(select.value).toBe('pear');
    expect(new FormData(form).get('fruit')).toBe('pear');
  });

  test('closes on outside click without stealing focus from the clicked control', async () => {
    render(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
      </ds-select>
      <input id="after-select" />
    `);
    const select = document.querySelector('ds-select') as DsSelect;
    const input = document.querySelector('#after-select') as HTMLInputElement;
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));

    select.show();
    await select.updateComplete;
    expect(select.open).toBe(true);

    await userEvent.click(input);
    await select.updateComplete;
    expect(select.open).toBe(false);
    expect(document.activeElement).toBe(input);
    expect(select.shadowRoot?.activeElement).not.toBe(triggerOf(select));
  });

  test('preserves and clears a custom validity message across checkValidity', async () => {
    const select = await mount(html`
      <ds-select value="apple">
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
      </ds-select>
    `);

    select.setCustomValidity('Custom error');
    expect(select.checkValidity()).toBe(false);
    expect(select.validity.customError).toBe(true);
    expect(select.validationMessage).toBe('Custom error');

    select.setCustomValidity('');
    expect(select.validity.customError).toBe(false);
    expect(select.checkValidity()).toBe(true);
    expect(select.validationMessage).toBe('');
  });

  test('fails required validation until a value is selected', async () => {
    const select = await mount(html`
      <ds-select required>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
      </ds-select>
    `);
    expect(select.checkValidity()).toBe(false);
    expect(select.validity.valueMissing).toBe(true);
    expect(select.reportValidity()).toBe(false);

    select.show();
    await select.updateComplete;
    queryOptions(select)[0]?.click();
    await select.updateComplete;
    expect(select.checkValidity()).toBe(true);
  });

  test('delegates focus to the combobox trigger', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
      </ds-select>
    `);
    select.focus();
    expect(select.shadowRoot?.activeElement).toBe(triggerOf(select));
    expect(select.shadowRoot?.delegatesFocus).toBe(true);
  });

  test('exposes combobox and listbox semantics', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
      </ds-select>
    `);
    const trigger = triggerOf(select);
    const listbox = listboxOf(select);
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.getAttribute('aria-controls')).toBe(listbox.id);
    expect(listbox.getAttribute('role')).toBe('listbox');
    expect(listbox.getAttribute('popover')).toBe('auto');
    for (const option of queryOptions(select)) {
      expect(option.getAttribute('role')).toBe('option');
    }
  });

  test('matches the trigger width while open', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
      </ds-select>
    `);
    select.show();
    await select.updateComplete;
    const triggerWidth = triggerOf(select).getBoundingClientRect().width;
    const listboxWidth = listboxOf(select).getBoundingClientRect().width;
    expect(Math.abs(listboxWidth - triggerWidth)).toBeLessThan(2);
  });

  test('has no axe-core violations in light and dark themes, closed and open', async () => {
    const select = await mount(html`
      <ds-select value="apple">
        <span slot="label">Accessible fruit</span>
        <span slot="help">Choose one option</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="pear">Pear</ds-option>
        <ds-option value="plum" disabled>Plum</ds-option>
      </ds-select>
    `);

    applyTheme('light');
    expect((await axe.run(select)).violations).toEqual([]);

    select.show();
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));
    expect((await axe.run(select)).violations).toEqual([]);

    applyTheme('dark');
    await select.updateComplete;
    expect((await axe.run(select)).violations).toEqual([]);

    select.hide();
    await select.updateComplete;
    expect((await axe.run(select)).violations).toEqual([]);
    applyTheme('light');
  });

  test('discovers grouped options in document order and exposes group semantics', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Produce</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option-group label="Citrus">
          <ds-option value="lemon">Lemon</ds-option>
          <ds-option value="lime">Lime</ds-option>
        </ds-option-group>
        <ds-option-group>
          <span slot="label">Berries</span>
          <ds-option value="kiwi">Kiwi</ds-option>
        </ds-option-group>
      </ds-select>
    `);
    const options = queryOptions(select);
    expect(options.map((option) => option.value)).toEqual([
      'apple',
      'lemon',
      'lime',
      'kiwi',
    ]);

    const citrus = queryGroups(select)[0];
    const berries = queryGroups(select)[1];
    const citrusGroup = citrus?.shadowRoot?.querySelector('[role="group"]');
    const citrusLabel = citrus?.shadowRoot?.querySelector('[part="label"]');
    expect(citrusGroup).toBeTruthy();
    expect(citrusLabel?.id).toBeTruthy();
    expect(citrusGroup?.getAttribute('aria-labelledby')).toBe(citrusLabel?.id);
    expect(citrusLabel?.textContent).toContain('Citrus');
    expect(berries?.querySelector('[slot="label"]')?.textContent).toContain('Berries');
    const berriesGroup = berries?.shadowRoot?.querySelector('[role="group"]');
    const berriesLabel = berries?.shadowRoot?.querySelector('[part="label"]');
    expect(berriesGroup?.getAttribute('aria-labelledby')).toBe(berriesLabel?.id);

    select.show();
    await select.updateComplete;
    await userEvent.keyboard('{ArrowDown}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[1]);
    await userEvent.keyboard('{End}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[3]);
  });

  test('skips disabled groups in keyboard navigation and restores option disabled state', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Produce</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option-group label="Citrus" disabled>
          <ds-option value="lemon">Lemon</ds-option>
          <ds-option value="lime" disabled>Lime</ds-option>
        </ds-option-group>
        <ds-option value="kiwi">Kiwi</ds-option>
      </ds-select>
    `);
    const options = queryOptions(select);
    const group = queryGroups(select)[0];
    expect(options[1]?.disabled).toBe(false);
    expect(options[1]?.hasAttribute('disabled')).toBe(false);
    expect(options[1]?.getAttribute('aria-disabled')).toBe('true');
    expect(options[2]?.disabled).toBe(true);

    await openWith(select, () => userEvent.keyboard('{Home}'));
    expect(document.activeElement).toBe(options[0]);
    await userEvent.keyboard('{ArrowDown}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[3]);
    await userEvent.keyboard('{End}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[3]);

    options[1]?.click();
    expect(select.value).toBe('');

    if (!group) {
      throw new Error('missing option group');
    }
    group.disabled = false;
    await group.updateComplete;
    await select.updateComplete;
    await Promise.all(options.map((option) => option.updateComplete));
    expect(options[1]?.disabled).toBe(false);
    expect(options[1]?.hasAttribute('disabled')).toBe(false);
    expect(options[1]?.getAttribute('aria-disabled')).toBe('false');
    expect(options[2]?.disabled).toBe(true);
    expect(options[2]?.getAttribute('aria-disabled')).toBe('true');

    await userEvent.keyboard('{Home}');
    await select.updateComplete;
    await userEvent.keyboard('{ArrowDown}');
    await select.updateComplete;
    expect(document.activeElement).toBe(options[1]);
  });

  test('typeahead skips group headers and disabled groups', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Produce</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option-group label="Citrus" disabled>
          <ds-option value="lemon">Lemon</ds-option>
        </ds-option-group>
        <ds-option-group label="Berries">
          <ds-option value="lime">Lime</ds-option>
        </ds-option-group>
      </ds-select>
    `);
    triggerOf(select).focus();
    await userEvent.keyboard('l');
    await select.updateComplete;
    expect(select.value).toBe('lime');
  });

  test('has no axe-core violations with grouped options open and closed', async () => {
    const select = await mount(html`
      <ds-select value="lemon">
        <span slot="label">Grouped produce</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option-group label="Citrus">
          <ds-option value="lemon">Lemon</ds-option>
          <ds-option value="lime">Lime</ds-option>
        </ds-option-group>
        <ds-option-group label="Unavailable" disabled>
          <ds-option value="kiwi">Kiwi</ds-option>
        </ds-option-group>
      </ds-select>
    `);
    expect((await axe.run(select)).violations).toEqual([]);
    select.show();
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));
    expect((await axe.run(select)).violations).toEqual([]);
  });

  test('toggles multiple values, keeps the popover open, and submits FormData entries', async () => {
    render(html`
      <form id="multi-select-form">
        <ds-select name="topping" multiple placeholder="Choose toppings">
          <span slot="label">Toppings</span>
          <ds-option value="cheese">Cheese</ds-option>
          <ds-option value="olives">Olives</ds-option>
          <ds-option value="pepper">Pepper</ds-option>
        </ds-select>
      </form>
    `);
    const select = document.querySelector('ds-select') as DsSelect;
    const form = document.querySelector('#multi-select-form') as HTMLFormElement;
    await select.updateComplete;
    await Promise.all(queryOptions(select).map((option) => option.updateComplete));
    await select.updateComplete;

    const events: DsSelectChangeEventDetail[] = [];
    select.addEventListener('ds-change', (event) => {
      events.push((event as CustomEvent<DsSelectChangeEventDetail>).detail);
    });

    expect(select.multiple).toBe(true);
    expect(select.hasAttribute('multiple')).toBe(true);
    expect(listboxOf(select).getAttribute('aria-multiselectable')).toBe('true');
    expect(select.values).toEqual([]);
    expect(new FormData(form).getAll('topping')).toEqual([]);

    select.show();
    await select.updateComplete;
    queryOptions(select)[0]?.click();
    await select.updateComplete;
    expect(select.open).toBe(true);
    expect(select.values).toEqual(['cheese']);
    expect(select.value).toBe('cheese');
    expect(events).toHaveLength(1);
    expect(events[0]?.values).toEqual(['cheese']);
    expect(new FormData(form).getAll('topping')).toEqual(['cheese']);

    queryOptions(select)[1]?.click();
    await select.updateComplete;
    expect(select.open).toBe(true);
    expect(select.values).toEqual(['cheese', 'olives']);
    expect(select.value).toBe('cheese');
    expect(
      select.shadowRoot?.querySelector('[part="value"]')?.textContent?.trim(),
    ).toBe('Cheese, Olives');
    expect(new FormData(form).getAll('topping')).toEqual(['cheese', 'olives']);

    queryOptions(select)[0]?.click();
    await select.updateComplete;
    expect(select.values).toEqual(['olives']);
    expect(select.open).toBe(true);

    await userEvent.keyboard('{Escape}');
    await select.updateComplete;
    expect(select.open).toBe(false);
  });

  test('summarizes many multi-select labels and toggles with Enter without closing', async () => {
    const select = await mount(html`
      <ds-select multiple placeholder="Choose toppings">
        <span slot="label">Toppings</span>
        <ds-option value="cheese">Cheese</ds-option>
        <ds-option value="olives">Olives</ds-option>
        <ds-option value="pepper">Pepper</ds-option>
      </ds-select>
    `);
    select.values = ['cheese', 'olives', 'pepper'];
    await select.updateComplete;
    expect(
      select.shadowRoot?.querySelector('[part="value"]')?.textContent?.trim(),
    ).toBe('3 selected');

    await openWith(select, () => userEvent.keyboard('{Enter}'));
    await userEvent.keyboard('{Enter}');
    await select.updateComplete;
    expect(select.open).toBe(true);
    expect(select.values.includes('cheese')).toBe(false);
  });

  test('fails required validation in multiple mode until a value is selected', async () => {
    const select = await mount(html`
      <ds-select multiple required name="topping">
        <span slot="label">Toppings</span>
        <ds-option value="cheese">Cheese</ds-option>
      </ds-select>
    `);
    expect(select.checkValidity()).toBe(false);
    expect(select.validity.valueMissing).toBe(true);

    select.show();
    await select.updateComplete;
    queryOptions(select)[0]?.click();
    await select.updateComplete;
    expect(select.values).toEqual(['cheese']);
    expect(select.checkValidity()).toBe(true);
  });

  test('blocks multiple toggles when readonly or disabled', async () => {
    const readonlySelect = await mount(html`
      <ds-select multiple readonly>
        <span slot="label">Readonly toppings</span>
        <ds-option value="cheese">Cheese</ds-option>
        <ds-option value="olives">Olives</ds-option>
      </ds-select>
    `);
    readonlySelect.values = ['cheese'];
    await readonlySelect.updateComplete;
    triggerOf(readonlySelect).click();
    await readonlySelect.updateComplete;
    expect(readonlySelect.open).toBe(false);
    queryOptions(readonlySelect)[1]?.click();
    expect(readonlySelect.values).toEqual(['cheese']);

    render(html`
      <ds-select id="disabled-multi" multiple disabled>
        <span slot="label">Disabled toppings</span>
        <ds-option value="cheese">Cheese</ds-option>
      </ds-select>
    `);
    const disabledSelect = document.querySelector('#disabled-multi') as DsSelect;
    await disabledSelect.updateComplete;
    await Promise.all(
      queryOptions(disabledSelect).map((option) => option.updateComplete),
    );
    disabledSelect.show();
    queryOptions(disabledSelect)[0]?.click();
    await disabledSelect.updateComplete;
    expect(disabledSelect.open).toBe(false);
    expect(disabledSelect.values).toEqual([]);
  });

  test('has no axe-core violations in multiple mode, closed and open', async () => {
    const select = await mount(html`
      <ds-select multiple>
        <span slot="label">Accessible toppings</span>
        <ds-option value="cheese">Cheese</ds-option>
        <ds-option value="olives">Olives</ds-option>
      </ds-select>
    `);
    select.values = ['cheese'];
    await select.updateComplete;
    expect((await axe.run(select)).violations).toEqual([]);
    select.show();
    await select.updateComplete;
    expect((await axe.run(select)).violations).toEqual([]);
  });

  test('closes instead of immediately reopening on a real pointer click of the trigger', async () => {
    const select = await mount(html`
      <ds-select>
        <span slot="label">Fruit</span>
        <ds-option value="apple">Apple</ds-option>
        <ds-option value="banana">Banana</ds-option>
      </ds-select>
    `);
    const trigger = triggerOf(select);
    await userEvent.click(trigger);
    await select.updateComplete;
    expect(select.open).toBe(true);

    await userEvent.click(trigger);
    await select.updateComplete;
    expect(select.open).toBe(false);
  });
});
