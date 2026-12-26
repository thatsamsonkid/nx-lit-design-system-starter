import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import type { DsButton } from '../button/ds-button.js';
import type {
  DsModal,
  DsModalCloseEventDetail,
  DsModalDismissAttemptEventDetail,
} from './ds-modal.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-modal');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-modal did not render');
  }
  await (element as DsModal).updateComplete;
  return element as DsModal;
}

function dialogOf(modal: DsModal): HTMLDialogElement {
  const dialog = modal.shadowRoot?.querySelector('dialog');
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

describe('ds-modal', () => {
  test('opens and closes through showModal() and close()', async () => {
    const modal = await mount(html`
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Save these changes?
        <ds-button slot="footer">Save</ds-button>
      </ds-modal>
    `);
    const opened: Event[] = [];
    const closed: string[] = [];
    modal.addEventListener('ds-open', (event) => opened.push(event));
    modal.addEventListener('ds-close', (event) => {
      closed.push((event as CustomEvent<{ returnValue: string }>).detail.returnValue);
    });

    modal.showModal();
    await modal.updateComplete;
    expect(modal.open).toBe(true);
    expect(dialogOf(modal).open).toBe(true);
    expect(opened).toHaveLength(1);

    modal.close('saved');
    await modal.updateComplete;
    expect(modal.open).toBe(false);
    expect(dialogOf(modal).open).toBe(false);
    expect(closed).toEqual(['saved']);
  });

  test('syncs the open property and attribute', async () => {
    const modal = await mount(html`<ds-modal label="Notice">Body</ds-modal>`);
    modal.open = true;
    await modal.updateComplete;
    expect(modal.hasAttribute('open')).toBe(true);
    expect(dialogOf(modal).open).toBe(true);

    modal.open = false;
    await modal.updateComplete;
    expect(modal.hasAttribute('open')).toBe(false);
    expect(dialogOf(modal).open).toBe(false);
  });

  test('restores focus to a ds-button opener', async () => {
    render(html`
      <ds-button id="open-modal">Open</ds-button>
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Continue?
        <ds-button slot="footer" id="confirm">Confirm</ds-button>
      </ds-modal>
    `);
    const trigger = document.querySelector('#open-modal') as DsButton;
    const modal = document.querySelector('ds-modal') as DsModal;
    await trigger.updateComplete;
    await modal.updateComplete;
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    modal.showModal();
    await modal.updateComplete;
    modal.close();
    await modal.updateComplete;
    expect(document.activeElement).toBe(trigger);
  });

  test('closes on Escape and restores focus', async () => {
    render(html`
      <button id="open-native">Open</button>
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Continue?
      </ds-modal>
    `);
    const trigger = document.querySelector('#open-native') as HTMLButtonElement;
    const modal = document.querySelector('ds-modal') as DsModal;
    await modal.updateComplete;
    trigger.focus();
    modal.showModal();
    await modal.updateComplete;

    await userEvent.keyboard('{Escape}');
    await modal.updateComplete;
    expect(modal.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  test('closes on backdrop pointerdown and click of the dialog itself', async () => {
    const modal = await mount(html`
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Continue?
      </ds-modal>
    `);
    modal.showModal();
    await modal.updateComplete;
    const dialog = dialogOf(modal);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await modal.updateComplete;
    expect(modal.open).toBe(false);
  });

  test('does not close when a text-selection drag starts inside the surface', async () => {
    const modal = await mount(html`
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Select this text
      </ds-modal>
    `);
    modal.showModal();
    await modal.updateComplete;
    const body = modal.shadowRoot?.querySelector('[part="body"]');
    const dialog = dialogOf(modal);
    body?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await modal.updateComplete;
    expect(modal.open).toBe(true);
    modal.close();
  });

  test('blocks user dismissal when dismissible is false', async () => {
    const modal = await mount(html`
      <ds-modal label="Required" dismissible="false">
        Must acknowledge
      </ds-modal>
    `);
    modal.showModal();
    await modal.updateComplete;
    await userEvent.keyboard('{Escape}');
    await modal.updateComplete;
    expect(modal.open).toBe(true);

    const dialog = dialogOf(modal);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await modal.updateComplete;
    expect(modal.open).toBe(true);

    const closeButton = modal.shadowRoot?.querySelector('[part="close-button"]');
    expect(closeButton?.hasAttribute('hidden')).toBe(true);
    modal.close();
    await modal.updateComplete;
    expect(modal.open).toBe(false);
  });

  test('emits ds-dismiss-attempt for blocked Escape and backdrop clicks', async () => {
    const modal = await mount(html`
      <ds-modal label="Required" dismissible="false">
        Must acknowledge
      </ds-modal>
    `);
    const attempts: DsModalDismissAttemptEventDetail[] = [];
    const requestCloses: Event[] = [];
    const closes: Event[] = [];
    modal.addEventListener('ds-dismiss-attempt', (event) => {
      attempts.push((event as CustomEvent<DsModalDismissAttemptEventDetail>).detail);
    });
    modal.addEventListener('ds-request-close', (event) => requestCloses.push(event));
    modal.addEventListener('ds-close', (event) => closes.push(event));

    modal.showModal();
    await modal.updateComplete;
    await userEvent.keyboard('{Escape}');
    await modal.updateComplete;
    expect(modal.open).toBe(true);
    expect(dialogOf(modal).open).toBe(true);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]?.source).toBe('escape');
    expect(attempts[0]?.originalEvent).toBeInstanceOf(Event);
    expect(requestCloses).toHaveLength(0);
    expect(closes).toHaveLength(0);

    const dialog = dialogOf(modal);
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await modal.updateComplete;
    expect(modal.open).toBe(true);
    expect(attempts).toHaveLength(2);
    expect(attempts[1]?.source).toBe('backdrop');
    expect(attempts[1]?.originalEvent).toBeInstanceOf(Event);
    expect(requestCloses).toHaveLength(0);
    expect(closes).toHaveLength(0);
    modal.close();
  });

  test('lets ds-request-close cancel closing', async () => {
    const modal = await mount(html`
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Continue?
      </ds-modal>
    `);
    modal.addEventListener('ds-request-close', (event) => {
      event.preventDefault();
    });
    modal.showModal();
    await modal.updateComplete;
    modal.close();
    await modal.updateComplete;
    expect(modal.open).toBe(true);
    modal.removeEventListener('ds-request-close', () => undefined);
  });

  test('records the close source on ds-request-close', async () => {
    const modal = await mount(html`
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Continue?
      </ds-modal>
    `);
    const sources: DsModalCloseEventDetail['source'][] = [];
    modal.addEventListener('ds-request-close', (event) => {
      sources.push((event as CustomEvent<DsModalCloseEventDetail>).detail.source);
    });
    modal.showModal();
    await modal.updateComplete;
    const closeButton = modal.shadowRoot?.querySelector('[part="close-button"]');
    if (!(closeButton instanceof HTMLButtonElement)) {
      throw new Error('close button missing');
    }
    closeButton.click();
    await modal.updateComplete;
    expect(sources).toEqual(['close-button']);
  });

  test('keeps Tab focus inside the open dialog', async () => {
    const modal = await mount(html`
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Continue?
        <button slot="footer" id="first-action">First</button>
        <button slot="footer" id="second-action">Second</button>
      </ds-modal>
    `);
    modal.showModal();
    await modal.updateComplete;
    const first = document.querySelector('#first-action') as HTMLButtonElement;
    const second = document.querySelector('#second-action') as HTMLButtonElement;
    first.focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(second);
    await userEvent.keyboard('{Tab}');
    const active = document.activeElement;
    const closeButton = modal.shadowRoot?.querySelector('[part="close-button"]');
    expect(active === first || active === closeButton || modal.shadowRoot?.activeElement === closeButton).toBe(
      true,
    );
    modal.close();
  });

  test('tabs through a slotted ds-text-input and wraps cleanly', async () => {
    const modal = await mount(html`
      <ds-modal label="Edit">
        <span slot="header">Edit</span>
        <ds-text-input id="modal-name" label="Name"></ds-text-input>
        <button slot="footer" id="modal-save">Save</button>
      </ds-modal>
    `);
    modal.showModal();
    await modal.updateComplete;
    const input = document.querySelector('#modal-name') as HTMLElement;
    const save = document.querySelector('#modal-save') as HTMLButtonElement;
    const closeButton = modal.shadowRoot?.querySelector('[part="close-button"]');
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
    expect(modal.shadowRoot?.activeElement).toBe(closeButton);

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(save);
    modal.close();
  });

  test('keeps the default native dialog role without an alertdialog override', async () => {
    const modal = await mount(html`
      <ds-modal label="Confirm">
        <span slot="header">Confirm</span>
        Continue?
      </ds-modal>
    `);
    const dialog = dialogOf(modal);
    expect(dialog.getAttribute('role')).not.toBe('alertdialog');
    expect(modal.hasAttribute('role')).toBe(false);
  });

  test('sets role="alertdialog" on the inner dialog when dialog-role is alertdialog', async () => {
    const modal = await mount(html`
      <ds-modal label="Delete" dialog-role="alertdialog">
        <span slot="header">Delete</span>
        This cannot be undone.
      </ds-modal>
    `);
    expect(modal.dialogRole).toBe('alertdialog');
    expect(modal.getAttribute('dialog-role')).toBe('alertdialog');
    expect(dialogOf(modal).getAttribute('role')).toBe('alertdialog');
    expect(modal.hasAttribute('role')).toBe(false);
  });

  test('wires aria-describedby to the body wrapper for text-only body content', async () => {
    const modal = await mount(html`
      <ds-modal label="Notice">Save these changes?</ds-modal>
    `);
    await modal.updateComplete;
    const dialog = dialogOf(modal);
    const body = modal.shadowRoot?.querySelector('[part="body"]');
    expect(body?.id).toBeTruthy();
    expect(dialog.getAttribute('aria-describedby')).toBe(body?.id);
  });

  test('wires aria-describedby to the body wrapper for element body content', async () => {
    const modal = await mount(html`
      <ds-modal label="Notice">
        <p>Review the details before continuing.</p>
      </ds-modal>
    `);
    await modal.updateComplete;
    const dialog = dialogOf(modal);
    const body = modal.shadowRoot?.querySelector('[part="body"]');
    expect(dialog.getAttribute('aria-describedby')).toBe(body?.id);
  });

  test('omits aria-describedby when the body slot is empty', async () => {
    const modal = await mount(html`<ds-modal label="Notice"></ds-modal>`);
    await modal.updateComplete;
    expect(dialogOf(modal).hasAttribute('aria-describedby')).toBe(false);
  });

  test('pairs alertdialog with dismissible false for required confirmation', async () => {
    render(html`
      <ds-button id="open-alert">Delete</ds-button>
      <ds-modal label="Delete item" dialog-role="alertdialog" dismissible="false">
        <span slot="header">Delete item</span>
        This cannot be undone.
        <ds-button slot="footer" id="alert-cancel" variant="secondary">Cancel</ds-button>
        <ds-button slot="footer" id="alert-confirm">Delete</ds-button>
      </ds-modal>
    `);
    const trigger = document.querySelector('#open-alert') as DsButton;
    const modal = document.querySelector('ds-modal') as DsModal;
    await trigger.updateComplete;
    await modal.updateComplete;
    trigger.focus();
    modal.showModal();
    await modal.updateComplete;

    const dialog = dialogOf(modal);
    expect(dialog.getAttribute('role')).toBe('alertdialog');
    expect(dialog.open).toBe(true);

    await userEvent.keyboard('{Escape}');
    await modal.updateComplete;
    expect(modal.open).toBe(true);

    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await modal.updateComplete;
    expect(modal.open).toBe(true);

    const closeButton = modal.shadowRoot?.querySelector('[part="close-button"]');
    expect(closeButton?.hasAttribute('hidden')).toBe(true);

    const cancel = document.querySelector('#alert-cancel') as DsButton;
    const confirm = document.querySelector('#alert-confirm') as DsButton;
    await cancel.updateComplete;
    await confirm.updateComplete;
    cancel.focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(confirm);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(cancel);

    modal.close('deleted');
    await modal.updateComplete;
    expect(modal.open).toBe(false);
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(trigger);

    modal.open = true;
    await modal.updateComplete;
    expect(modal.open).toBe(true);
    modal.open = false;
    await modal.updateComplete;
    expect(modal.open).toBe(false);
  });

  test('has no axe-core violations when open in light and dark themes', async () => {
    const modal = await mount(html`
      <ds-modal>
        <h2 slot="header">Accessible dialog</h2>
        Review the details before continuing.
        <ds-button slot="footer">Continue</ds-button>
      </ds-modal>
    `);
    modal.showModal();
    await modal.updateComplete;
    await expect.element(page.getByRole('dialog', { name: 'Accessible dialog' })).toBeVisible();

    applyTheme('light');
    const light = await axe.run(modal);
    expect(light.violations).toEqual([]);

    applyTheme('dark');
    await modal.updateComplete;
    const dark = await axe.run(modal);
    expect(dark.violations).toEqual([]);
    applyTheme('light');
    modal.close();
  });
});
