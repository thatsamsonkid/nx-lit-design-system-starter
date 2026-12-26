import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { DsAccordionItem, type DsAccordionHeadingLevel } from './ds-accordion-item.js';
import type { DsAccordionToggleEventDetail } from './ds-accordion-item.js';

export type { DsAccordionHeadingLevel, DsAccordionToggleEventDetail };

/**
 * A vertically stacked disclosure group that owns slotted
 * `<ds-accordion-item>` sections.
 *
 * Import `@acme-ds/ui/accordion` for the classes, then
 * `@acme-ds/ui/accordion/define` to register `<ds-accordion>` and
 * `<ds-accordion-item>`. There is no separate `./accordion-item` subpath.
 *
 * @tagname ds-accordion
 *
 * @slot - Slotted `<ds-accordion-item>` sections.
 *
 * @csspart base - Outer accordion wrapper around the default slot.
 *
 * @cssprop --ds-color-bg - Accordion surface.
 * @cssprop --ds-color-border - Outer border.
 * @cssprop --ds-radius-md - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-line-height - Text line height.
 */
export class DsAccordion extends LitElement {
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
      overflow: hidden;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
    }
  `;

  /** Allow multiple items to stay expanded at the same time. */
  @property({ type: Boolean, reflect: true })
  multiple = false;

  /** Heading level propagated to child items. */
  @property({ type: Number, reflect: true, attribute: 'heading-level' })
  headingLevel: DsAccordionHeadingLevel = 3;

  /**
   * Cascades `hidden="until-found"` to closed child panels so Find-in-Page
   * can reveal matching sections.
   */
  @property({ type: Boolean, reflect: true, attribute: 'hidden-until-found' })
  hiddenUntilFound = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('ds-toggle', this.#onToggle);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('ds-toggle', this.#onToggle);
    super.disconnectedCallback();
  }

  override firstUpdated(): void {
    this.#syncItems();
  }

  override updated(): void {
    this.#syncItems();
  }

  override render() {
    return html`
      <div class="base" part="base">
        <slot @slotchange=${this.#onSlotChange}></slot>
      </div>
    `;
  }

  /** @internal */
  #queryItems(): DsAccordionItem[] {
    const slot = this.shadowRoot?.querySelector('slot:not([name])');
    if (slot instanceof HTMLSlotElement) {
      return slot
        .assignedElements({ flatten: true })
        .filter((node): node is DsAccordionItem => node instanceof DsAccordionItem);
    }
    return Array.from(this.querySelectorAll('ds-accordion-item')).filter(
      (node): node is DsAccordionItem => node instanceof DsAccordionItem,
    );
  }

  /** @internal */
  #syncItems(): void {
    for (const item of this.#queryItems()) {
      if (item.headingLevel !== this.headingLevel) {
        item.headingLevel = this.headingLevel;
      }
      item.requestUpdate();
    }
  }

  /** @internal */
  #onSlotChange(): void {
    this.#syncItems();
    if (!this.multiple) {
      this.#enforceSingleOpen();
    }
  }

  /** @internal */
  #enforceSingleOpen(except?: DsAccordionItem): void {
    const openItems = this.#queryItems().filter((item) => item.open);
    const keep = except ?? openItems[0];
    for (const item of openItems) {
      if (item !== keep) {
        item.open = false;
      }
    }
  }

  /** @internal */
  #onToggle = (event: Event): void => {
    const detail = (event as CustomEvent<DsAccordionToggleEventDetail>).detail;
    const item = event
      .composedPath()
      .find((node): node is DsAccordionItem => node instanceof DsAccordionItem);
    if (!item || this.multiple || !detail?.open || !this.#queryItems().includes(item)) {
      return;
    }
    this.#enforceSingleOpen(item);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-accordion': DsAccordion;
  }
}
