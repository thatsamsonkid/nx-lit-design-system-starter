import { LitElement, css, html, svg } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';

export type DsProgressVariant = 'bar' | 'ring';
export type DsProgressSize = 'sm' | 'md' | 'lg';
export type DsProgressTone = 'accent' | 'success' | 'warning' | 'danger';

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

const RING_RADIUS = 16;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Determinate and indeterminate progress indicator with bar and ring variants.
 *
 * Import `@acme-ds/ui/progress` for the class, then
 * `@acme-ds/ui/progress/define` to register `<ds-progress>`. Unlabeled
 * progress bars fail `axe-core`; provide the `label` slot or `label` property.
 *
 * @tagname ds-progress
 *
 * @slot label - Visible label linked inside the shadow root.
 *
 * @csspart base - Outer progress wrapper.
 * @csspart label - Visible label container.
 * @csspart track - Background track for the bar or ring.
 * @csspart indicator - Filled bar or ring arc.
 * @csspart value - Determinate percentage text.
 *
 * @cssprop --ds-color-bg-subtle - Track fill.
 * @cssprop --ds-color-fg - Label and value text color.
 * @cssprop --ds-color-muted - Reduced-motion indeterminate cue.
 * @cssprop --ds-color-accent - Accent indicator fill.
 * @cssprop --ds-color-success - Success indicator fill.
 * @cssprop --ds-color-warning - Warning indicator fill.
 * @cssprop --ds-color-danger - Danger indicator fill.
 * @cssprop --ds-space-2 - Gap between the label, indicator, and value.
 * @cssprop --ds-radius-full - Bar track corner radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Label and value size.
 * @cssprop --ds-font-weight-medium - Label weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-motion-duration-normal - Determinate fill transition duration.
 * @cssprop --ds-motion-easing - Determinate fill transition easing.
 */
