import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { slotHasContent } from '../internal/slot.js';

export type DsCardVariant = 'outlined' | 'elevated' | 'subtle';
export type DsCardPadding = 'none' | 'sm' | 'md' | 'lg';

/**
 * A surface container with slotted media, header, body, and footer regions.
 *
 * Import `@acme-ds/ui/card` for the class, then `@acme-ds/ui/card/define`
 * to register `<ds-card>`. Keep actions as real links or buttons inside the
 * card; the host is not itself a control.
 *
 * @tagname ds-card
 *
 * @slot - Body content.
 * @slot media - Edge-to-edge top media.
 * @slot header - Title, eyebrow, or meta content.
 * @slot footer - Actions or supporting links.
 *
 * @csspart base - The card surface.
 * @csspart media - Media region.
 * @csspart header - Header region.
 * @csspart body - Body region.
 * @csspart footer - Footer region.
 *
 * @cssprop --ds-color-bg - Card surface.
 * @cssprop --ds-color-bg-subtle - Subtle variant surface.
 * @cssprop --ds-color-fg - Text color.
 * @cssprop --ds-color-border - Outlined border.
 * @cssprop --ds-color-border-strong - Interactive hover border.
 * @cssprop --ds-color-focus - Focus-within ring.
 * @cssprop --ds-shadow-sm - Subtle elevation.
 * @cssprop --ds-shadow-md - Elevated and interactive hover shadow.
 * @cssprop --ds-space-3 - Small padding.
 * @cssprop --ds-space-4 - Medium padding.
 * @cssprop --ds-space-6 - Large padding.
 * @cssprop --ds-radius-lg - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-line-height - Text line height.
 */
export class DsCard extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    .base {
      display: grid;
      overflow: hidden;
      box-sizing: border-box;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-lg, 0.75rem);
      background: var(--ds-color-bg, #ffffff);
    }

    :host([variant='elevated']) .base {
      border-color: transparent;
      box-shadow: var(--ds-shadow-md, 0 4px 12px rgb(0 0 0 / 0.12));
    }

    :host([variant='subtle']) .base {
      border-color: transparent;
      background: var(--ds-color-bg-subtle, #f3f4f6);
      box-shadow: var(--ds-shadow-sm, 0 1px 2px rgb(0 0 0 / 0.08));
    }

    :host([interactive]) .base:hover {
      border-color: var(--ds-color-border-strong, #6b7280);
      box-shadow: var(--ds-shadow-md, 0 4px 12px rgb(0 0 0 / 0.12));
    }

    :host([interactive]:focus-within) .base {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .media[hidden],
    .header[hidden],
    .footer[hidden] {
      display: none;
    }

    .header,
    .body,
    .footer {
      padding: var(--ds-space-4, 1rem);
    }

    :host([padding='none']) .header,
    :host([padding='none']) .body,
    :host([padding='none']) .footer {
      padding: 0;
    }

    :host([padding='sm']) .header,
    :host([padding='sm']) .body,
    :host([padding='sm']) .footer {
      padding: var(--ds-space-3, 0.75rem);
    }

    :host([padding='lg']) .header,
    :host([padding='lg']) .body,
    :host([padding='lg']) .footer {
      padding: var(--ds-space-6, 1.5rem);
    }

    .footer {
      border-top: 1px solid var(--ds-color-border, #d1d5db);
    }
  `;

  /** Surface treatment. */
  @property({ reflect: true })
  variant: DsCardVariant = 'outlined';

  /** Inner section padding. */
  @property({ reflect: true })
  padding: DsCardPadding = 'md';

  /** Hover and focus-within affordance when the card contains a primary action. */
  @property({ type: Boolean, reflect: true })
  interactive = false;

  /** @internal */
  #hasMedia = false;

  /** @internal */
  #hasHeader = false;

  /** @internal */
  #hasFooter = false;

  override render() {
    return html`
      <div class="base" part="base">
        <div class="media" part="media" ?hidden=${!this.#hasMedia}>
          <slot name="media" @slotchange=${this.#onMediaSlotChange}></slot>
        </div>
        <div class="header" part="header" ?hidden=${!this.#hasHeader}>
          <slot name="header" @slotchange=${this.#onHeaderSlotChange}></slot>
        </div>
        <div class="body" part="body">
          <slot></slot>
        </div>
        <div class="footer" part="footer" ?hidden=${!this.#hasFooter}>
          <slot name="footer" @slotchange=${this.#onFooterSlotChange}></slot>
        </div>
      </div>
    `;
  }

  /** @internal */
  #onMediaSlotChange(event: Event): void {
    this.#hasMedia = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onHeaderSlotChange(event: Event): void {
    this.#hasHeader = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onFooterSlotChange(event: Event): void {
    this.#hasFooter = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-card': DsCard;
  }
}
