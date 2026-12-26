import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { createId } from '../internal/id.js';
import {
  FloatingSession,
  type DsFloatingPlacement,
} from '../internal/floating.js';
import { slotHasContent } from '../internal/slot.js';

export type DsTooltipPlacement = DsFloatingPlacement;
export type DsTooltipMode = 'description' | 'label';

type PopoverMode = 'hint' | 'manual';

/**
 * Detects `popover="hint"` support without throwing in older engines.
 */
function detectPopoverMode(owner: Document): PopoverMode {
  const probe = owner.createElement('div');
  try {
    probe.setAttribute('popover', 'hint');
    return probe.popover === 'hint' ? 'hint' : 'manual';
  } catch {
    return 'manual';
  }
}

/**
 * A non-interactive tooltip that wraps a single trigger in the default slot.
 *
 * Import `@acme-ds/ui/tooltip` for the class, then `@acme-ds/ui/tooltip/define`
 * to register `<ds-tooltip>`. `mode="description"` (default) associates the
 * tooltip with `aria-describedby`. `mode="label"` uses `aria-labelledby` so
 * icon-only triggers can take their accessible name from the tooltip text.
 *
 * @tagname ds-tooltip
 *
 * @slot - Trigger element.
 * @slot content - Optional non-interactive tooltip content. Falls back to `content`.
 *
 * @csspart base - Wrapper around the trigger and tooltip surface.
 * @csspart tooltip - Tooltip surface.
 *
 * @cssprop --ds-color-bg - Tooltip surface.
 * @cssprop --ds-color-fg - Tooltip text color.
 * @cssprop --ds-color-border - Tooltip border.
 * @cssprop --ds-shadow-sm - Tooltip elevation.
 * @cssprop --ds-space-1 - Compact padding.
 * @cssprop --ds-space-2 - Default padding.
 * @cssprop --ds-radius-sm - Corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Tooltip text size.
 * @cssprop --ds-line-height - Tooltip line height.
 * @cssprop --ds-motion-duration-fast - Open transition duration.
 * @cssprop --ds-motion-easing - Open transition easing.
 *
 * @fires {CustomEvent<void>} ds-show - Fired after the tooltip opens.
 * @fires {CustomEvent<void>} ds-hide - Fired after the tooltip closes.
 */
