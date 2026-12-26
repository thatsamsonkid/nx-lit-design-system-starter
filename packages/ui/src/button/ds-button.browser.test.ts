import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsButton } from './ds-button.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-button');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-button did not render');
  }
  await (element as DsButton).updateComplete;
  return element as DsButton;
}

function innerButton(element: DsButton): HTMLButtonElement {
  const button = element.shadowRoot?.querySelector('button');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('native button missing from shadow root');
  }
  return button;
}

describe('ds-button', () => {
  test('renders label content through the default slot in Shadow DOM', async () => {
    const element = await mount(html`<ds-button>Save changes</ds-button>`);

    expect(element.shadowRoot).toBeTruthy();
    expect(element.shadowRoot?.querySelector('slot')).toBeTruthy();
    await expect.element(page.getByRole('button', { name: 'Save changes' })).toBeVisible();
    expect(element.textContent?.trim()).toBe('Save changes');
  });

  test('reflects variant, size, and disabled to attributes and properties', async () => {
    const element = await mount(
      html`<ds-button variant="secondary" size="lg">Filter</ds-button>`,
    );

    expect(element.variant).toBe('secondary');
    expect(element.size).toBe('lg');
    expect(element.getAttribute('variant')).toBe('secondary');
    expect(element.getAttribute('size')).toBe('lg');

    element.variant = 'ghost';
    element.size = 'sm';
    element.disabled = true;
    await element.updateComplete;

    expect(element.getAttribute('variant')).toBe('ghost');
    expect(element.getAttribute('size')).toBe('sm');
    expect(element.hasAttribute('disabled')).toBe(true);
    expect(innerButton(element).disabled).toBe(true);

    element.removeAttribute('disabled');
    await element.updateComplete;
    expect(element.disabled).toBe(false);
  });

  test('fires ds-press on click with composed bubbling detail', async () => {
    const element = await mount(html`<ds-button>Press me</ds-button>`);
    const events: CustomEvent[] = [];
    document.body.addEventListener('ds-press', (event) => {
      events.push(event as CustomEvent);
    });

    await page.getByRole('button', { name: 'Press me' }).click();

    expect(events).toHaveLength(1);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);
    expect(events[0]?.detail.originalEvent).toBeInstanceOf(Event);
    expect(element).toBeTruthy();
  });

  test('activates with Enter and Space', async () => {
    await mount(html`<ds-button>Keyboard</ds-button>`);
    let presses = 0;
    document.body.addEventListener('ds-press', () => {
      presses += 1;
    });

    const button = page.getByRole('button', { name: 'Keyboard' });
    await button.click();
    presses = 0;

    (await button.element()).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');

    expect(presses).toBe(2);
  });

  test('does not dispatch ds-press when disabled', async () => {
    const element = await mount(html`<ds-button disabled>Nope</ds-button>`);
    let presses = 0;
    element.addEventListener('ds-press', () => {
      presses += 1;
    });

    innerButton(element).click();
    expect(presses).toBe(0);
  });

  test('delegates focus to the native button', async () => {
    const element = await mount(html`<ds-button>Focusable</ds-button>`);

    element.focus();
    expect(element.shadowRoot?.activeElement).toBe(innerButton(element));
  });

  test('gives the secondary variant a distinct hover background', async () => {
    const element = await mount(
      html`<ds-button variant="secondary">Secondary</ds-button>`,
    );
    const button = innerButton(element);
    const resting = getComputedStyle(button).backgroundColor;

    await userEvent.hover(button);
    const hovered = getComputedStyle(button).backgroundColor;
    expect(hovered).not.toBe(resting);

    const styleText = [...(element.shadowRoot?.adoptedStyleSheets ?? [])]
      .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
      .join('\n');
    expect(styleText).toContain('--ds-color-bg-subtle');
    expect(styleText).toMatch(/variant=.secondary.[^{]*:hover/);
  });

  test('applies --ds-* token values to the rendered control', async () => {
    document.documentElement.style.setProperty('--ds-color-accent', 'rgb(12, 34, 56)');
    const element = await mount(html`<ds-button>Token</ds-button>`);
    const styles = getComputedStyle(innerButton(element));

    expect(styles.backgroundColor).toBe('rgb(12, 34, 56)');
    document.documentElement.style.removeProperty('--ds-color-accent');
  });

  test('has no axe-core violations', async () => {
    const element = await mount(html`<ds-button>Accessible</ds-button>`);
    const results = await axe.run(element);

    expect(results.violations).toEqual([]);
  });

  test('omits aria-pressed and detail.pressed on a standard button', async () => {
    const element = await mount(html`<ds-button>Save</ds-button>`);
    const details: Array<{ pressed?: boolean }> = [];
    element.addEventListener('ds-press', (event) => {
      details.push((event as CustomEvent<{ pressed?: boolean }>).detail);
    });

    expect(innerButton(element).hasAttribute('aria-pressed')).toBe(false);
    await page.getByRole('button', { name: 'Save' }).click();
    expect(details).toHaveLength(1);
    expect(details[0]?.pressed).toBeUndefined();
    expect(element.pressed).toBe(false);
  });

  test('toggles aria-pressed on click, Enter, and Space', async () => {
    const element = await mount(html`<ds-button toggle>Bold</ds-button>`);
    const pressedValues: boolean[] = [];
    element.addEventListener('ds-press', (event) => {
      pressedValues.push((event as CustomEvent<{ pressed?: boolean }>).detail.pressed === true);
    });
    const button = innerButton(element);

    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(element.hasAttribute('pressed')).toBe(false);

    await page.getByRole('button', { name: 'Bold' }).click();
    await element.updateComplete;
    expect(element.pressed).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');

    button.focus();
    await userEvent.keyboard('{Enter}');
    await element.updateComplete;
    expect(element.pressed).toBe(false);
    expect(button.getAttribute('aria-pressed')).toBe('false');

    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(element.pressed).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(pressedValues).toEqual([true, false, true]);
  });

  test('starts pressed when toggle and pressed are set', async () => {
    const element = await mount(html`<ds-button toggle pressed>Italic</ds-button>`);
    expect(element.toggle).toBe(true);
    expect(element.pressed).toBe(true);
    expect(innerButton(element).getAttribute('aria-pressed')).toBe('true');
  });

  test('does not toggle or emit ds-press when a toggle button is disabled', async () => {
    const element = await mount(html`<ds-button toggle disabled>Nope</ds-button>`);
    let presses = 0;
    element.addEventListener('ds-press', () => {
      presses += 1;
    });
    const button = innerButton(element);

    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    button.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await element.updateComplete;

    expect(presses).toBe(0);
    expect(element.pressed).toBe(false);
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  test('has no axe-core violations for toggle pressed states', async () => {
    const element = await mount(html`<ds-button toggle pressed>Pinned</ds-button>`);
    const results = await axe.run(element);
    expect(results.violations).toEqual([]);
  });

  test('keeps native disabled behavior unless focusable-when-disabled is set', async () => {
    const element = await mount(html`<ds-button disabled>Nope</ds-button>`);
    const button = innerButton(element);
    expect(button.disabled).toBe(true);
    expect(button.hasAttribute('aria-disabled')).toBe(false);
    expect(element.hasAttribute('focusable-when-disabled')).toBe(false);
  });

  test('stays tabbable when disabled and focusable-when-disabled, and blocks activation', async () => {
    render(html`
      <button id="before-focusable" type="button">Before</button>
      <form id="focusable-disabled-form">
        <ds-button type="submit" disabled focusable-when-disabled>Submit</ds-button>
      </form>
    `);
    const element = document.querySelector('ds-button') as DsButton;
    await element.updateComplete;
    const button = innerButton(element);
    const form = document.querySelector('#focusable-disabled-form') as HTMLFormElement;
    let presses = 0;
    let hostClicks = 0;
    let submits = 0;
    element.addEventListener('ds-press', () => {
      presses += 1;
    });
    element.addEventListener('click', () => {
      hostClicks += 1;
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits += 1;
    });

    expect(element.hasAttribute('focusable-when-disabled')).toBe(true);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('true');

    (document.querySelector('#before-focusable') as HTMLButtonElement).focus();
    await userEvent.tab();
    expect(element.shadowRoot?.activeElement).toBe(button);

    button.click();
    button.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await element.updateComplete;

    expect(presses).toBe(0);
    expect(hostClicks).toBe(0);
    expect(submits).toBe(0);
  });

  test('does not toggle pressed when a focusable disabled toggle button is activated', async () => {
    const element = await mount(
      html`<ds-button toggle disabled focusable-when-disabled>Pin</ds-button>`,
    );
    let presses = 0;
    element.addEventListener('ds-press', () => {
      presses += 1;
    });
    const button = innerButton(element);
    button.click();
    button.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await element.updateComplete;
    expect(presses).toBe(0);
    expect(element.pressed).toBe(false);
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  test('opens a wrapping tooltip from a focusable disabled button', async () => {
    render(html`
      <ds-tooltip content="Available after saving">
        <ds-button disabled focusable-when-disabled>Publish</ds-button>
      </ds-tooltip>
    `);
    const tooltip = document.querySelector('ds-tooltip') as HTMLElement & {
      open: boolean;
      updateComplete: Promise<boolean>;
    };
    const element = document.querySelector('ds-button') as DsButton;
    await tooltip.updateComplete;
    await element.updateComplete;
    innerButton(element).focus();
    await tooltip.updateComplete;
    expect(tooltip.open).toBe(true);
    const results = await axe.run(tooltip);
    expect(results.violations).toEqual([]);
  });

  test('has no axe-core violations when disabled and focusable-when-disabled', async () => {
    const element = await mount(
      html`<ds-button disabled focusable-when-disabled>Unavailable</ds-button>`,
    );
    const results = await axe.run(element);
    expect(results.violations).toEqual([]);
  });
});
