import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { slotHasContent } from '../internal/slot.js';

export interface DsListItemSelectEventDetail {
  originalEvent: Event;
}

/**
 * A single row inside `<ds-list>`. Static rows stay non-interactive
 * containers. `href` renders a native link; `interactive` without `href`
 * renders a native button.
 *
 * Import `@acme-ds/ui/list` for the class, then `@acme-ds/ui/list/define`
 * to register `<ds-list-item>` and `<ds-list>`. There is no separate
 * `./list-item` subpath.
 *
 * @tagname ds-list-item
 *
 * @slot - Primary row content.
 * @slot leading - Optional leading icon or avatar.
 * @slot description - Optional secondary line.
 * @slot trailing - Optional trailing meta, badge, or action.
 *
 * @csspart base - Row surface, link, or button.
 * @csspart leading - Leading slot container.
 * @csspart content - Primary and description stack.
 * @csspart trailing - Trailing slot container.
 *
 * @cssprop --ds-color-bg - Row surface.
 * @cssprop --ds-color-bg-subtle - Hover and selected surface.
 * @cssprop --ds-color-fg - Primary text color.
 * @cssprop --ds-color-muted - Description text color.
 * @cssprop --ds-color-border - Divided row separator.
 * @cssprop --ds-color-accent - Selected accent.
 * @cssprop --ds-color-accent-subtle - Selected surface.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-2 - Compact padding and gap.
 * @cssprop --ds-space-3 - Comfortable padding.
 * @cssprop --ds-space-4 - Comfortable horizontal padding.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Description size.
 * @cssprop --ds-font-size-md - Primary text size.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsListItemSelectEventDetail>} ds-item-select - Fired when an interactive or link row is activated. Not fired on static rows or when `disabled`.
 */
export class DsListItem extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
      counter-increment: ds-list;
    }

    :host([hidden]) {
      display: none;
    }

    :host([disabled]) {
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    .base {
      display: grid;
      grid-template-columns: auto auto 1fr auto;
      align-items: center;
      gap: var(--ds-space-3, 0.75rem);
      box-sizing: border-box;
      width: 100%;
      margin: 0;
      border: 0;
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      font: inherit;
      text-align: start;
      text-decoration: none;
    }

    :host-context(ds-list[density='compact']) .base {
      padding: var(--ds-space-2, 0.5rem) var(--ds-space-3, 0.75rem);
    }

    :host-context(ds-list[variant='divided']),
    :host-context(ds-list[variant='bordered']) {
      border-bottom: 1px solid var(--ds-color-border, #d1d5db);
    }

    :host(:last-child) {
      border-bottom: 0;
    }

    .marker {
      display: none;
      min-width: 1.25rem;
      color: var(--ds-color-muted, #4b5563);
      font-variant-numeric: tabular-nums;
    }

    :host-context(ds-list[ordered]) .marker {
      display: inline;
    }

    .marker::before {
      content: counter(ds-list) '.';
    }

    a.base,
    button.base {
      cursor: pointer;
    }

    a.base:hover:not([aria-disabled='true']),
    button.base:hover:not(:disabled) {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    a.base:focus-visible,
    button.base:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: -2px;
    }

    a.base[aria-disabled='true'],
    button.base:disabled {
      cursor: not-allowed;
    }

    :host([selected]) .base {
      background: var(--ds-color-accent-subtle, #dbeafe);
      box-shadow: inset 3px 0 0 var(--ds-color-accent, #1d4ed8);
    }

    .leading,
    .trailing {
      display: inline-flex;
      align-items: center;
    }

    .leading[hidden],
    .trailing[hidden],
    .description[hidden] {
      display: none;
    }

    .content {
      display: grid;
      gap: var(--ds-space-2, 0.5rem);
      min-width: 0;
    }

    .primary {
      font-size: var(--ds-font-size-md, 1rem);
    }

    .description {
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    @media (forced-colors: active) {
      a.base:focus-visible,
      button.base:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  /** When set, the row renders as a native link. */
  @property({ reflect: true })
  href: string | undefined = undefined;

  /** Renders the row as a native button when `href` is unset. */
  @property({ type: Boolean, reflect: true })
  interactive = false;

  /** Disables interactive rows and suppresses `ds-item-select`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Visual selected highlight. Links also expose `aria-current="page"`. */
  @property({ type: Boolean, reflect: true })
  selected = false;

  /** @internal */
  #hasLeading = false;

  /** @internal */
  #hasDescription = false;

  /** @internal */
  #hasTrailing = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'listitem');
    }
  }

  override render() {
    const body = this.#renderBody();
    if (this.#isLink) {
      return html`
        <a
          class="base"
          part="base"
          href=${ifDefined(this.href)}
          aria-disabled=${this.disabled ? 'true' : nothing}
          tabindex=${this.disabled ? '-1' : nothing}
          aria-current=${this.selected ? 'page' : nothing}
          @click=${this.#onActivate}
        >
          ${body}
        </a>
      `;
    }
    if (this.interactive) {
      return html`
        <button
          class="base"
          part="base"
          type="button"
          ?disabled=${this.disabled}
          @click=${this.#onActivate}
        >
          ${body}
        </button>
      `;
    }
    return html`<div class="base" part="base">${body}</div>`;
  }

  /** @internal */
  get #isLink(): boolean {
    return typeof this.href === 'string' && this.href.length > 0;
  }

  /** @internal */
  #renderBody() {
    return html`
      <span class="marker" aria-hidden="true"></span>
      <span class="leading" part="leading" ?hidden=${!this.#hasLeading}>
        <slot name="leading" @slotchange=${this.#onLeadingSlotChange}></slot>
      </span>
      <span class="content" part="content">
        <span class="primary"><slot></slot></span>
        <span class="description" ?hidden=${!this.#hasDescription}>
          <slot name="description" @slotchange=${this.#onDescriptionSlotChange}></slot>
        </span>
      </span>
      <span class="trailing" part="trailing" ?hidden=${!this.#hasTrailing}>
        <slot name="trailing" @slotchange=${this.#onTrailingSlotChange}></slot>
      </span>
    `;
  }

  /** @internal */
  #onActivate(event: Event): void {
    if (!this.#isLink && !this.interactive) {
      return;
    }
    if (this.disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.dispatchEvent(
      new CustomEvent<DsListItemSelectEventDetail>('ds-item-select', {
        bubbles: true,
        composed: true,
        detail: { originalEvent: event },
      }),
    );
  }

  /** @internal */
  #onLeadingSlotChange(event: Event): void {
    this.#hasLeading = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onDescriptionSlotChange(event: Event): void {
    this.#hasDescription = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onTrailingSlotChange(event: Event): void {
    this.#hasTrailing = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-list-item': DsListItem;
  }

  interface HTMLElementEventMap {
    'ds-item-select': CustomEvent<DsListItemSelectEventDetail>;
  }
}