export class DsTooltip extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      vertical-align: middle;
    }

    :host([hidden]) {
      display: none;
    }

    .base {
      display: inline-flex;
      max-width: 100%;
    }

    .association {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    .tooltip {
      position: fixed;
      inset: auto;
      z-index: 1;
      box-sizing: border-box;
      max-width: 16rem;
      margin: 0;
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-sm, 0.25rem);
      background: var(--ds-color-bg, #ffffff);
      color: var(--ds-color-fg, #111827);
      box-shadow: var(--ds-shadow-sm, 0 1px 2px rgb(17 24 39 / 0.08));
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      font-size: var(--ds-font-size-sm, 0.875rem);
      line-height: var(--ds-line-height, 1.5);
      pointer-events: auto;
    }

    .tooltip:not(:popover-open):not([data-open]) {
      display: none;
    }

    @media (prefers-reduced-motion: reduce) {
      .tooltip {
        transition: none;
      }
    }
  `;

  /** Plain-text tooltip used when the `content` slot is empty. */
  @property()
  content = '';

  /** Preferred side relative to the trigger. Flips on viewport overflow. */
  @property({ reflect: true })
  placement: DsTooltipPlacement = 'top';

  /**
   * How the tooltip associates with its trigger.
   * `description` uses `aria-describedby`; `label` uses `aria-labelledby`.
   */
  @property({ reflect: true })
  mode: DsTooltipMode = 'description';

  /** Current open state. Supports controlled usage. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Suppresses showing the tooltip. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Hover open delay in milliseconds. Focus opens immediately. */
  @property({ type: Number, reflect: true })
  delay = 200;

  /** Pointer-leave close delay in milliseconds. */
  @property({ type: Number, reflect: true, attribute: 'hide-delay' })
  hideDelay = 100;

  /** @internal */
  readonly #tooltipId = createId('ds-tooltip');

  /** @internal */
  readonly #descriptionId = createId('ds-tooltip-desc');

  /** @internal */
  readonly #floating = new FloatingSession();

  /** @internal */
  #hasContentSlot = false;

  /** @internal */
  #showTimer: ReturnType<typeof setTimeout> | undefined;

  /** @internal */
  #hideTimer: ReturnType<typeof setTimeout> | undefined;

  /** @internal */
  #trigger: HTMLElement | null = null;

  /** @internal */
  #mirror: HTMLElement | null = null;

  /** @internal */
  #previousDescription: string | null = null;

  /** @internal */
  #descriptionBound = false;

  /** @internal */
  #boundMode: DsTooltipMode | null = null;

  /** @internal */
  #popoverMode: PopoverMode = 'manual';

  /** @internal */
  #hovering = false;

  /** @internal */
  #focused = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pointerenter', this.#onPointerEnter);
    this.addEventListener('pointerleave', this.#onPointerLeave);
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override disconnectedCallback(): void {
    this.#clearTimers();
    this.#floating.stop();
    this.#teardownDescription();
    this.removeEventListener('pointerenter', this.#onPointerEnter);
    this.removeEventListener('pointerleave', this.#onPointerLeave);
    this.removeEventListener('focusin', this.#onFocusIn);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.removeEventListener('keydown', this.#onKeyDown);
    super.disconnectedCallback();
  }

  override firstUpdated(): void {
    if (this.shadowRoot) {
      this.#popoverMode = detectPopoverMode(this.ownerDocument);
      const surface = this.#surface();
      if (surface) {
        surface.setAttribute('popover', this.#popoverMode);
      }
    }
    this.#syncDescription();
    this.#syncPopover();
  }

  override updated(): void {
    this.#syncDescription();
    this.#syncPopover();
  }

  override render() {
    return html`
      <span class="base" part="base">
        <slot @slotchange=${this.#onTriggerSlotChange}></slot>
        <span class="association">
          <slot name="ds-tooltip-description"></slot>
        </span>
        <div
          class="tooltip"
          part="tooltip"
          id=${this.#tooltipId}
          role="tooltip"
          popover="manual"
          @toggle=${this.#onPopoverToggle}
          @pointerenter=${this.#onTooltipPointerEnter}
          @pointerleave=${this.#onPointerLeave}
        >
          <slot name="content" @slotchange=${this.#onContentSlotChange}>${this.content}</slot>
        </div>
      </span>
    `;
  }

  /** Opens the tooltip immediately. */
  show(): void {
    if (this.disabled) {
      return;
    }
    this.#clearTimers();
    this.open = true;
  }

  /** Closes the tooltip immediately. */
  hide(): void {
    this.#clearTimers();
    this.open = false;
  }

  /** @internal */
  #surface(): HTMLElement | null {
    const surface = this.shadowRoot?.querySelector('[part="tooltip"]');
    return surface instanceof HTMLElement ? surface : null;
  }

  /** @internal */
  #queryTrigger(): HTMLElement | null {
    const slot = this.shadowRoot?.querySelector('slot:not([name])');
    if (!(slot instanceof HTMLSlotElement)) {
      return null;
    }
    const assigned = slot.assignedElements({ flatten: true })[0];
    return assigned instanceof HTMLElement ? assigned : null;
  }

  /** @internal */
  #descriptionText(): string {
    if (this.#hasContentSlot) {
      const slot = this.shadowRoot?.querySelector('slot[name="content"]');
      if (slot instanceof HTMLSlotElement) {
        return slot
          .assignedNodes({ flatten: true })
          .map((node) => node.textContent ?? '')
          .join('')
          .trim();
      }
    }
    return this.content.trim();
  }

  /** @internal */
  #resolvedMode(): DsTooltipMode {
    return this.mode === 'label' ? 'label' : 'description';
  }

  /** @internal */
  #associationAttribute(mode: DsTooltipMode): 'aria-describedby' | 'aria-labelledby' {
    return mode === 'label' ? 'aria-labelledby' : 'aria-describedby';
  }

  /** @internal */
  #idTokens(value: string | null): string[] {
    return (value ?? '')
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0);
  }

  /** @internal */
  #addIdToken(element: HTMLElement, attribute: string, id: string): void {
    const tokens = this.#idTokens(element.getAttribute(attribute));
    if (!tokens.includes(id)) {
      tokens.push(id);
    }
    element.setAttribute(attribute, tokens.join(' '));
  }

  /** @internal */
  #removeIdToken(element: HTMLElement, attribute: string, id: string): void {
    const tokens = this.#idTokens(element.getAttribute(attribute)).filter((token) => token !== id);
    if (tokens.length > 0) {
      element.setAttribute(attribute, tokens.join(' '));
    } else {
      element.removeAttribute(attribute);
    }
  }

  /** @internal */
  #syncDescription(): void {
    const trigger = this.#queryTrigger();
    const text = this.#descriptionText();
    if (this.#trigger && this.#trigger !== trigger) {
      this.#teardownDescription();
    }
    this.#trigger = trigger;
    if (!trigger || !text) {
      this.#teardownDescription();
      return;
    }

    if (!this.#mirror) {
      const mirror = this.ownerDocument.createElement('span');
      mirror.id = this.#descriptionId;
      mirror.setAttribute('slot', 'ds-tooltip-description');
      this.append(mirror);
      this.#mirror = mirror;
    }
    this.#mirror.textContent = text;

    const mode = this.#resolvedMode();
    if (this.#boundMode && this.#boundMode !== mode) {
      this.#removeIdToken(trigger, this.#associationAttribute(this.#boundMode), this.#descriptionId);
    }
    this.#boundMode = mode;

    if (!this.#descriptionBound) {
      this.#previousDescription = trigger.getAttribute('aria-description');
      this.#descriptionBound = true;
    }

    this.#addIdToken(trigger, this.#associationAttribute(mode), this.#descriptionId);
    if (mode === 'description') {
      if (this.#previousDescription) {
        trigger.setAttribute('aria-description', this.#previousDescription);
      } else {
        trigger.removeAttribute('aria-description');
      }
    }
  }

  /** @internal */
  #teardownDescription(): void {
    if (this.#trigger) {
      this.#removeIdToken(this.#trigger, 'aria-describedby', this.#descriptionId);
      this.#removeIdToken(this.#trigger, 'aria-labelledby', this.#descriptionId);
      if (this.#descriptionBound) {
        if (this.#previousDescription) {
          this.#trigger.setAttribute('aria-description', this.#previousDescription);
        } else {
          this.#trigger.removeAttribute('aria-description');
        }
      }
    }
    this.#mirror?.remove();
    this.#mirror = null;
    this.#previousDescription = null;
    this.#descriptionBound = false;
    this.#boundMode = null;
  }

  /** @internal */
  #syncPopover(): void {
    const surface = this.#surface();
    if (!surface) {
      return;
    }

    if (this.disabled && this.open) {
      this.open = false;
      return;
    }

    const shouldOpen = this.open && !this.disabled;
    let isOpen = surface.hasAttribute('data-open');
    try {
      isOpen = isOpen || surface.matches(':popover-open');
    } catch {
      // `:popover-open` is unsupported in this engine.
    }

    if (shouldOpen && !isOpen) {
      this.#showPopover(surface);
      return;
    }
    if (!shouldOpen && isOpen) {
      this.#hidePopover(surface);
    } else if (shouldOpen) {
      this.#position(surface);
    }
  }

  /** @internal */
  #syncingPopover = false;

  /** @internal */
  #onPopoverToggle = (event: Event): void => {
    if (this.#syncingPopover) {
      return;
    }
    const newState = (event as Event & { newState?: string }).newState;
    if (newState === 'closed' && this.open) {
      this.#clearShowTimer();
      this.#clearHideTimer();
      this.#hovering = false;
      this.#focused = false;
      this.#floating.stop();
      const surface = this.#surface();
      if (surface) {
        surface.removeAttribute('data-open');
        surface.style.display = '';
        if (typeof surface.hidePopover === 'function') {
          this.#syncingPopover = true;
          try {
            if (surface.matches(':popover-open')) {
              surface.hidePopover();
            }
          } catch {
            // Popover is already closed.
          } finally {
            this.#syncingPopover = false;
          }
        }
      }
      this.open = false;
      this.dispatchEvent(
        new CustomEvent<void>('ds-hide', {
          bubbles: true,
          composed: true,
        }),
      );
    }
  };

  /** @internal */
  #showPopover(surface: HTMLElement): void {
    if (typeof surface.showPopover === 'function') {
      this.#syncingPopover = true;
      try {
        surface.showPopover();
      } catch {
        surface.setAttribute('data-open', '');
      } finally {
        this.#syncingPopover = false;
      }
    } else {
      surface.setAttribute('data-open', '');
      surface.style.display = 'block';
    }

    const trigger = this.#queryTrigger() ?? this;
    this.#floating.start(trigger, surface, this.placement);
    this.dispatchEvent(
      new CustomEvent<void>('ds-show', {
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** @internal */
  #hidePopover(surface: HTMLElement): void {
    this.#floating.stop();
    if (typeof surface.hidePopover === 'function') {
      this.#syncingPopover = true;
      try {
        surface.hidePopover();
      } catch {
        surface.removeAttribute('data-open');
      } finally {
        this.#syncingPopover = false;
      }
    } else {
      surface.removeAttribute('data-open');
      surface.style.display = '';
    }
    this.dispatchEvent(
      new CustomEvent<void>('ds-hide', {
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** @internal */
  #position(surface: HTMLElement): void {
    const trigger = this.#queryTrigger() ?? this;
    this.#floating.start(trigger, surface, this.placement);
  }

  /** @internal */
  #scheduleShow(): void {
    if (this.disabled || this.open) {
      return;
    }
    this.#clearHideTimer();
    this.#clearShowTimer();
    const delay = Number.isFinite(this.delay) ? Math.max(0, this.delay) : 200;
    this.#showTimer = setTimeout(() => {
      this.#showTimer = undefined;
      this.show();
    }, delay);
  }

  /** @internal */
  #scheduleHide(): void {
    if (!this.open) {
      this.#clearShowTimer();
      return;
    }
    this.#clearHideTimer();
    const delay = Number.isFinite(this.hideDelay) ? Math.max(0, this.hideDelay) : 100;
    this.#hideTimer = setTimeout(() => {
      this.#hideTimer = undefined;
      if (!this.#hovering && !this.#focused) {
        this.hide();
      }
    }, delay);
  }

  /** @internal */
  #clearShowTimer(): void {
    if (this.#showTimer !== undefined) {
      clearTimeout(this.#showTimer);
      this.#showTimer = undefined;
    }
  }

  /** @internal */
  #clearHideTimer(): void {
    if (this.#hideTimer !== undefined) {
      clearTimeout(this.#hideTimer);
      this.#hideTimer = undefined;
    }
  }

  /** @internal */
  #clearTimers(): void {
    this.#clearShowTimer();
    this.#clearHideTimer();
  }

  /** @internal */
  #onTriggerSlotChange(): void {
    this.#syncDescription();
  }

  /** @internal */
  #onContentSlotChange(event: Event): void {
    this.#hasContentSlot = slotHasContent(event.target as HTMLSlotElement);
    this.#syncDescription();
    this.requestUpdate();
  }

  /** @internal */
  #onPointerEnter = (): void => {
    this.#hovering = true;
    this.#scheduleShow();
  };

  /** @internal */
  #onTooltipPointerEnter = (): void => {
    this.#hovering = true;
    this.#clearHideTimer();
  };

  /** @internal */
  #onPointerLeave = (): void => {
    this.#hovering = false;
    this.#scheduleHide();
  };

  /** @internal */
  #onFocusIn = (): void => {
    this.#focused = true;
    this.#clearHideTimer();
    this.show();
  };

  /** @internal */
  #onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && this.contains(next)) {
      return;
    }
    this.#focused = false;
    this.#scheduleHide();
  };

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.open) {
      return;
    }
    event.stopPropagation();
    this.hide();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-tooltip': DsTooltip;
  }

  interface HTMLElementEventMap {
    'ds-show': CustomEvent<void>;
    'ds-hide': CustomEvent<void>;
  }
}
