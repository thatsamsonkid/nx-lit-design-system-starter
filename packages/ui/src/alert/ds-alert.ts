import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { slotHasContent } from '../internal/slot.js';

export type DsAlertVariant = 'info' | 'success' | 'warning' | 'danger' | 'neutral';
export type DsAlertAnnounce = 'auto' | 'polite' | 'assertive' | 'off';

export interface DsAlertDismissEventDetail {
  originalEvent: Event;
}

/**
 * Lit boolean attributes treat a missing attribute as `false`. `open`
 * defaults to `true`, so absence must stay true and `open="false"` hides
 * the alert.
 */
const openConverter = {
  fromAttribute(value: string | null): boolean {
    return value !== 'false';
  },
  toAttribute(value: boolean): string | null {
    return value ? null : 'false';
  },
};

/**
 * An inline status banner with optional dismiss action and live-region
 * semantics.
 *
 * Import `@acme-ds/ui/alert` for the class, then `@acme-ds/ui/alert/define`
 * to register `<ds-alert>`. Use `announce="off"` for static page-load
 * notices so they do not spam assistive technology.
 *
 * @tagname ds-alert
 *
 * @slot - Message body.
 * @slot title - Optional heading.
 * @slot icon - Optional leading icon.
 * @slot actions - Optional trailing or footer actions.
 *
 * @csspart base - The alert surface.
 * @csspart icon - Leading icon container.
 * @csspart content - Title and body stack.
 * @csspart title - Title container.
 * @csspart actions - Actions container.
 * @csspart dismiss - Native dismiss button.
 *
 * @cssprop --ds-color-bg-subtle - Neutral alert surface.
 * @cssprop --ds-color-fg - Title and body text.
 * @cssprop --ds-color-muted - Dismiss icon color.
 * @cssprop --ds-color-border - Neutral border.
 * @cssprop --ds-color-info - Info accent and subtle text.
 * @cssprop --ds-color-info-subtle - Info surface.
 * @cssprop --ds-color-success - Success accent and subtle text.
 * @cssprop --ds-color-success-subtle - Success surface.
 * @cssprop --ds-color-warning - Warning accent and subtle text.
 * @cssprop --ds-color-warning-subtle - Warning surface.
 * @cssprop --ds-color-danger - Danger accent, dismiss hover, and subtle text.
 * @cssprop --ds-color-danger-subtle - Danger surface.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-2 - Compact gap and dismiss padding.
 * @cssprop --ds-space-3 - Default padding.
 * @cssprop --ds-space-4 - Comfortable padding.
 * @cssprop --ds-radius-md - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Body and dismiss size.
 * @cssprop --ds-font-size-md - Title size.
 * @cssprop --ds-font-weight-semibold - Title weight.
 * @cssprop --ds-line-height - Text line height.
 *
 * @fires {CustomEvent<DsAlertDismissEventDetail>} ds-dismiss - Fired when the dismiss button is activated. Cancelable. If not canceled, sets `open` to `false`.
 */
