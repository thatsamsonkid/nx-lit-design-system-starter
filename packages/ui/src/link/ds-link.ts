import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { sanitizeHref } from '../internal/safe-url.js';

export type DsLinkVariant = 'default' | 'subtle' | 'danger';
export type DsLinkSize = 'sm' | 'md' | 'lg';
export type DsLinkUnderline = 'always' | 'hover' | 'none';
export type DsLinkTarget = '_self' | '_blank' | '_parent' | '_top';

export interface DsLinkPressEventDetail {
  originalEvent: Event;
}

/**
 * A navigation link built on a native `<a>` in Shadow DOM.
 *
 * Import `@acme-ds/ui/link` for the class, then `@acme-ds/ui/link/define`
 * to register `<ds-link>`. This control is for navigation only; use
 * `<ds-button>` for actions. When `target="_blank"`, supply extra
 * screen-reader context (for example visually hidden text or a labeled
 * `icon-end`) so the new browsing context is announced.
 *
 * @tagname ds-link
 *
 * @slot - Link label or other phrasing content.
 * @slot icon-start - Optional decorative icon before the label.
 * @slot icon-end - Optional decorative icon after the label.
 *
 * @csspart base - The native anchor element.
 *
 * @cssprop --ds-color-accent - Default link color.
 * @cssprop --ds-color-accent-hover - Default link hover color.
 * @cssprop --ds-color-fg - Subtle link color.
 * @cssprop --ds-color-muted - Subtle hover and disabled color.
 * @cssprop --ds-color-danger - Danger link color.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-1 - Gap between the label and slotted icons.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Small label size.
 * @cssprop --ds-font-size-md - Medium label size.
 * @cssprop --ds-font-size-lg - Large label size.
 * @cssprop --ds-font-weight-medium - Label weight.
 * @cssprop --ds-line-height - Label line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsLinkPressEventDetail>} ds-press - Fired when the link is activated by pointer or Enter. Cancelable: `preventDefault()` cancels navigation. Not fired when `disabled`.
 */
export class DsLink extends LitElement {
  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = css`
    :host {
      display: inline-flex;
    }

    :host([hidden]) {
      display: none;
    }

    a {
      display: inline-flex;
      align-items: center;
      gap: var(--ds-space-1, 0.25rem);
      color: var(--ds-color-accent, #1d4ed8);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      font-size: var(--ds-font-size-md, 1rem);
      font-weight: var(--ds-font-weight-medium, 500);
      line-height: var(--ds-line-height, 1.5);
      text-decoration: underline;
      cursor: pointer;
    }

    a:hover {
      color: var(--ds-color-accent-hover, #1e40af);
    }

    a:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    :host([variant='subtle']) a {
      color: var(--ds-color-fg, #111827);
    }

    :host([variant='subtle']) a:hover {
      color: var(--ds-color-muted, #4b5563);
    }

    :host([variant='danger']) a {
      color: var(--ds-color-danger, #b91c1c);
    }

    :host([variant='danger']) a:hover {
      color: var(--ds-color-danger, #b91c1c);
    }

    :host([size='sm']) a {
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    :host([size='lg']) a {
      font-size: var(--ds-font-size-lg, 1.125rem);
    }

    :host([underline='hover']) a {
      text-decoration: none;
    }

    :host([underline='hover']) a:hover {
      text-decoration: underline;
    }

    :host([underline='none']) a,
    :host([underline='none']) a:hover {
      text-decoration: none;
    }

    :host([disabled]) a {
      color: var(--ds-color-muted, #4b5563);
      cursor: not-allowed;
      opacity: var(--ds-opacity-disabled, 0.5);
      pointer-events: none;
    }
  `;

  /** Destination URL forwarded to the inner anchor. Omitted when `disabled`. */
  @property({ reflect: true })
  href = '';

  /** Native browsing context forwarded to the inner anchor. */
  @property({ reflect: true })
  target: DsLinkTarget = '_self';

  /**
   * Link relationship forwarded to the inner anchor. When `target` is `_blank`,
   * `noopener` and `noreferrer` are ensured on the inner anchor without
   * mutating this property.
   */
  @property()
  rel: string | undefined = undefined;

  /** Native download filename forwarded when defined. */
  @property()
  download: string | undefined = undefined;

  /** Visual treatment of the link. */
  @property({ reflect: true })
  variant: DsLinkVariant = 'default';

  /** Typography scale. */
  @property({ reflect: true })
  size: DsLinkSize = 'md';

  /** Underline presentation. Defaults to `always` so links are not identified by color alone. */
  @property({ reflect: true })
  underline: DsLinkUnderline = 'always';

  /** Removes `href`, exposes `aria-disabled`, and suppresses `ds-press`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  override render() {
    const safeHref = this.disabled ? undefined : sanitizeHref(this.href);
    return html`
      <a
        part="base"
        href=${safeHref ?? nothing}
        target=${this.target}
        rel=${ifDefined(this.#resolveRel())}
        download=${ifDefined(this.download)}
        aria-disabled=${this.disabled ? 'true' : nothing}
        tabindex=${this.disabled ? '-1' : nothing}
        @click=${this.#onClick}
      >
        <slot name="icon-start"></slot>
        <slot></slot>
        <slot name="icon-end"></slot>
      </a>
    `;
  }

  /** @internal */
  #resolveRel(): string | undefined {
    if (this.target === '_blank') {
      const tokens = (this.rel ?? '').trim().split(/\s+/).filter(Boolean);
      const lower = new Set(tokens.map((token) => token.toLowerCase()));
      if (!lower.has('noopener')) {
        tokens.push('noopener');
      }
      if (!lower.has('noreferrer')) {
        tokens.push('noreferrer');
      }
      return tokens.join(' ');
    }
    return this.rel;
  }

  /** @internal */
  #onClick(event: MouseEvent) {
    if (this.disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const pressEvent = new CustomEvent<DsLinkPressEventDetail>('ds-press', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { originalEvent: event },
    });
    const allowed = this.dispatchEvent(pressEvent);
    if (!allowed) {
      event.preventDefault();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-link': DsLink;
  }
}
