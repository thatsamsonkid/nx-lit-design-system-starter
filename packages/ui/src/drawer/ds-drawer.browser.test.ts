import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsButton } from '../button/ds-button.js';
import type {
  DsDrawer,
  DsDrawerCloseEventDetail,
  DsDrawerDismissAttemptEventDetail,
  DsDrawerPlacement,
} from './ds-drawer.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-drawer');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-drawer did not render');
  }
  await (element as DsDrawer).updateComplete;
  return element as DsDrawer;
}

function dialogOf(drawer: DsDrawer): HTMLDialogElement {
  const dialog = drawer.shadowRoot?.querySelector('dialog');
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error('native dialog missing');
  }
  return dialog;
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

function styleText(element: DsDrawer): string {
  const cssText = Array.from(element.shadowRoot?.adoptedStyleSheets ?? [])
    .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
    .join('\n');
  return (
    cssText ||
    Array.from(element.shadowRoot?.querySelectorAll('style') ?? [])
      .map((style) => style.textContent ?? '')
      .join('\n')
  );
}

async function waitForOpenAnimation(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 200);
  });
}

describe('ds-drawer', () => {
  test('opens and closes through showModal() and close()', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Narrow the current results.
        <ds-button slot="footer">Apply</ds-button>
      </ds-drawer>
    `);
    const opened: Event[] = [];
    const closed: string[] = [];
    drawer.addEventListener('ds-open', (event) => opened.push(event));
    drawer.addEventListener('ds-close', (event) => {
      closed.push((event as CustomEvent<{ returnValue: string }>).detail.returnValue);
    });

    drawer.showModal();
    await drawer.updateComplete;
    expect(drawer.open).toBe(true);
    expect(dialogOf(drawer).open).toBe(true);
    expect(opened).toHaveLength(1);

    drawer.close('applied');
    await drawer.updateComplete;
    expect(drawer.open).toBe(false);
    expect(dialogOf(drawer).open).toBe(false);
    expect(closed).toEqual(['applied']);
  });

  test('syncs the open property and attribute', async () => {
    const drawer = await mount(html`<ds-drawer label="Notice">Body</ds-drawer>`);
    drawer.open = true;
    await drawer.updateComplete;
    expect(drawer.hasAttribute('open')).toBe(true);
    expect(dialogOf(drawer).open).toBe(true);

    drawer.open = false;
    await drawer.updateComplete;
    expect(drawer.hasAttribute('open')).toBe(false);
    expect(dialogOf(drawer).open).toBe(false);
  });

  test.each(['end', 'start', 'bottom'] as DsDrawerPlacement[])(
    'docks placement=%s and reflects the attribute',
    async (placement) => {
      const drawer = await mount(html`
        <ds-drawer label="Panel" placement=${placement}>
          <span slot="header">Panel</span>
          Docked content
        </ds-drawer>
      `);
      expect(drawer.placement).toBe(placement);
      expect(drawer.getAttribute('placement')).toBe(placement);

      drawer.showModal();
      await drawer.updateComplete;
      await waitForOpenAnimation();
      const dialog = dialogOf(drawer);
      const rect = dialog.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      if (placement === 'end') {
        expect(rect.right).toBeGreaterThan(viewportWidth - 4);
        expect(rect.height).toBeGreaterThan(viewportHeight * 0.9);
        expect(rect.width).toBeLessThanOrEqual(Math.min(viewportWidth, 28 * 16) + 2);
      } else if (placement === 'start') {
        expect(rect.left).toBeLessThan(4);
        expect(rect.height).toBeGreaterThan(viewportHeight * 0.9);
        expect(rect.width).toBeLessThanOrEqual(Math.min(viewportWidth, 28 * 16) + 2);
      } else {
        expect(rect.bottom).toBeGreaterThan(viewportHeight - 4);
        expect(rect.width).toBeGreaterThan(viewportWidth * 0.95);
        expect(rect.height).toBeLessThanOrEqual(Math.min(viewportHeight * 0.85, 40 * 16) + 8);
      }

      drawer.close();
      await drawer.updateComplete;
    },
  );

  test('defaults placement to end', async () => {
    const drawer = await mount(html`<ds-drawer label="Default">Body</ds-drawer>`);
    expect(drawer.placement).toBe('end');
    expect(drawer.getAttribute('placement')).toBe('end');
  });

  test('restores focus to a ds-button opener', async () => {
    render(html`
      <ds-button id="open-drawer">Open</ds-button>
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
        <ds-button slot="footer" id="apply">Apply</ds-button>
      </ds-drawer>
    `);
    const trigger = document.querySelector('#open-drawer') as DsButton;
    const drawer = document.querySelector('ds-drawer') as DsDrawer;
    await trigger.updateComplete;
    await drawer.updateComplete;
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    drawer.showModal();
    await drawer.updateComplete;
    drawer.close();
    await drawer.updateComplete;
    expect(document.activeElement).toBe(trigger);
  });

  test('closes on Escape and restores focus', async () => {
    render(html`
      <button id="open-native">Open</button>
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
      </ds-drawer>
    `);
    const trigger = document.querySelector('#open-native') as HTMLButtonElement;
    const drawer = document.querySelector('ds-drawer') as DsDrawer;
    await drawer.updateComplete;
    trigger.focus();
    drawer.showModal();
    await drawer.updateComplete;

    await userEvent.keyboard('{Escape}');
    await drawer.updateComplete;
    expect(drawer.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  test('closes on backdrop pointerdown and click of the dialog itself', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    const dialog = dialogOf(drawer);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await drawer.updateComplete;
    expect(drawer.open).toBe(false);
  });

  test('does not close when a text-selection drag starts inside the surface', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Select this text
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    const body = drawer.shadowRoot?.querySelector('[part="body"]');
    const dialog = dialogOf(drawer);
    body?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await drawer.updateComplete;
    expect(drawer.open).toBe(true);
    drawer.close();
  });

  test('closes from the close button', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    const closeButton = drawer.shadowRoot?.querySelector('[part="close-button"]');
    if (!(closeButton instanceof HTMLButtonElement)) {
      throw new Error('close button missing');
    }
    expect(closeButton.getAttribute('aria-label')).toBe('Close drawer');
    closeButton.click();
    await drawer.updateComplete;
    expect(drawer.open).toBe(false);
  });

  test('blocks user dismissal when dismissible is false', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Required" dismissible="false">
        Must acknowledge
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    await userEvent.keyboard('{Escape}');
    await drawer.updateComplete;
    expect(drawer.open).toBe(true);

    const dialog = dialogOf(drawer);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await drawer.updateComplete;
    expect(drawer.open).toBe(true);

    const closeButton = drawer.shadowRoot?.querySelector('[part="close-button"]');
    expect(closeButton?.hasAttribute('hidden')).toBe(true);
    drawer.close();
    await drawer.updateComplete;
    expect(drawer.open).toBe(false);
  });

  test('emits ds-dismiss-attempt for blocked Escape and backdrop clicks', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Required" dismissible="false">
        Must acknowledge
      </ds-drawer>
    `);
    const attempts: DsDrawerDismissAttemptEventDetail[] = [];
    const requestCloses: Event[] = [];
    const closes: Event[] = [];
    drawer.addEventListener('ds-dismiss-attempt', (event) => {
      attempts.push((event as CustomEvent<DsDrawerDismissAttemptEventDetail>).detail);
    });
    drawer.addEventListener('ds-request-close', (event) => requestCloses.push(event));
    drawer.addEventListener('ds-close', (event) => closes.push(event));

    drawer.showModal();
    await drawer.updateComplete;
    await userEvent.keyboard('{Escape}');
    await drawer.updateComplete;
    expect(drawer.open).toBe(true);
    expect(dialogOf(drawer).open).toBe(true);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]?.source).toBe('escape');
    expect(attempts[0]?.originalEvent).toBeInstanceOf(Event);
    expect(requestCloses).toHaveLength(0);
    expect(closes).toHaveLength(0);

    const dialog = dialogOf(drawer);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await drawer.updateComplete;
    expect(drawer.open).toBe(true);
    expect(attempts).toHaveLength(2);
    expect(attempts[1]?.source).toBe('backdrop');
    expect(attempts[1]?.originalEvent).toBeInstanceOf(Event);
    expect(requestCloses).toHaveLength(0);
    expect(closes).toHaveLength(0);
    drawer.close();
  });

  test('lets ds-request-close cancel closing', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
      </ds-drawer>
    `);
    drawer.addEventListener('ds-request-close', (event) => {
      event.preventDefault();
    });
    drawer.showModal();
    await drawer.updateComplete;
    drawer.close();
    await drawer.updateComplete;
    expect(drawer.open).toBe(true);
    drawer.removeEventListener('ds-request-close', () => undefined);
  });

  test('records the close source on ds-request-close', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
      </ds-drawer>
    `);
    const sources: DsDrawerCloseEventDetail['source'][] = [];
    drawer.addEventListener('ds-request-close', (event) => {
      sources.push((event as CustomEvent<DsDrawerCloseEventDetail>).detail.source);
    });
    drawer.showModal();
    await drawer.updateComplete;
    const closeButton = drawer.shadowRoot?.querySelector('[part="close-button"]');
    if (!(closeButton instanceof HTMLButtonElement)) {
      throw new Error('close button missing');
    }
    closeButton.click();
    await drawer.updateComplete;
    expect(sources).toEqual(['close-button']);
  });

  test('keeps Tab focus inside the open dialog', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
        <button slot="footer" id="first-action">First</button>
        <button slot="footer" id="second-action">Second</button>
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    const first = document.querySelector('#first-action') as HTMLButtonElement;
    const second = document.querySelector('#second-action') as HTMLButtonElement;
    first.focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(second);
    await userEvent.keyboard('{Tab}');
    const active = document.activeElement;
    const closeButton = drawer.shadowRoot?.querySelector('[part="close-button"]');
    expect(active === first || active === closeButton || drawer.shadowRoot?.activeElement === closeButton).toBe(
      true,
    );
    drawer.close();
  });

  test('tabs through a slotted ds-text-input and wraps cleanly', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Edit">
        <span slot="header">Edit</span>
        <ds-text-input id="drawer-name" label="Name"></ds-text-input>
        <button slot="footer" id="drawer-save">Save</button>
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    const input = document.querySelector('#drawer-name') as HTMLElement;
    const save = document.querySelector('#drawer-save') as HTMLButtonElement;
    const closeButton = drawer.shadowRoot?.querySelector('[part="close-button"]');
    if (!(closeButton instanceof HTMLButtonElement)) {
      throw new Error('close button missing');
    }
    await (input as HTMLElement & { updateComplete: Promise<boolean> }).updateComplete;

    closeButton.focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(input);

    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(save);

    await userEvent.keyboard('{Tab}');
    expect(drawer.shadowRoot?.activeElement).toBe(closeButton);

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(save);
    drawer.close();
  });

  test('renders header, default, and footer slots', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filter results</span>
        Choose a status.
        <ds-button slot="footer">Apply</ds-button>
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    const headerSlot = drawer.shadowRoot?.querySelector('slot[name="header"]') as HTMLSlotElement;
    const bodySlot = drawer.shadowRoot?.querySelector('slot:not([name])') as HTMLSlotElement;
    const footerSlot = drawer.shadowRoot?.querySelector('slot[name="footer"]') as HTMLSlotElement;
    expect(headerSlot.assignedNodes({ flatten: true }).length).toBeGreaterThan(0);
    expect(bodySlot.assignedNodes({ flatten: true }).length).toBeGreaterThan(0);
    expect(footerSlot.assignedNodes({ flatten: true }).length).toBeGreaterThan(0);
    expect(drawer.shadowRoot?.querySelector('[part="header"]')?.hasAttribute('hidden')).toBe(false);
    expect(drawer.shadowRoot?.querySelector('[part="footer"]')?.hasAttribute('hidden')).toBe(false);
    drawer.close();
  });

  test('keeps the default native dialog role without an alertdialog override', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Filters">
        <span slot="header">Filters</span>
        Continue?
      </ds-drawer>
    `);
    const dialog = dialogOf(drawer);
    expect(dialog.getAttribute('role')).not.toBe('alertdialog');
    expect(drawer.hasAttribute('role')).toBe(false);
  });

  test('sets role="alertdialog" on the inner dialog when dialog-role is alertdialog', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Delete" dialog-role="alertdialog">
        <span slot="header">Delete</span>
        This cannot be undone.
      </ds-drawer>
    `);
    expect(drawer.dialogRole).toBe('alertdialog');
    expect(drawer.getAttribute('dialog-role')).toBe('alertdialog');
    expect(dialogOf(drawer).getAttribute('role')).toBe('alertdialog');
    expect(drawer.hasAttribute('role')).toBe(false);
  });

  test('wires aria-labelledby from the header slot and aria-label from label', async () => {
    const named = await mount(html`
      <ds-drawer>
        <span slot="header">Named drawer</span>
        Body
      </ds-drawer>
    `);
    await named.updateComplete;
    const namedDialog = dialogOf(named);
    const title = named.shadowRoot?.querySelector('[part="title"]');
    expect(namedDialog.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(namedDialog.hasAttribute('aria-label')).toBe(false);

    render(html`<ds-drawer id="labelled" label="Account menu">Body</ds-drawer>`);
    const labelled = document.querySelector('#labelled') as DsDrawer;
    await labelled.updateComplete;
    expect(dialogOf(labelled).getAttribute('aria-label')).toBe('Account menu');
    expect(dialogOf(labelled).hasAttribute('aria-labelledby')).toBe(false);
  });

  test('wires aria-describedby to the body wrapper for text-only body content', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Notice">Save these changes?</ds-drawer>
    `);
    await drawer.updateComplete;
    const dialog = dialogOf(drawer);
    const body = drawer.shadowRoot?.querySelector('[part="body"]');
    expect(body?.id).toBeTruthy();
    expect(dialog.getAttribute('aria-describedby')).toBe(body?.id);
  });

  test('wires aria-describedby to the body wrapper for element body content', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Notice">
        <p>Review the details before continuing.</p>
      </ds-drawer>
    `);
    await drawer.updateComplete;
    const dialog = dialogOf(drawer);
    const body = drawer.shadowRoot?.querySelector('[part="body"]');
    expect(dialog.getAttribute('aria-describedby')).toBe(body?.id);
  });

  test('omits aria-describedby when the body slot is empty', async () => {
    const drawer = await mount(html`<ds-drawer label="Notice"></ds-drawer>`);
    await drawer.updateComplete;
    expect(dialogOf(drawer).hasAttribute('aria-describedby')).toBe(false);
  });

  test('includes safe-area bottom padding, reduced-motion, and forced-colors rules', async () => {
    const drawer = await mount(html`
      <ds-drawer label="Sheet" placement="bottom">
        <span slot="header">Sheet</span>
        Bottom content
      </ds-drawer>
    `);
    const styles = styleText(drawer);
    expect(styles).toMatch(/safe-area-inset-bottom/);
    expect(styles).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(styles).toMatch(/forced-colors:\s*active/);
    expect(styles).toMatch(/100dvh/);
    expect(styles).toMatch(/inset-inline/);
    expect(styles).toMatch(/placement="start"/);
    expect(styles).toMatch(/placement="bottom"/);

    drawer.showModal();
    await drawer.updateComplete;
    const dialog = dialogOf(drawer);
    const paddingBottom = getComputedStyle(dialog).paddingBottom;
    expect(paddingBottom).toMatch(/px$/);
    drawer.close();
  });

  test('has no axe-core violations when open in light and dark themes', async () => {
    const drawer = await mount(html`
      <ds-drawer>
        <h2 slot="header">Accessible drawer</h2>
        Review the details before continuing.
        <ds-button slot="footer">Continue</ds-button>
      </ds-drawer>
    `);
    drawer.showModal();
    await drawer.updateComplete;
    await expect.element(page.getByRole('dialog', { name: 'Accessible drawer' })).toBeVisible();

    applyTheme('light');
    const light = await axe.run(drawer);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await drawer.updateComplete;
    const dark = await axe.run(drawer);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
    drawer.close();
  });
});
