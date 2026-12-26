import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { createId } from '../internal/id.js';

export type DsAccordionHeadingLevel = 2 | 3 | 4 | 5 | 6;

export interface DsAccordionToggleEventDetail {
  open: boolean;
  originalEvent: Event;
}

/**
 * A single disclosure section used inside `<ds-accordion>`.
 *
 * Import `@acme-ds/ui/accordion` for the class, then
 * `@acme-ds/ui/accordion/define` to register `<ds-accordion-item>` and
 * `<ds-accordion>`. There is no separate `./accordion-item` subpath.
 * Set `hidden-until-found` on the item or parent accordion to hide closed
 * panels with `hidden="until-found"` so Find-in-Page can expand them.
 *
 * @tagname ds-accordion-item
 *
 * @slot heading - Header trigger label. Takes precedence over the `heading` property.
 * @slot - Panel content.
 *
 * @csspart base - Outer item wrapper.
 * @csspart header - Heading element wrapping the trigger.
 * @csspart trigger - Native header button.
 * @csspart icon - Decorative chevron.
 * @csspart panel - Collapsible content region.
 *
 * @cssprop --ds-color-bg - Item surface.
 * @cssprop --ds-color-bg-subtle - Header hover surface.
 * @cssprop --ds-color-fg - Header and panel text.
 * @cssprop --ds-color-muted - Chevron color.
 * @cssprop --ds-color-border - Item divider.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-3 - Header and panel padding.
 * @cssprop --ds-space-4 - Comfortable padding.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-md - Header and panel size.
 * @cssprop --ds-font-weight-semibold - Header weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 * @cssprop --ds-motion-duration-fast - Chevron rotation duration.
 * @cssprop --ds-motion-duration-normal - Panel expand duration.
 * @cssprop --ds-motion-easing - Motion easing.
 *
 * @fires {CustomEvent<DsAccordionToggleEventDetail>} ds-toggle - Fired when the item opens or closes. Not fired when `disabled`.
 */
