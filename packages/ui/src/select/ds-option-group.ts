import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createId } from '../internal/id.js';
import { slotHasContent } from '../internal/slot.js';
import { DsOption } from './ds-option.js';

type SelectSyncController = HTMLElement & {
  syncFromOptionGroup(): void;
};

/**
 * A labeled group of `<ds-option>` children inside `<ds-select>`.
 *
 * Import `@acme-ds/ui/select` for the class, then `@acme-ds/ui/select/define`
 * to register `<ds-option-group>`, `<ds-option>`, and `<ds-select>`. There is
 * no separate `./option` subpath.
 *
 * `disabled` is a reflected boolean. Nested options become unavailable while
 * the group is disabled; their own `disabled` attributes stay unchanged so
 * re-enabling the group restores only the options that were not explicitly
 * disabled.
 *
 * @tagname ds-option-group
 *
 * @slot label - Group heading. Takes precedence over the `label` property.
 * @slot - Slotted `<ds-option>` elements.
 *
 * @csspart base - Group surface wrapping the heading and options.
 * @csspart label - Group heading.
 * @csspart options - Container for slotted options.
 *
 * @cssprop --ds-color-fg - Heading and option text color.
 * @cssprop --ds-color-muted - Disabled heading text color.
 * @cssprop --ds-space-1 - Compact heading padding.
 * @cssprop --ds-space-2 - Default heading padding.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Heading size.
 * @cssprop --ds-font-weight-medium - Heading weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled opacity.
 */
export class DsOptionGroup extends LitElement {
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

    :host([disabled]) {
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    .label {
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
    }

    .label[hidden] {
      display: none;
    }
  `;

  /** Plain-text heading used when the `label` slot is empty. */
  @property()
  label = '';

  /**
   * Disables nested `<ds-option>` children without rewriting their own
   * `disabled` attributes.
   */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** @internal */
  readonly #labelId = createId('ds-option-group-label');

  /** @internal */
  #hasLabelSlot = false;

  /** @internal */
  #lastDisabled: boolean | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this.#syncHostAria();
  }

  override updated(): void {
    this.#syncHostAria();
    this.#syncChildOptions();
    if (this.#lastDisabled !== this.disabled) {
      this.#lastDisabled = this.disabled;
      this.#notifySelect();
    }
  }

  override render() {
    const showLabel = this.#hasLabelSlot || this.label.length > 0;
    return html`
      <div
        class="group"
        part="base"
        role="group"
        aria-labelledby=${ifDefined(showLabel ? this.#labelId : undefined)}
        aria-disabled=${this.disabled ? 'true' : 'false'}
      >
        <div class="label" part="label" id=${this.#labelId} ?hidden=${!showLabel}>
          <slot name="label" @slotchange=${this.#onLabelSlotChange}>${this.label}</slot>
        </div>
        <div class="options" part="options">
          <slot @slotchange=${this.#onOptionSlotChange}></slot>
        </div>
      </div>
    `;
  }

  /** @internal */
  #syncHostAria(): void {
    if (this.getAttribute('role') === 'group') {
      this.removeAttribute('role');
    }
  }

  /** @internal */
  #syncChildOptions(): void {
    for (const option of Array.from(this.querySelectorAll('ds-option'))) {
      if (option instanceof DsOption) {
        option.syncGroupDisabled(this.disabled);
      }
    }
  }

  /** @internal */
  #notifySelect(): void {
    const parent = this.closest('ds-select');
    if (
      parent instanceof HTMLElement &&
      'syncFromOptionGroup' in parent &&
      typeof (parent as SelectSyncController).syncFromOptionGroup === 'function'
    ) {
      (parent as SelectSyncController).syncFromOptionGroup();
    }
  }

  /** @internal */
  #onLabelSlotChange(event: Event): void {
    this.#hasLabelSlot = slotHasContent(event.target as HTMLSlotElement);
    this.requestUpdate();
  }

  /** @internal */
  #onOptionSlotChange(): void {
    this.#syncChildOptions();
    this.#notifySelect();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-option-group': DsOptionGroup;
  }
}
