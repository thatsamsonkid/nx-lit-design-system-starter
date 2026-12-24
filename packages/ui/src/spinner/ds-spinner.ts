import { LitElement, css, html, svg } from 'lit';
import { property } from 'lit/decorators.js';

export type DsSpinnerSize = 'xs' | 'sm' | 'md' | 'lg';
export type DsSpinnerTone =
  | 'current'
  | 'accent'
  | 'muted'
  | 'success'
  | 'warning'
  | 'danger';

const RING_RADIUS = 16;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Compact loading indicator announced as a polite status.
 *
 * Import `@acme-ds/ui/spinner` for the class, then
 * `@acme-ds/ui/spinner/define` to register `<ds-spinner>`. The default
 * accessible name is `Loading`. Override it with the `label` property.
 * Use `size="xs"` for inline placement in buttons or text, and
 * `tone="current"` so the ring inherits the surrounding `color`.
 *
 * @tagname ds-spinner
 *
 * @csspart base - Outer status wrapper.
 * @csspart indicator - Spinning ring.
 *
 * @cssprop --ds-color-bg-subtle - Track stroke for named tones.
 * @cssprop --ds-color-accent - Accent indicator stroke.
 * @cssprop --ds-color-muted - Muted indicator stroke.
 * @cssprop --ds-color-success - Success indicator stroke.
 * @cssprop --ds-color-warning - Warning indicator stroke.
 * @cssprop --ds-color-danger - Danger indicator stroke.
 */
export class DsSpinner extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      vertical-align: middle;
      color: inherit;
      line-height: 1;
    }

    :host([hidden]) {
      display: none;
    }

    .base {
      display: inline-flex;
      position: relative;
      align-items: center;
      justify-content: center;
    }

    .ring {
      display: block;
      width: 1.75rem;
      height: 1.75rem;
      transform: rotate(-90deg);
    }

    :host([size='xs']) .ring {
      width: 1em;
      height: 1em;
    }

    :host([size='sm']) .ring {
      width: 1.25rem;
      height: 1.25rem;
    }

    :host([size='lg']) .ring {
      width: 2.5rem;
      height: 2.5rem;
    }

    .track,
    .arc {
      fill: none;
      stroke-width: 3.5;
    }

    .track {
      stroke: currentColor;
      opacity: 0.22;
    }

    .arc {
      stroke: currentColor;
      stroke-linecap: round;
      stroke-dasharray: 40 80;
      transform-origin: 20px 20px;
      animation: ds-spinner-spin 0.8s linear infinite;
    }

    :host([tone='accent']),
    :host([tone='muted']),
    :host([tone='success']),
    :host([tone='warning']),
    :host([tone='danger']) {
      color: var(--ds-spinner-tone);
    }

    :host([tone='accent']) {
      --ds-spinner-tone: var(--ds-color-accent, #1d4ed8);
    }

    :host([tone='muted']) {
      --ds-spinner-tone: var(--ds-color-muted, #4b5563);
    }

    :host([tone='success']) {
      --ds-spinner-tone: var(--ds-color-success, #166534);
    }

    :host([tone='warning']) {
      --ds-spinner-tone: var(--ds-color-warning, #92400e);
    }

    :host([tone='danger']) {
      --ds-spinner-tone: var(--ds-color-danger, #b91c1c);
    }

    :host([tone='accent']) .track,
    :host([tone='muted']) .track,
    :host([tone='success']) .track,
    :host([tone='warning']) .track,
    :host([tone='danger']) .track {
      stroke: var(--ds-color-bg-subtle, #f3f4f6);
      opacity: 1;
    }

    .label {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }

    @keyframes ds-spinner-spin {
      0% {
        transform: rotate(0deg);
      }
      100% {
        transform: rotate(360deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .arc {
        animation: none;
        stroke-dasharray: ${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE};
        opacity: 0.7;
      }
    }

    @media (forced-colors: active) {
      .track {
        stroke: CanvasText;
        opacity: 1;
      }

      .arc {
        stroke: Highlight;
        opacity: 1;
      }
    }
  `;

  /** Ring diameter. `xs` is `1em` so the spinner can sit inline. */
  @property({ reflect: true })
  size: DsSpinnerSize = 'md';

  /** Indicator color. `current` inherits the surrounding `color`. */
  @property({ reflect: true })
  tone: DsSpinnerTone = 'current';

  /** Accessible name announced by the status region. */
  @property()
  label = 'Loading';

  override render() {
    const accessibleName = this.label.trim() || 'Loading';

    return html`
      <span class="base" part="base" role="status">
        ${svg`
          <svg class="ring" part="indicator" viewBox="0 0 40 40" aria-hidden="true">
            <circle class="track" cx="20" cy="20" r=${RING_RADIUS}></circle>
            <circle class="arc" cx="20" cy="20" r=${RING_RADIUS}></circle>
          </svg>
        `}
        <span class="label">${accessibleName}</span>
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-spinner': DsSpinner;
  }
}