export class DsAccordionItem extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
      border-bottom: 1px solid var(--ds-color-border, #d1d5db);
    }

    :host([hidden]) {
      display: none;
    }

    :host([disabled]) {
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    .base {
      display: grid;
    }

    .header {
      margin: 0;
      font-size: var(--ds-font-size-md, 1rem);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    .trigger {
      appearance: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ds-space-3, 0.75rem);
      box-sizing: border-box;
      width: 100%;
      margin: 0;
      border: 0;
      padding: var(--ds-space-3, 0.75rem) var(--ds-space-4, 1rem);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      font: inherit;
      font-weight: inherit;
      text-align: start;
      cursor: pointer;
    }

    .trigger:hover:not(:disabled) {
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .trigger:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: -2px;
    }

    .trigger:disabled {
      cursor: not-allowed;
    }

    .icon {
      display: inline-flex;
      flex: 0 0 auto;
      color: var(--ds-color-muted, #4b5563);
      transition: transform var(--ds-motion-duration-fast, 150ms)
        var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    :host([open]) .icon {
      transform: rotate(180deg);
    }

    .panel {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows var(--ds-motion-duration-normal, 250ms)
        var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    .panel.is-open {
      grid-template-rows: 1fr;
    }

    .panel-inner {
      overflow: hidden;
      min-height: 0;
    }

    .panel-body {
      padding: 0 var(--ds-space-4, 1rem) var(--ds-space-4, 1rem);
    }

    .panel[hidden='until-found'] {
      grid-template-rows: 0fr;
    }

    @media (prefers-reduced-motion: reduce) {
      .icon,
      .panel {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      .trigger:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  /** Expanded state. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Prevents toggling and suppresses `ds-toggle`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Plain-text heading used when the `heading` slot is empty. */
  @property()
  heading = '';

  /** Heading tag wrapping the trigger button. */
  @property({ type: Number, reflect: true, attribute: 'heading-level' })
  headingLevel: DsAccordionHeadingLevel = 3;

  /**
   * When closed, hide the panel with `hidden="until-found"` instead of
   * `inert` so Find-in-Page can match and expand the item.
   */
  @property({ type: Boolean, reflect: true, attribute: 'hidden-until-found' })
  hiddenUntilFound = false;

  /** @internal */
  readonly #triggerId = createId('ds-accordion-trigger');

  /** @internal */
  readonly #panelId = createId('ds-accordion-panel');

  override render() {
    const heading = this.#renderHeading();
    const untilFound = this.#hiddenUntilFoundActive();
    const hideUntilFound = untilFound && !this.open;
    return html`
      <div class="base" part="base">
        ${heading}
        <div
          class="panel ${this.open ? 'is-open' : ''}"
          part="panel"
          id=${this.#panelId}
          role="region"
          aria-labelledby=${this.#triggerId}
          hidden=${hideUntilFound ? 'until-found' : nothing}
          ?inert=${!this.open && !untilFound}
          @beforematch=${this.#onBeforeMatch}
        >
          <div class="panel-inner">
            <div class="panel-body">
              <slot></slot>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /** Toggles the item through the same path as the header button. */
  toggle(): void {
    this.#toggle(new Event('toggle'));
  }

  /**
   * Focuses the header trigger. Used by sibling keyboard navigation.
   *
   * @internal
   */
  focusTrigger(): void {
    this.#trigger()?.focus();
  }

  /** @internal */
  #hiddenUntilFoundActive(): boolean {
    if (this.hiddenUntilFound) {
      return true;
    }
    const parent = this.closest('ds-accordion');
    return parent instanceof HTMLElement && parent.hasAttribute('hidden-until-found');
  }

  /** @internal */
  #onBeforeMatch = (event: Event): void => {
    if (this.disabled) {
      event.preventDefault();
      this.requestUpdate();
      return;
    }
    if (this.open) {
      return;
    }
    this.open = true;
    this.dispatchEvent(
      new CustomEvent<DsAccordionToggleEventDetail>('ds-toggle', {
        bubbles: true,
        composed: true,
        detail: { open: true, originalEvent: event },
      }),
    );
  };

  /** @internal */
  #resolvedHeadingLevel(): DsAccordionHeadingLevel {
    const level = this.headingLevel;
    if (level === 2 || level === 3 || level === 4 || level === 5 || level === 6) {
      return level;
    }
    return 3;
  }

  /** @internal */
  #renderHeading(): TemplateResult {
    const trigger = html`
      <button
        class="trigger"
        part="trigger"
        id=${this.#triggerId}
        type="button"
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-controls=${this.#panelId}
        ?disabled=${this.disabled}
        @click=${this.#onTriggerClick}
        @keydown=${this.#onTriggerKeyDown}
      >
        <span>
          <slot name="heading">${this.heading}</slot>
        </span>
        <span class="icon" part="icon" aria-hidden="true">▾</span>
      </button>
    `;

    switch (this.#resolvedHeadingLevel()) {
      case 2:
        return html`<h2 class="header" part="header">${trigger}</h2>`;
      case 4:
        return html`<h4 class="header" part="header">${trigger}</h4>`;
      case 5:
        return html`<h5 class="header" part="header">${trigger}</h5>`;
      case 6:
        return html`<h6 class="header" part="header">${trigger}</h6>`;
      default:
        return html`<h3 class="header" part="header">${trigger}</h3>`;
    }
  }

  /** @internal */
  #trigger(): HTMLButtonElement | null {
    const trigger = this.renderRoot.querySelector('[part="trigger"]');
    return trigger instanceof HTMLButtonElement ? trigger : null;
  }

  /** @internal */
  #toggle(originalEvent: Event): void {
    if (this.disabled) {
      return;
    }
    this.open = !this.open;
    this.dispatchEvent(
      new CustomEvent<DsAccordionToggleEventDetail>('ds-toggle', {
        bubbles: true,
        composed: true,
        detail: { open: this.open, originalEvent },
      }),
    );
  }

  /** @internal */
  #onTriggerClick(event: MouseEvent): void {
    this.#toggle(event);
  }

  /** @internal */
  #onTriggerKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      return;
    }

    const key = event.key;
    if (
      key !== 'ArrowDown' &&
      key !== 'ArrowUp' &&
      key !== 'Home' &&
      key !== 'End'
    ) {
      return;
    }

    const items = this.#siblingItems();
    if (items.length === 0) {
      return;
    }

    event.preventDefault();
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) {
      return;
    }

    const currentIndex = enabled.indexOf(this);
    let next: DsAccordionItem | undefined;
    if (key === 'Home') {
      next = enabled[0];
    } else if (key === 'End') {
      next = enabled[enabled.length - 1];
    } else if (key === 'ArrowDown') {
      next = enabled[(currentIndex + 1 + enabled.length) % enabled.length];
    } else {
      next = enabled[(currentIndex - 1 + enabled.length) % enabled.length];
    }
    next?.focusTrigger();
  }

  /** @internal */
  #siblingItems(): DsAccordionItem[] {
    const parent = this.closest('ds-accordion');
    const root = parent ?? this.parentElement;
    if (!root) {
      return [this];
    }
    return Array.from(root.querySelectorAll('ds-accordion-item')).filter(
      (node): node is DsAccordionItem =>
        node instanceof DsAccordionItem &&
        (parent ? node.closest('ds-accordion') === parent : node.parentElement === root),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-accordion-item': DsAccordionItem;
  }

  interface HTMLElementEventMap {
    'ds-toggle': CustomEvent<DsAccordionToggleEventDetail>;
  }
}
