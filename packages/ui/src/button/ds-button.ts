import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';

export type DsButtonVariant = 'primary' | 'secondary' | 'ghost';
export type DsButtonSize = 'sm' | 'md' | 'lg';
export type DsButtonType = 'button' | 'submit' | 'reset';

export interface DsPressEventDetail {
  originalEvent: Event;
}

/**
 * A starter button built on a native `<button>` in Shadow DOM.
 *
 * Import `@acme-ds/ui/button` for the class, then `@acme-ds/ui/button/define`
 * to register `<ds-button>`.
 *
 * @tagname ds-button
 *
 * @slot - Label content for the button.
 *
 * @csspart base - The native button element.
 *
 * @cssprop --ds-color-accent - Primary fill color.
 * @cssprop --ds-color-accent-hover - Primary hover fill color.
 * @cssprop --ds-color-on-accent - Text color on the primary fill.
 * @cssprop --ds-color-bg - Secondary background color.
 * @cssprop --ds-color-bg-subtle - Secondary hover background color.
 * @cssprop --ds-color-fg - Default foreground color.
 * @cssprop --ds-color-border - Secondary border color.
 * @cssprop --ds-color-muted - Ghost and disabled foreground color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-1 - Small size padding token.
 * @cssprop --ds-space-2 - Compact horizontal padding token.
 * @cssprop --ds-space-3 - Default horizontal padding token.
 * @cssprop --ds-space-4 - Large horizontal padding token.
 * @cssprop --ds-radius-md - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Small label size.
 * @cssprop --ds-font-size-md - Medium label size.
 * @cssprop --ds-font-size-lg - Large label size.
 * @cssprop --ds-font-weight-semibold - Label weight.
 * @cssprop --ds-line-height - Label line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsPressEventDetail>} ds-press - Fired when the button is activated by pointer or keyboard. Not fired when `disabled`.
 */
export class DsButton extends LitElement {
  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = css`
    :host {
      display: inline-flex;
      vertical-align: middle;
    }

    :host([hidden]) {
      display: none;
    }

    button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--ds-space-2, 0.5rem);
      margin: 0;
      border: 1px solid transparent;
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-accent, #1d4ed8);
      color: var(--ds-color-on-accent, #ffffff);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      font-size: var(--ds-font-size-md, 1rem);
      font-weight: var(--ds-font-weight-semibold, 600);
      line-height: var(--ds-line-height, 1.5);
      padding: var(--ds-space-2, 0.5rem) var(--ds-space-3, 0.75rem);
      cursor: pointer;
    }

    button:hover:not(:disabled) {
      background: var(--ds-color-accent-hover, #1e40af);
    }

    button:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    :host([variant='secondary']) button {
      background: var(--ds-color-bg, #ffffff);
      color: var(--ds-color-fg, #111827);
      border-color: var(--ds-color-border, #d1d5db);
    }

    :host([variant='secondary']) button:hover:not(:disabled) {
      background: var(--ds-color-bg-subtle, #f3f4f6);
      color: var(--ds-color-fg, #111827);
    }

    :host([variant='ghost']) button {
      background: transparent;
      color: var(--ds-color-fg, #111827);
    }

    :host([variant='ghost']) button:hover:not(:disabled) {
      background: transparent;
      color: var(--ds-color-muted, #4b5563);
    }

    :host([size='sm']) button {
      font-size: var(--ds-font-size-sm, 0.875rem);
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
    }

    :host([size='lg']) button {
      font-size: var(--ds-font-size-lg, 1.125rem);
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
    }
  `;

  /** Visual treatment of the button. */
  @property({ reflect: true })
  variant: DsButtonVariant = 'primary';

  /** Control size. */
  @property({ reflect: true })
  size: DsButtonSize = 'md';

  /** Prevents activation and suppresses `ds-press`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Native button type forwarded to the inner control. */
  @property({ reflect: true })
  type: DsButtonType = 'button';

  override render() {
    return html`
      <button
        part="base"
        type=${this.type}
        ?disabled=${this.disabled}
        @click=${this.#onClick}
      >
        <slot></slot>
      </button>
    `;
  }

  /** @internal */
  #onClick(event: MouseEvent) {
    if (this.disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    this.dispatchEvent(
      new CustomEvent<DsPressEventDetail>('ds-press', {
        bubbles: true,
        composed: true,
        detail: { originalEvent: event },
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-button': DsButton;
  }

  interface HTMLElementEventMap {
    'ds-press': CustomEvent<DsPressEventDetail>;
  }
}
