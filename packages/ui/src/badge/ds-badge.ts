import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';

export type DsBadgeVariant =
  | 'neutral'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';
export type DsBadgeSize = 'sm' | 'md';

/**
 * Lit boolean attributes treat a missing attribute as `false`. `subtle`
 * defaults to `true`, so absence must stay true and `subtle="false"` selects
 * the solid fill.
 */
const subtleConverter = {
  fromAttribute(value: string | null): boolean {
    return value !== 'false';
  },
  toAttribute(value: boolean): string {
    return value ? '' : 'false';
  },
};

/**
 * A static, non-interactive status or category label.
 *
 * Import `@acme-ds/ui/badge` for the class, then `@acme-ds/ui/badge/define`
 * to register `<ds-badge>`. Do not rely on color alone; keep a concise text
 * label in the default slot. This element does not set `role="status"` or
 * `aria-live`.
 *
 * @tagname ds-badge
 *
 * @slot - Badge text.
 * @slot icon-start - Optional decorative icon before the label.
 *
 * @csspart base - The inner label container.
 *
 * @cssprop --ds-color-bg - Solid neutral foreground contrast surface.
 * @cssprop --ds-color-bg-subtle - Neutral subtle surface.
 * @cssprop --ds-color-fg - Neutral text and solid neutral fill.
 * @cssprop --ds-color-accent - Accent fill and subtle accent text.
 * @cssprop --ds-color-accent-subtle - Subtle accent surface.
 * @cssprop --ds-color-on-accent - Text on the solid accent fill.
 * @cssprop --ds-color-success - Success fill and subtle success text.
 * @cssprop --ds-color-success-subtle - Subtle success surface.
 * @cssprop --ds-color-on-success - Text on the solid success fill.
 * @cssprop --ds-color-warning - Warning fill and subtle warning text.
 * @cssprop --ds-color-warning-subtle - Subtle warning surface.
 * @cssprop --ds-color-on-warning - Text on the solid warning fill.
 * @cssprop --ds-color-danger - Danger fill and subtle danger text.
 * @cssprop --ds-color-danger-subtle - Subtle danger surface.
 * @cssprop --ds-color-on-danger - Text on the solid danger fill.
 * @cssprop --ds-color-info - Info fill and subtle info text.
 * @cssprop --ds-color-info-subtle - Subtle info surface.
 * @cssprop --ds-color-on-info - Text on the solid info fill.
 * @cssprop --ds-space-1 - Compact padding and icon gap.
 * @cssprop --ds-space-2 - Default horizontal padding.
 * @cssprop --ds-radius-sm - Default corner radius.
 * @cssprop --ds-radius-full - Pill corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-xs - Small label size.
 * @cssprop --ds-font-size-sm - Medium label size.
 * @cssprop --ds-font-weight-medium - Label weight.
 * @cssprop --ds-line-height - Label line height.
 */
export class DsBadge extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      vertical-align: middle;
    }

    :host([hidden]) {
      display: none;
    }

    span {
      display: inline-flex;
      align-items: center;
      gap: var(--ds-space-1, 0.25rem);
      box-sizing: border-box;
      border-radius: var(--ds-radius-sm, 0.25rem);
      background: var(--ds-color-bg-subtle, #f3f4f6);
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
      line-height: var(--ds-line-height, 1.5);
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
    }

    :host([size='sm']) span {
      font-size: var(--ds-font-size-xs, 0.75rem);
      padding: 0 var(--ds-space-1, 0.25rem);
    }

    :host([pill]) span {
      border-radius: var(--ds-radius-full, 9999px);
    }

    :host([variant='accent']) span {
      background: var(--ds-color-accent-subtle, #dbeafe);
      color: var(--ds-color-accent, #1d4ed8);
    }

    :host([variant='success']) span {
      background: var(--ds-color-success-subtle, #dcfce7);
      color: var(--ds-color-success, #166534);
    }

    :host([variant='warning']) span {
      background: var(--ds-color-warning-subtle, #fef3c7);
      color: var(--ds-color-warning, #92400e);
    }

    :host([variant='danger']) span {
      background: var(--ds-color-danger-subtle, #fee2e2);
      color: var(--ds-color-danger, #b91c1c);
    }

    :host([variant='info']) span {
      background: var(--ds-color-info-subtle, #dbeafe);
      color: var(--ds-color-info, #1e40af);
    }

    :host([subtle='false']) span {
      background: var(--ds-color-fg, #111827);
      color: var(--ds-color-bg, #ffffff);
    }

    :host([subtle='false'][variant='accent']) span {
      background: var(--ds-color-accent, #1d4ed8);
      color: var(--ds-color-on-accent, #ffffff);
    }

    :host([subtle='false'][variant='success']) span {
      background: var(--ds-color-success, #166534);
      color: var(--ds-color-on-success, #ffffff);
    }

    :host([subtle='false'][variant='warning']) span {
      background: var(--ds-color-warning, #92400e);
      color: var(--ds-color-on-warning, #ffffff);
    }

    :host([subtle='false'][variant='danger']) span {
      background: var(--ds-color-danger, #b91c1c);
      color: var(--ds-color-on-danger, #ffffff);
    }

    :host([subtle='false'][variant='info']) span {
      background: var(--ds-color-info, #1e40af);
      color: var(--ds-color-on-info, #ffffff);
    }
  `;

  /** Semantic color treatment. */
  @property({ reflect: true })
  variant: DsBadgeVariant = 'neutral';

  /** Padding and type scale. */
  @property({ reflect: true })
  size: DsBadgeSize = 'md';

  /** Uses `--ds-radius-full` instead of `--ds-radius-sm`. */
  @property({ type: Boolean, reflect: true })
  pill = false;

  /**
   * Soft tinted surface when true. Set `subtle="false"` for a solid fill.
   * Defaults to `true`; a missing attribute keeps the subtle treatment.
   */
  @property({ reflect: true, converter: subtleConverter })
  subtle = true;

  override render() {
    return html`
      <span part="base">
        <slot name="icon-start"></slot>
        <slot></slot>
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-badge': DsBadge;
  }
}