export class DsProgress extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    .base {
      display: inline-flex;
      align-items: center;
      gap: var(--ds-space-2, 0.5rem);
      width: 100%;
    }

    :host([variant='ring']) .base {
      width: max-content;
    }

    .label {
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
    }

    .track {
      display: block;
      position: relative;
      overflow: hidden;
      flex: 1 1 8rem;
      min-width: 8rem;
      height: 0.5rem;
      border-radius: var(--ds-radius-full, 9999px);
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    :host([size='sm']) .track {
      height: 0.375rem;
      min-width: 6rem;
    }

    :host([size='lg']) .track {
      height: 0.75rem;
      min-width: 10rem;
    }

    .indicator {
      display: block;
      height: 100%;
      width: var(--ds-progress-percent, 0%);
      border-radius: inherit;
      background: var(--ds-progress-tone, var(--ds-color-accent, #1d4ed8));
      transition: width var(--ds-motion-duration-normal, 250ms)
        var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    :host([tone='success']) {
      --ds-progress-tone: var(--ds-color-success, #166534);
    }

    :host([tone='warning']) {
      --ds-progress-tone: var(--ds-color-warning, #92400e);
    }

    :host([tone='danger']) {
      --ds-progress-tone: var(--ds-color-danger, #b91c1c);
    }

    :host([tone='accent']),
    :host(:not([tone])) {
      --ds-progress-tone: var(--ds-color-accent, #1d4ed8);
    }

    .base.is-indeterminate .indicator {
      width: 40%;
      animation: ds-progress-slide 1.2s var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1))
        infinite;
    }

    .value {
      flex: 0 0 auto;
      min-width: 2.5rem;
      font-size: var(--ds-font-size-sm, 0.875rem);
      text-align: end;
    }

    .ring {
      display: block;
      width: 2.5rem;
      height: 2.5rem;
      transform: rotate(-90deg);
    }

    :host([size='sm']) .ring {
      width: 1.75rem;
      height: 1.75rem;
    }

    :host([size='lg']) .ring {
      width: 3.25rem;
      height: 3.25rem;
    }

    .ring .track,
    .ring .indicator {
      fill: none;
      stroke-width: 3.5;
    }

    .ring .track {
      min-width: 0;
      height: auto;
      overflow: visible;
      background: none;
      stroke: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .ring .indicator {
      width: auto;
      stroke: var(--ds-progress-tone, var(--ds-color-accent, #1d4ed8));
      stroke-linecap: round;
      transition: stroke-dashoffset var(--ds-motion-duration-normal, 250ms)
        var(--ds-motion-easing, cubic-bezier(0.2, 0, 0, 1));
    }

    .base.is-indeterminate .ring .indicator {
      stroke-dasharray: 40 80;
      animation: ds-progress-spin 1.2s linear infinite;
      transform-origin: 20px 20px;
    }

    [hidden] {
      display: none;
    }

    @keyframes ds-progress-slide {
      0% {
        transform: translateX(-100%);
      }
      100% {
        transform: translateX(250%);
      }
    }

    @keyframes ds-progress-spin {
      0% {
        transform: rotate(0deg);
      }
      100% {
        transform: rotate(360deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .indicator,
      .ring .indicator {
        transition: none;
        animation: none;
      }

      .base.is-indeterminate .indicator {
        width: 100%;
        opacity: 0.55;
        transform: none;
        background: var(--ds-color-muted, #4b5563);
      }

      .base.is-indeterminate .ring .indicator {
        stroke-dasharray: ${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE};
        stroke-dashoffset: 0;
        opacity: 0.55;
        stroke: var(--ds-color-muted, #4b5563);
      }
    }

    @media (forced-colors: active) {
      .track {
        background: Canvas;
        outline: 1px solid CanvasText;
      }

      .indicator {
        background: Highlight;
      }

      .ring .track {
        stroke: CanvasText;
        outline: none;
      }

      .ring .indicator {
        stroke: Highlight;
      }
    }
  `;

  /**
   * Current progress. Omit or set `undefined` to enter indeterminate mode.
   * Determinate values are clamped to `[min, max]` for display and ARIA.
   */
  @property({ converter: optionalNumberConverter, reflect: true })
  value: number | undefined = undefined;

  /** Lower bound for determinate progress. */
  @property({ type: Number, reflect: true })
  min = 0;

  /** Upper bound for determinate progress. */
  @property({ type: Number, reflect: true })
  max = 100;

  /** Forces indeterminate mode even when `value` is set. */
  @property({ type: Boolean, reflect: true })
  indeterminate = false;

  /** Linear bar or circular ring. */
  @property({ reflect: true })
  variant: DsProgressVariant = 'bar';

  /** Bar thickness or ring diameter. */
  @property({ reflect: true })
  size: DsProgressSize = 'md';

  /** Indicator fill color. */
  @property({ reflect: true })
  tone: DsProgressTone = 'accent';

  /** Accessible name fallback when the `label` slot is empty. */
  @property()
  label = '';

  /** Shows percentage text in determinate mode. */
  @property({ type: Boolean, reflect: true, attribute: 'show-value' })
  showValue = false;

  /** @internal */
  readonly #labelId = createId('ds-progress-label');

  /** @internal */
  #hasLabelSlot = false;

  override render() {
    const indeterminate = this.#isIndeterminate;
    const percent = this.#percent;
    const showValue = this.showValue && !indeterminate;
    const labelledBy = this.#hasLabelSlot ? this.#labelId : undefined;
    const ariaLabel = !this.#hasLabelSlot && this.label ? this.label : undefined;
    const ringOffset = RING_CIRCUMFERENCE * (1 - percent / 100);

    return html`
      <div
        class="base ${indeterminate ? 'is-indeterminate' : ''}"
        part="base"
        role="progressbar"
        aria-valuemin=${String(this.min)}
        aria-valuemax=${String(this.max)}
        aria-valuenow=${ifDefined(indeterminate ? undefined : String(this.#clampedValue))}
        aria-labelledby=${ifDefined(labelledBy)}
        aria-label=${ifDefined(ariaLabel)}
      >
        <span class="label" part="label" id=${this.#labelId} ?hidden=${!this.#hasLabelSlot}>
          <slot name="label" @slotchange=${this.#onLabelSlotChange}></slot>
        </span>
        ${this.variant === 'ring'
          ? svg`
              <svg class="ring" viewBox="0 0 40 40" aria-hidden="true">
                <circle class="track" part="track" cx="20" cy="20" r=${RING_RADIUS}></circle>
                <circle
                  class="indicator"
                  part="indicator"
                  cx="20"
                  cy="20"
                  r=${RING_RADIUS}
                  stroke-dasharray=${RING_CIRCUMFERENCE}
                  stroke-dashoffset=${indeterminate ? RING_CIRCUMFERENCE * 0.6 : ringOffset}
                ></circle>
              </svg>
            `
          : html`
              <span class="track" part="track">
                <span
                  class="indicator"
                  part="indicator"
                  style=${indeterminate ? '' : `width: ${percent}%`}
                ></span>
              </span>
            `}
        <span class="value" part="value" ?hidden=${!showValue}>
          ${showValue ? `${Math.round(percent)}%` : ''}
        </span>
      </div>
    `;
  }

  /** @internal */
  get #isIndeterminate(): boolean {
    return this.indeterminate || this.value === undefined;
  }

  /** @internal */
  get #clampedValue(): number {
    if (this.value === undefined) {
      return this.min;
    }
    if (this.max <= this.min) {
      return this.min;
    }
    return Math.min(this.max, Math.max(this.min, this.value));
  }

  /** @internal */
  get #percent(): number {
    if (this.#isIndeterminate || this.max <= this.min) {
      return 0;
    }
    return ((this.#clampedValue - this.min) / (this.max - this.min)) * 100;
  }

  /** @internal */
  #onLabelSlotChange(event: Event): void {
    this.#hasLabelSlot = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-progress': DsProgress;
  }
}
