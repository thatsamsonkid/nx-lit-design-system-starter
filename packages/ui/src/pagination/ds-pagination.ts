import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { slotHasContent } from '../internal/slot.js';
import {
  clampPage,
  getEffectiveTotalPages,
  getPaginationItems,
  type DsPaginationItem,
} from './pagination-utils.js';

export interface DsPageChangeDetail {
  page: number;
  previousPage: number;
  originalEvent: Event;
}

const optionalNumberConverter = {
  fromAttribute(value: string | null): number | undefined {
    if (value === null || value === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  },
  toAttribute(value: number | undefined): string | null {
    return value === undefined ? null : String(value);
  },
};

type FocusHint = 'first' | 'prev' | 'next' | 'last' | 'page';

/**
 * Page navigation landmark with native buttons, ellipsis windowing, and
 * optional compact, summary, and page-size slots.
 *
 * Import `@acme-ds/ui/pagination` for the class, then
 * `@acme-ds/ui/pagination/define` to register `<ds-pagination>`.
 * `page` is 1-indexed. When `totalItems` is a finite number `>= 0`, the
 * effective page count is `Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)))`.
 * Otherwise `totalPages` is used, floored at `1`. Out-of-range `page` values
 * clamp to that range while rendering and navigating. Clicking a control
 * updates `page` and fires `ds-page-change` so vanilla HTML works without
 * extra wiring; host frameworks can override `page` in the listener.
 *
 * @tagname ds-pagination
 *
 * @slot summary - Optional result summary, such as "Showing 1–20 of 120".
 * @slot page-size - Optional page-size control. Compose with `<ds-select>` rather than duplicating select logic.
 *
 * @csspart base - Outer pagination wrapper.
 * @csspart summary - Summary slot container.
 * @csspart controls - Previous, page, and next controls.
 * @csspart page-size - Page-size slot container.
 *
 * @cssprop --ds-color-bg - Control background.
 * @cssprop --ds-color-bg-subtle - Hover and current-page surface.
 * @cssprop --ds-color-fg - Control text color.
 * @cssprop --ds-color-muted - Ellipsis and summary text color.
 * @cssprop --ds-color-border - Control border.
 * @cssprop --ds-color-border-strong - Hover control border.
 * @cssprop --ds-color-accent - Current page accent.
 * @cssprop --ds-color-accent-subtle - Current page fill.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-1 - Compact gap and padding.
 * @cssprop --ds-space-2 - Default gap and padding.
 * @cssprop --ds-space-3 - Comfortable padding.
 * @cssprop --ds-radius-md - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Control and summary size.
 * @cssprop --ds-font-weight-medium - Control label weight.
 * @cssprop --ds-font-weight-semibold - Current page weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 *
 * @fires {CustomEvent<DsPageChangeDetail>} ds-page-change - Fired when the user selects a different in-range page. Not fired when `disabled`, when the current page is re-selected, or when the target is out of bounds.
 */
export class DsPagination extends LitElement {
  static override styles = css`
    :host {
      display: block;
      max-width: 100%;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    :host([disabled]) {
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    .base {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ds-space-3, 0.75rem);
    }

    .summary,
    .page-size {
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ds-space-1, 0.25rem);
    }

    .pages {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ds-space-1, 0.25rem);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .compact-readout {
      min-width: 6.5rem;
      padding: 0 var(--ds-space-2, 0.5rem);
      color: var(--ds-color-fg, #111827);
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-width: 2.25rem;
      min-height: 2.25rem;
      margin: 0;
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
      font-variant-numeric: tabular-nums;
      cursor: pointer;
    }

    button:hover:not(:disabled) {
      border-color: var(--ds-color-border-strong, #6b7280);
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    button[aria-current='page'] {
      border-color: var(--ds-color-accent, #1d4ed8);
      background: var(--ds-color-accent-subtle, #dbeafe);
      color: var(--ds-color-accent, #1d4ed8);
      font-weight: var(--ds-font-weight-semibold, 600);
    }

    button:disabled {
      cursor: not-allowed;
    }

    button:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .ellipsis {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.5rem;
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-sm, 0.875rem);
    }

    [hidden] {
      display: none;
    }

    @media (max-width: 30rem) {
      .base,
      .controls,
      .pages {
        width: 100%;
      }
    }

    @media (forced-colors: active) {
      button {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }

      button[aria-current='page'] {
        border-color: Highlight;
        background: Highlight;
        color: HighlightText;
      }

      button:focus-visible {
        outline-color: Highlight;
      }

      button:disabled {
        color: GrayText;
      }
    }
  `;

  /** Active 1-indexed page. Out-of-range values clamp while rendering. */
  @property({ type: Number, reflect: true })
  page = 1;

  /** Explicit total page count used when `totalItems` is omitted. */
  @property({ type: Number, reflect: true, attribute: 'total-pages' })
  totalPages = 1;

  /**
   * Optional total item count. When set to a finite number `>= 0`, page count
   * is derived from `pageSize` and `totalPages` is ignored.
   */
  @property({ reflect: true, attribute: 'total-items', converter: optionalNumberConverter })
  totalItems: number | undefined = undefined;

  /** Items per page used with `totalItems`. Values below `1` are treated as `1`. */
  @property({ type: Number, reflect: true, attribute: 'page-size' })
  pageSize = 20;

  /** Page buttons shown on each side of the active page. */
  @property({ type: Number, reflect: true, attribute: 'sibling-count' })
  siblingCount = 1;

  /** Page buttons pinned at the start and end of the range. */
  @property({ type: Number, reflect: true, attribute: 'boundary-count' })
  boundaryCount = 1;

  /** Renders First and Last buttons. */
  @property({ type: Boolean, reflect: true, attribute: 'show-edges' })
  showEdges = false;

  /** Disables every control and suppresses `ds-page-change`. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Accessible name for the navigation landmark. */
  @property()
  label = 'Pagination';

  /** Compact `Page X of Y` readout between Previous and Next. */
  @property({ type: Boolean, reflect: true })
  compact = false;

  /** @internal */
  #hasSummary = false;

  /** @internal */
  #hasPageSize = false;

  /** @internal */
  #pendingFocus: FocusHint | null = null;

  override willUpdate(): void {
    const total = this.#effectiveTotalPages;
    const clamped = clampPage(this.page, total);
    if (this.page !== clamped) {
      this.page = clamped;
    }
  }

  override updated(): void {
    if (!this.#pendingFocus) {
      return;
    }
    const hint = this.#pendingFocus;
    this.#pendingFocus = null;
    this.#restoreFocus(hint);
  }

  override render() {
    const total = this.#effectiveTotalPages;
    const current = clampPage(this.page, total);
    const items = getPaginationItems({
      page: current,
      totalPages: total,
      siblingCount: this.siblingCount,
      boundaryCount: this.boundaryCount,
    });
    const atStart = current <= 1;
    const atEnd = current >= total;
    const navLabel = this.label.trim() || 'Pagination';

    return html`
      <nav class="base" part="base" aria-label=${navLabel}>
        <div class="summary" part="summary" ?hidden=${!this.#hasSummary}>
          <slot name="summary" @slotchange=${this.#onSummarySlotChange}></slot>
        </div>
        <div class="controls" part="controls">
          ${this.showEdges
            ? html`
                <button
                  type="button"
                  data-pagination="first"
                  aria-label="First page"
                  ?disabled=${this.disabled || atStart}
                  @click=${this.#onFirst}
                >
                  First
                </button>
              `
            : null}
          <button
            type="button"
            data-pagination="prev"
            aria-label="Previous page"
            ?disabled=${this.disabled || atStart}
            @click=${this.#onPrev}
          >
            Previous
          </button>
          ${this.compact
            ? html`
                <span class="compact-readout" aria-live="polite">
                  Page ${current} of ${total}
                </span>
              `
            : html`
                <ul class="pages">
                  ${items.map((item) => this.#renderItem(item, current))}
                </ul>
              `}
          <button
            type="button"
            data-pagination="next"
            aria-label="Next page"
            ?disabled=${this.disabled || atEnd}
            @click=${this.#onNext}
          >
            Next
          </button>
          ${this.showEdges
            ? html`
                <button
                  type="button"
                  data-pagination="last"
                  aria-label="Last page"
                  ?disabled=${this.disabled || atEnd}
                  @click=${this.#onLast}
                >
                  Last
                </button>
              `
            : null}
        </div>
        <div class="page-size" part="page-size" ?hidden=${!this.#hasPageSize}>
          <slot name="page-size" @slotchange=${this.#onPageSizeSlotChange}></slot>
        </div>
      </nav>
    `;
  }

  /** Effective page count after applying `totalItems` / `pageSize` precedence. */
  get effectiveTotalPages(): number {
    return this.#effectiveTotalPages;
  }

  /** @internal */
  get #effectiveTotalPages(): number {
    return getEffectiveTotalPages(this.totalPages, this.totalItems, this.pageSize);
  }

  /** @internal */
  #renderItem(item: DsPaginationItem, current: number) {
    if (item.type === 'ellipsis') {
      return html`
        <li>
          <span class="ellipsis" aria-hidden="true">…</span>
        </li>
      `;
    }

    const selected = item.page === current;
    return html`
      <li>
        <button
          type="button"
          data-pagination="page"
          data-page=${item.page}
          aria-label=${`Page ${item.page}`}
          aria-current=${ifDefined(selected ? 'page' : undefined)}
          ?disabled=${this.disabled}
          @click=${(event: MouseEvent) => this.#goToPage(item.page, event, 'page')}
        >
          ${item.page}
        </button>
      </li>
    `;
  }

  /** @internal */
  #goToPage(nextPage: number, originalEvent: Event, focusHint: FocusHint): void {
    if (this.disabled) {
      return;
    }
    const total = this.#effectiveTotalPages;
    const previousPage = clampPage(this.page, total);
    if (!Number.isFinite(nextPage) || nextPage < 1 || nextPage > total) {
      return;
    }
    const target = clampPage(nextPage, total);
    if (target === previousPage) {
      return;
    }

    this.page = target;
    this.#pendingFocus = focusHint;
    this.dispatchEvent(
      new CustomEvent<DsPageChangeDetail>('ds-page-change', {
        bubbles: true,
        composed: true,
        detail: {
          page: target,
          previousPage,
          originalEvent,
        },
      }),
    );
  }

  /** @internal */
  #restoreFocus(hint: FocusHint): void {
    const root = this.renderRoot;
    const tryFocus = (selector: string): boolean => {
      const node = root.querySelector(selector);
      if (node instanceof HTMLButtonElement && !node.disabled) {
        node.focus();
        return true;
      }
      return false;
    };

    if (hint === 'first' && tryFocus('[data-pagination="first"]')) {
      return;
    }
    if (hint === 'prev' && tryFocus('[data-pagination="prev"]')) {
      return;
    }
    if (hint === 'next' && tryFocus('[data-pagination="next"]')) {
      return;
    }
    if (hint === 'last' && tryFocus('[data-pagination="last"]')) {
      return;
    }
    if (tryFocus('[aria-current="page"]')) {
      return;
    }
    if (hint === 'next' || hint === 'last') {
      if (tryFocus('[data-pagination="prev"]') || tryFocus('[data-pagination="first"]')) {
        return;
      }
    }
    if (hint === 'prev' || hint === 'first') {
      if (tryFocus('[data-pagination="next"]')) {
        return;
      }
      tryFocus('[data-pagination="last"]');
    }
  }

  /** @internal */
  #onFirst(event: MouseEvent): void {
    this.#goToPage(1, event, 'first');
  }

  /** @internal */
  #onPrev(event: MouseEvent): void {
    this.#goToPage(clampPage(this.page, this.#effectiveTotalPages) - 1, event, 'prev');
  }

  /** @internal */
  #onNext(event: MouseEvent): void {
    this.#goToPage(clampPage(this.page, this.#effectiveTotalPages) + 1, event, 'next');
  }

  /** @internal */
  #onLast(event: MouseEvent): void {
    this.#goToPage(this.#effectiveTotalPages, event, 'last');
  }

  /** @internal */
  #onSummarySlotChange(event: Event): void {
    this.#hasSummary = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onPageSizeSlotChange(event: Event): void {
    this.#hasPageSize = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-pagination': DsPagination;
  }

  interface HTMLElementEventMap {
    'ds-page-change': CustomEvent<DsPageChangeDetail>;
  }
}
