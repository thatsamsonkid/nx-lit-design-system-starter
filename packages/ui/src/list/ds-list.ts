import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';

export type DsListVariant = 'plain' | 'divided' | 'bordered';
export type DsListDensity = 'compact' | 'comfortable';

/**
 * A structured vertical list that owns slotted `<ds-list-item>` rows.
 *
 * Import `@acme-ds/ui/list` for the classes, then `@acme-ds/ui/list/define`
 * to register `<ds-list>` and `<ds-list-item>`. There is no separate
 * `./list-item` subpath. The shadow container uses `role="list"` so list
 * semantics survive across Shadow DOM.
 *
 * @tagname ds-list
 *
 * @slot - Slotted `<ds-list-item>` rows.
 *
 * @csspart base - List container wrapping the default slot.
 *
 * @cssprop --ds-color-bg - List surface.
 * @cssprop --ds-color-border - Divided and bordered separators.
 * @cssprop --ds-radius-md - Bordered corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-line-height - Text line height.
 */
export class DsList extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
      counter-reset: ds-list;
    }

    :host([hidden]) {
      display: none;
    }

    .base {
      display: grid;
      margin: 0;
      padding: 0;
      background: var(--ds-color-bg, #ffffff);
    }

    :host([variant='bordered']) .base {
      overflow: hidden;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
    }
  `;

  /** Visual list treatment. */
  @property({ reflect: true })
  variant: DsListVariant = 'plain';

  /** Renders CSS counter markers on child items. */
  @property({ type: Boolean, reflect: true })
  ordered = false;

  /** Row vertical padding scale. */
  @property({ reflect: true })
  density: DsListDensity = 'comfortable';

  override render() {
    return html`
      <div class="base" part="base" role="list">
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-list': DsList;
  }
}