export class DsAlert extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]),
    :host([open='false']) {
      display: none;
    }

    .base {
      display: grid;
      grid-template-columns: auto 1fr auto auto;
      gap: var(--ds-space-3, 0.75rem);
      align-items: start;
      box-sizing: border-box;
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    :host([variant='info']) .base {
      border-color: var(--ds-color-info, #1e40af);
      background: var(--ds-color-info-subtle, #dbeafe);
      color: var(--ds-color-info, #1e40af);
    }

    :host([variant='success']) .base {
      border-color: var(--ds-color-success, #166534);
      background: var(--ds-color-success-subtle, #dcfce7);
      color: var(--ds-color-success, #166534);
    }

    :host([variant='warning']) .base {
      border-color: var(--ds-color-warning, #92400e);
      background: var(--ds-color-warning-subtle, #fef3c7);
      color: var(--ds-color-warning, #92400e);
    }

    :host([variant='danger']) .base {
      border-color: var(--ds-color-danger, #b91c1c);
      background: var(--ds-color-danger-subtle, #fee2e2);
      color: var(--ds-color-danger, #b91c1c);
    }

    .icon,
    .actions,
    .title {
      display: contents;
    }

    .icon[hidden],
    .actions[hidden],
    .title[hidden] {
      display: none;
    }

    .content {
      display: grid;
      gap: var(--ds-space-2, 0.5rem);
      min-width: 0;
      color: inherit;
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    .title-text {
      margin: 0;
      font-size: var(--ds-font-size-md, 1rem);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    .dismiss {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      border: 0;
      padding: var(--ds-space-2, 0.5rem);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-sm, 0.875rem);
      cursor: pointer;
    }

    .dismiss:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }
  `;

  /** Semantic treatment of the alert. */
  @property({ reflect: true })
  variant: DsAlertVariant = 'info';

  /** Shows the dismiss button. */
  @property({ type: Boolean, reflect: true })
  dismissible = false;

  /** Visibility state. Defaults to open. */
  @property({ reflect: true, converter: openConverter })
  open = true;

  /** Live-region mapping. `auto` uses alert/status from `variant`. */
  @property({ reflect: true })
  announce: DsAlertAnnounce = 'auto';

  /** Accessible name for the dismiss button. */
  @property({ attribute: 'dismiss-label' })
  dismissLabel = 'Dismiss alert';

  /** @internal */
  #hasIcon = false;

  /** @internal */
  #hasTitle = false;

  /** @internal */
  #hasActions = false;

  override render() {
    const live = this.#liveRegion();
    return html`
      <div
        class="base"
        part="base"
        role=${live.role ?? nothing}
        aria-live=${live.ariaLive ?? nothing}
      >
        <div class="icon" part="icon" ?hidden=${!this.#hasIcon}>
          <slot name="icon" @slotchange=${this.#onIconSlotChange}></slot>
        </div>
        <div class="content" part="content">
          <div class="title" part="title" ?hidden=${!this.#hasTitle}>
            <div class="title-text">
              <slot name="title" @slotchange=${this.#onTitleSlotChange}></slot>
            </div>
          </div>
          <slot></slot>
        </div>
        <div class="actions" part="actions" ?hidden=${!this.#hasActions}>
          <slot name="actions" @slotchange=${this.#onActionsSlotChange}></slot>
        </div>
        ${this.dismissible
          ? html`<button
              class="dismiss"
              part="dismiss"
              type="button"
              aria-label=${this.dismissLabel}
              @click=${this.#onDismiss}
            >
              ×
            </button>`
          : nothing}
      </div>
    `;
  }

  /** Dismisses the alert through the same path as the dismiss button. */
  dismiss(): void {
    this.#dismiss(new Event('dismiss'));
  }

  /** @internal */
  #liveRegion(): { role?: string; ariaLive?: string } {
    if (this.announce === 'off') {
      return {};
    }
    if (this.announce === 'assertive') {
      return { role: 'alert', ariaLive: 'assertive' };
    }
    if (this.announce === 'polite') {
      return { role: 'status', ariaLive: 'polite' };
    }
    if (this.variant === 'danger' || this.variant === 'warning') {
      return { role: 'alert', ariaLive: 'assertive' };
    }
    return { role: 'status', ariaLive: 'polite' };
  }

  /** @internal */
  #onDismiss(event: Event): void {
    this.#dismiss(event);
  }

  /** @internal */
  #dismiss(originalEvent: Event): void {
    const event = new CustomEvent<DsAlertDismissEventDetail>('ds-dismiss', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { originalEvent },
    });
    const allowed = this.dispatchEvent(event);
    if (allowed) {
      this.open = false;
    }
  }

  /** @internal */
  #onIconSlotChange(event: Event): void {
    this.#hasIcon = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onTitleSlotChange(event: Event): void {
    this.#hasTitle = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onActionsSlotChange(event: Event): void {
    this.#hasActions = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-alert': DsAlert;
  }

  interface HTMLElementEventMap {
    'ds-dismiss': CustomEvent<DsAlertDismissEventDetail>;
  }
}
