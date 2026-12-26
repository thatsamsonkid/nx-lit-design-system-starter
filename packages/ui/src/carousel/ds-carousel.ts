import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';

export type DsCarouselSlideChangeSource =
  | 'api'
  | 'prev'
  | 'next'
  | 'indicator'
  | 'keyboard'
  | 'scroll';

export interface DsCarouselSlideChangeEventDetail {
  index: number;
  previousIndex: number;
  source: DsCarouselSlideChangeSource;
}

/**
 * Lit boolean attributes treat a missing attribute as `false`. `showControls`
 * and `showIndicators` default to `true`, so absence must stay true and
 * `show-controls="false"` / `show-indicators="false"` hide those controls.
 */
const defaultTrueConverter = {
  fromAttribute(value: string | null): boolean {
    return value !== 'false';
  },
  toAttribute(value: boolean): string | null {
    return value ? null : 'false';
  },
};

const DEFAULT_LABEL = 'Carousel';
const SLIDE_ROLE_ATTR = 'data-ds-carousel-role';
const SLIDE_ROLEDESC_ATTR = 'data-ds-carousel-roledescription';
const SLIDE_LABEL_ATTR = 'data-ds-carousel-label';

/**
 * Horizontally snapped carousel with WAI-ARIA region semantics, keyboard
 * navigation, optional indicators and counter, and SSR-safe scroll syncing.
 *
 * Import `@acme-ds/ui/carousel` for the class, then `@acme-ds/ui/carousel/define`
 * to register `<ds-carousel>`. Slides are light-DOM children in the default
 * slot. Navigation is manual by default; this primitive does not autoplay.
 * `activeIndex` is 0-based and clamps to the current slide range so a future
 * Angular directive can bind `[(activeIndex)]`. Arrow keys follow LTR by
 * default and reverse when `getComputedStyle(this).direction === 'rtl'`.
 *
 * @tagname ds-carousel
 *
 * @slot - Slide elements. Each assigned element is treated as one slide.
 *
 * @csspart region - Outer carousel region.
 * @csspart viewport - Viewport wrapping the snap track.
 * @csspart track - Focusable scroll-snap track that hosts the default slot.
 * @csspart controls - Previous, indicator, counter, and next controls.
 * @csspart prev-button - Previous slide button.
 * @csspart next-button - Next slide button.
 * @csspart indicators - Indicator button group.
 * @csspart indicator - Individual indicator button.
 * @csspart counter - Optional `1 / 4` slide counter.
 *
 * @cssprop --ds-color-bg - Control and indicator surface.
 * @cssprop --ds-color-bg-subtle - Hover surface and track background.
 * @cssprop --ds-color-fg - Carousel text color.
 * @cssprop --ds-color-muted - Counter and inactive indicator color.
 * @cssprop --ds-color-border - Control and track border.
 * @cssprop --ds-color-border-strong - Hover control border.
 * @cssprop --ds-color-accent - Active indicator fill.
 * @cssprop --ds-color-focus - Focus ring color.
 * @cssprop --ds-space-1 - Compact gap.
 * @cssprop --ds-space-2 - Default gap and padding.
 * @cssprop --ds-space-3 - Comfortable padding.
 * @cssprop --ds-space-4 - Slide padding fallback.
 * @cssprop --ds-radius-md - Control radius.
 * @cssprop --ds-radius-full - Indicator radius.
 * @cssprop --ds-font-sans - Font family.
 * @cssprop --ds-font-size-sm - Control and counter size.
 * @cssprop --ds-font-weight-medium - Control label weight.
 * @cssprop --ds-line-height - Text line height.
 * @cssprop --ds-opacity-disabled - Disabled control opacity.
 * @cssprop --ds-motion-duration-fast - Indicator transition duration.
 *
 * @fires {CustomEvent<DsCarouselSlideChangeEventDetail>} ds-slide-change - Fired after `activeIndex` changes. `source` is `api`, `prev`, `next`, `indicator`, `keyboard`, or `scroll`.
 */
export class DsCarousel extends LitElement {
  static override styles = css`
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      max-width: 100%;
      color: var(--ds-color-fg, #111827);
      font-family: var(--ds-font-sans, ui-sans-serif, system-ui, sans-serif);
      line-height: var(--ds-line-height, 1.5);
    }

    :host([hidden]) {
      display: none;
    }

    .region {
      display: grid;
      gap: var(--ds-space-3, 0.75rem);
      min-width: 0;
      max-width: 100%;
    }

    .viewport {
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
      border: 1px solid var(--ds-color-border, #d1d5db);
      border-radius: var(--ds-radius-md, 0.5rem);
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .track:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: -2px;
    }

    .track {
      display: flex;
      min-width: 0;
      max-width: 100%;
      overflow-x: auto;
      overflow-y: hidden;
      scroll-snap-type: x mandatory;
      scroll-behavior: smooth;
      overscroll-behavior-x: contain;
      scrollbar-width: none;
    }

    .track::-webkit-scrollbar {
      display: none;
    }

    ::slotted(*) {
      box-sizing: border-box;
      flex: 0 0 100%;
      width: 100%;
      min-width: 100%;
      max-width: 100%;
      scroll-snap-align: start;
      scroll-snap-stop: always;
    }

    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--ds-space-2, 0.5rem);
      min-width: 0;
    }

    .indicators {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--ds-space-1, 0.25rem);
      min-width: 0;
    }

    button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      margin: 0;
      border: 1px solid var(--ds-color-border, #d1d5db);
      background: var(--ds-color-bg, #ffffff);
      color: inherit;
      font: inherit;
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-weight: var(--ds-font-weight-medium, 500);
      cursor: pointer;
    }

    .prev-button,
    .next-button {
      min-width: 2.25rem;
      min-height: 2.25rem;
      padding: var(--ds-space-1, 0.25rem) var(--ds-space-2, 0.5rem);
      border-radius: var(--ds-radius-md, 0.5rem);
    }

    .indicator {
      width: 0.75rem;
      height: 0.75rem;
      padding: 0;
      border-radius: var(--ds-radius-full, 9999px);
      background: var(--ds-color-bg, #ffffff);
      transition: background var(--ds-motion-duration-fast, 150ms) ease;
    }

    .indicator[aria-current='true'] {
      border-color: var(--ds-color-accent, #1d4ed8);
      background: var(--ds-color-accent, #1d4ed8);
    }

    button:hover:not(:disabled) {
      border-color: var(--ds-color-border-strong, #6b7280);
      background: var(--ds-color-bg-subtle, #f3f4f6);
    }

    .indicator[aria-current='true']:hover:not(:disabled) {
      background: var(--ds-color-accent, #1d4ed8);
    }

    button:disabled {
      cursor: not-allowed;
      opacity: var(--ds-opacity-disabled, 0.5);
    }

    button:focus-visible {
      outline: 2px solid var(--ds-color-focus, #2563eb);
      outline-offset: 2px;
    }

    .counter {
      min-width: 3.5rem;
      color: var(--ds-color-muted, #4b5563);
      font-size: var(--ds-font-size-sm, 0.875rem);
      font-variant-numeric: tabular-nums;
      text-align: center;
    }

    .live {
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

    [hidden] {
      display: none;
    }

    @media (prefers-reduced-motion: reduce) {
      .track {
        scroll-behavior: auto;
      }

      .indicator {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      .viewport,
      button {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }

      .indicator[aria-current='true'] {
        border-color: Highlight;
        background: Highlight;
      }

      .track:focus-visible,
      button:focus-visible {
        outline-color: Highlight;
      }

      button:disabled {
        color: GrayText;
      }
    }
  `;

  /** 0-based active slide. Out-of-range values clamp to the current slide range. */
  @property({ type: Number, reflect: true, attribute: 'active-index' })
  activeIndex = 0;

  /** Wraps previous/next and arrow-key navigation from the last slide to the first. */
  @property({ type: Boolean, reflect: true })
  loop = false;

  /** Accessible name for the carousel region. */
  @property()
  label = DEFAULT_LABEL;

  /** Shows previous and next buttons. `show-controls="false"` hides them. */
  @property({ reflect: true, attribute: 'show-controls', converter: defaultTrueConverter })
  showControls = true;

  /** Shows indicator dots. `show-indicators="false"` hides them. */
  @property({ reflect: true, attribute: 'show-indicators', converter: defaultTrueConverter })
  showIndicators = true;

  /** Shows the optional `1 / 4` counter. */
  @property({ type: Boolean, reflect: true, attribute: 'show-counter' })
  showCounter = false;

  /** Accessible name for the previous button. */
  @property({ attribute: 'prev-label' })
  prevLabel = 'Previous slide';

  /** Accessible name for the next button. */
  @property({ attribute: 'next-label' })
  nextLabel = 'Next slide';

  /** @internal */
  #slideCount = 0;

  /** @internal */
  #liveMessage = '';

  /** @internal */
  #hydrated = false;

  /** @internal */
  #slidesReady = false;

  /** @internal */
  #changeSource: DsCarouselSlideChangeSource = 'api';

  /** @internal */
  #programmaticScroll = false;

  /** @internal */
  #scrollTimer: ReturnType<typeof setTimeout> | null = null;

  /** @internal */
  #programmaticTimer: ReturnType<typeof setTimeout> | null = null;

  /** @internal */
  #managedSlides: HTMLElement[] = [];

  /** @internal */
  #track: HTMLElement | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeyDown);
    if (this.hasUpdated) {
      this.#attachBrowserSync();
      this.#syncSlides();
      this.#scrollToActive(true);
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#onKeyDown);
    this.#teardownBrowserSync();
    this.#clearManagedSlides();
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.#attachBrowserSync();
    this.#syncSlides();
    this.#scrollToActive(true);
    this.#hydrated = true;
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('activeIndex') || changed.has('loop')) {
      const clamped = this.#clampIndex(this.activeIndex);
      if (this.activeIndex !== clamped) {
        this.activeIndex = clamped;
      }
    }
    if (this.#hydrated && changed.has('activeIndex')) {
      this.#syncLiveMessage();
    }
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (!this.#hydrated) {
      return;
    }

    if (changed.has('activeIndex')) {
      const previousIndex = Number(changed.get('activeIndex') ?? 0);
      if (previousIndex !== this.activeIndex) {
        if (this.#changeSource !== 'scroll') {
          this.#scrollToActive(false);
        }
        this.dispatchEvent(
          new CustomEvent<DsCarouselSlideChangeEventDetail>('ds-slide-change', {
            bubbles: true,
            composed: true,
            detail: {
              index: this.activeIndex,
              previousIndex,
              source: this.#changeSource,
            },
          }),
        );
      }
      this.#changeSource = 'api';
    }
  }

  override render() {
    const count = this.#slideCount;
    const current = this.#clampIndex(this.activeIndex);
    const atStart = current <= 0;
    const atEnd = count === 0 || current >= count - 1;
    const disableNav = count <= 1;
    const regionLabel = this.label.trim() || DEFAULT_LABEL;
    const showControlsBar = this.showControls || this.showIndicators || this.showCounter;

    return html`
      <div
        class="region"
        part="region"
        role="region"
        aria-roledescription="carousel"
        aria-label=${regionLabel}
      >
        <div class="viewport" part="viewport">
          <div class="track" part="track" tabindex="0" aria-label=${regionLabel}>
            <slot @slotchange=${this.#onSlotChange}></slot>
          </div>
        </div>
        <div class="controls" part="controls" ?hidden=${!showControlsBar}>
          <button
            class="prev-button"
            part="prev-button"
            type="button"
            aria-label=${this.prevLabel}
            ?hidden=${!this.showControls}
            ?disabled=${disableNav || (!this.loop && atStart)}
            @click=${this.#onPrevClick}
          >
            ‹
          </button>
          <div
            class="indicators"
            part="indicators"
            role="group"
            aria-label="Slides"
            ?hidden=${!this.showIndicators}
          >
            ${Array.from({ length: count }, (_, index) => this.#renderIndicator(index, current))}
          </div>
          <span class="counter" part="counter" ?hidden=${!this.showCounter}>
            ${this.#counterText(current, count)}
          </span>
          <button
            class="next-button"
            part="next-button"
            type="button"
            aria-label=${this.nextLabel}
            ?hidden=${!this.showControls}
            ?disabled=${disableNav || (!this.loop && atEnd)}
            @click=${this.#onNextClick}
          >
            ›
          </button>
        </div>
        <div class="live" aria-live="polite" aria-atomic="true">${this.#liveMessage}</div>
      </div>
    `;
  }

  /** Moves to the next slide. Honors `loop`. */
  next(): void {
    this.#goTo(this.#clampIndex(this.activeIndex) + 1, 'api');
  }

  /** Moves to the previous slide. Honors `loop`. */
  prev(): void {
    this.#goTo(this.#clampIndex(this.activeIndex) - 1, 'api');
  }

  /** Moves to `index`. Out-of-range values clamp, or wrap when `loop` is set. */
  goTo(index: number): void {
    this.#goTo(index, 'api');
  }

  /** @internal */
  #renderIndicator(index: number, current: number) {
    const selected = index === current;
    return html`
      <button
        class="indicator"
        part="indicator"
        type="button"
        data-index=${index}
        aria-label=${`Go to slide ${index + 1}`}
        aria-current=${selected ? 'true' : 'false'}
        @click=${this.#onIndicatorClick}
      ></button>
    `;
  }

  /** @internal */
  #counterText(current: number, count: number): string {
    if (count <= 0) {
      return '0 / 0';
    }
    return `${current + 1} / ${count}`;
  }

  /** @internal */
  #queryTrack(): HTMLElement | null {
    const track = this.shadowRoot?.querySelector('.track');
    return track instanceof HTMLElement ? track : null;
  }

  /** @internal */
  #slides(): HTMLElement[] {
    const slot = this.shadowRoot?.querySelector('slot');
    if (!(slot instanceof HTMLSlotElement)) {
      return [];
    }
    return slot.assignedElements({ flatten: true }).filter((node): node is HTMLElement => {
      return node instanceof HTMLElement;
    });
  }

  /** @internal */
  #clampIndex(index: number): number {
    if (!Number.isFinite(index) || index < 0) {
      return 0;
    }
    const truncated = Math.trunc(index);
    if (!this.#slidesReady) {
      return truncated;
    }
    const count = this.#slideCount;
    if (count <= 0) {
      return 0;
    }
    return Math.min(truncated, count - 1);
  }

  /** @internal */
  #resolveTarget(index: number): number | null {
    const count = this.#slideCount || this.#slides().length;
    if (count <= 0 || !Number.isFinite(index)) {
      return null;
    }
    if (this.loop) {
      return ((Math.trunc(index) % count) + count) % count;
    }
    if (index < 0 || index > count - 1) {
      return null;
    }
    return Math.trunc(index);
  }

  /** @internal */
  #goTo(index: number, source: DsCarouselSlideChangeSource): void {
    const target = this.#resolveTarget(index);
    if (target === null) {
      return;
    }
    const previous = this.#clampIndex(this.activeIndex);
    if (target === previous) {
      return;
    }
    this.#changeSource = source;
    this.activeIndex = target;
  }

  /** @internal */
  #prefersReducedMotion(): boolean {
    const view = this.ownerDocument.defaultView;
    return Boolean(view?.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /** @internal */
  #isRtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  /** @internal */
  #scrollToActive(instant: boolean): void {
    const track = this.#track ?? this.#queryTrack();
    const slide = this.#slides()[this.#clampIndex(this.activeIndex)];
    if (!track || !slide) {
      return;
    }
    this.#programmaticScroll = true;
    const left = this.#scrollLeftForSlide(track, slide);
    const behavior = instant || this.#prefersReducedMotion() ? 'auto' : 'smooth';
    track.scrollTo({ left, behavior });
    if (this.#programmaticTimer !== null) {
      clearTimeout(this.#programmaticTimer);
    }
    this.#programmaticTimer = setTimeout(() => {
      this.#programmaticScroll = false;
      this.#programmaticTimer = null;
    }, behavior === 'auto' ? 50 : 400);
  }

  /** @internal */
  #scrollLeftForSlide(track: HTMLElement, slide: HTMLElement): number {
    const trackRect = track.getBoundingClientRect();
    const slideRect = slide.getBoundingClientRect();
    if (this.#isRtl()) {
      return track.scrollLeft + (slideRect.right - trackRect.right);
    }
    return track.scrollLeft + (slideRect.left - trackRect.left);
  }

  /** @internal */
  #indexFromScroll(): number {
    const track = this.#track ?? this.#queryTrack();
    const slides = this.#slides();
    if (!track || slides.length === 0) {
      return 0;
    }
    const trackRect = track.getBoundingClientRect();
    const rtl = this.#isRtl();
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    slides.forEach((slide, index) => {
      const rect = slide.getBoundingClientRect();
      const distance = rtl
        ? Math.abs(rect.right - trackRect.right)
        : Math.abs(rect.left - trackRect.left);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });
    return bestIndex;
  }

  /** @internal */
  #syncLiveMessage(): void {
    const count = this.#slideCount;
    if (count <= 0) {
      this.#liveMessage = '';
      return;
    }
    this.#liveMessage = `Slide ${this.#clampIndex(this.activeIndex) + 1} of ${count}`;
  }

  /** @internal */
  #canAssignGroupRole(slide: HTMLElement): boolean {
    const tag = slide.localName;
    return tag === 'div' || tag === 'span';
  }

  /** @internal */
  #applySlideSemantics(slide: HTMLElement, index: number, total: number): void {
    if (
      this.#canAssignGroupRole(slide) &&
      (!slide.hasAttribute('role') || slide.hasAttribute(SLIDE_ROLE_ATTR))
    ) {
      slide.setAttribute('role', 'group');
      slide.setAttribute(SLIDE_ROLE_ATTR, '');
    }
    if (!slide.hasAttribute('aria-roledescription') || slide.hasAttribute(SLIDE_ROLEDESC_ATTR)) {
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute(SLIDE_ROLEDESC_ATTR, '');
    }
    if (!slide.hasAttribute('aria-label') || slide.hasAttribute(SLIDE_LABEL_ATTR)) {
      slide.setAttribute('aria-label', `${index + 1} of ${total}`);
      slide.setAttribute(SLIDE_LABEL_ATTR, '');
    }
  }

  /** @internal */
  #clearSlideSemantics(slide: HTMLElement): void {
    if (slide.hasAttribute(SLIDE_ROLE_ATTR)) {
      slide.removeAttribute('role');
      slide.removeAttribute(SLIDE_ROLE_ATTR);
    }
    if (slide.hasAttribute(SLIDE_ROLEDESC_ATTR)) {
      slide.removeAttribute('aria-roledescription');
      slide.removeAttribute(SLIDE_ROLEDESC_ATTR);
    }
    if (slide.hasAttribute(SLIDE_LABEL_ATTR)) {
      slide.removeAttribute('aria-label');
      slide.removeAttribute(SLIDE_LABEL_ATTR);
    }
  }

  /** @internal */
  #clearManagedSlides(): void {
    for (const slide of this.#managedSlides) {
      this.#clearSlideSemantics(slide);
    }
    this.#managedSlides = [];
  }

  /** @internal */
  #syncSlides(): void {
    const slides = this.#slides();
    const slideSet = new Set(slides);
    for (const previous of this.#managedSlides) {
      if (!slideSet.has(previous)) {
        this.#clearSlideSemantics(previous);
      }
    }
    slides.forEach((slide, index) => {
      this.#applySlideSemantics(slide, index, slides.length);
    });
    const countChanged = this.#slideCount !== slides.length || !this.#slidesReady;
    this.#managedSlides = slides;
    this.#slideCount = slides.length;
    this.#slidesReady = true;
    if (countChanged) {
      this.requestUpdate();
    }
    const clamped = this.#clampIndex(this.activeIndex);
    if (this.activeIndex !== clamped) {
      this.#changeSource = 'api';
      this.activeIndex = clamped;
    }
  }

  /** @internal */
  #attachBrowserSync(): void {
    const track = this.#queryTrack();
    if (this.#track === track && track !== null) {
      return;
    }
    this.#track?.removeEventListener('scroll', this.#onScroll);
    this.#track?.removeEventListener('scrollend', this.#onScrollEnd);
    this.#track = track;
    this.#track?.addEventListener('scroll', this.#onScroll, { passive: true });
    this.#track?.addEventListener('scrollend', this.#onScrollEnd);
  }

  /** @internal */
  #teardownBrowserSync(): void {
    this.#track?.removeEventListener('scroll', this.#onScroll);
    this.#track?.removeEventListener('scrollend', this.#onScrollEnd);
    this.#track = null;
    if (this.#scrollTimer !== null) {
      clearTimeout(this.#scrollTimer);
      this.#scrollTimer = null;
    }
    if (this.#programmaticTimer !== null) {
      clearTimeout(this.#programmaticTimer);
      this.#programmaticTimer = null;
    }
    this.#programmaticScroll = false;
  }

  /** @internal */
  #isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.localName;
    if (tag === 'input' || tag === 'textarea' || tag === 'select') {
      return true;
    }
    return target.isContentEditable;
  }

  /** @internal */
  #pathHasEditableTarget(event: KeyboardEvent): boolean {
    for (const node of event.composedPath()) {
      if (node === this) {
        break;
      }
      if (this.#isEditableTarget(node)) {
        return true;
      }
    }
    return this.#isEditableTarget(event.target);
  }

  /** @internal */
  #onSlotChange = (): void => {
    this.#syncSlides();
    this.#scrollToActive(true);
  };

  /** @internal */
  #onIndicatorClick = (event: MouseEvent): void => {
    const button = event.currentTarget;
    if (!(button instanceof HTMLButtonElement)) {
      return;
    }
    const index = Number(button.dataset.index);
    if (Number.isInteger(index)) {
      this.#goTo(index, 'indicator');
    }
  };

  /** @internal */
  #onPrevClick = (): void => {
    this.#goTo(this.#clampIndex(this.activeIndex) - 1, 'prev');
  };

  /** @internal */
  #onNextClick = (): void => {
    this.#goTo(this.#clampIndex(this.activeIndex) + 1, 'next');
  };

  /** @internal */
  #onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (this.#pathHasEditableTarget(event)) {
      return;
    }

    const rtl = this.#isRtl();
    let handled = false;
    if (event.key === 'ArrowLeft') {
      this.#goTo(this.#clampIndex(this.activeIndex) + (rtl ? 1 : -1), 'keyboard');
      handled = true;
    } else if (event.key === 'ArrowRight') {
      this.#goTo(this.#clampIndex(this.activeIndex) + (rtl ? -1 : 1), 'keyboard');
      handled = true;
    } else if (event.key === 'Home') {
      this.#goTo(0, 'keyboard');
      handled = true;
    } else if (event.key === 'End') {
      this.#goTo((this.#slideCount || this.#slides().length) - 1, 'keyboard');
      handled = true;
    }

    if (handled) {
      event.preventDefault();
    }
  };

  /** @internal */
  #onScroll = (): void => {
    if (this.#programmaticScroll) {
      return;
    }
    if (this.#scrollTimer !== null) {
      clearTimeout(this.#scrollTimer);
    }
    this.#scrollTimer = setTimeout(() => {
      this.#scrollTimer = null;
      this.#syncFromScroll();
    }, 80);
  };

  /** @internal */
  #onScrollEnd = (): void => {
    this.#programmaticScroll = false;
    if (this.#programmaticTimer !== null) {
      clearTimeout(this.#programmaticTimer);
      this.#programmaticTimer = null;
    }
    if (!this.#programmaticScroll) {
      this.#syncFromScroll();
    }
  };

  /** @internal */
  #syncFromScroll(): void {
    if (this.#programmaticScroll) {
      return;
    }
    const index = this.#indexFromScroll();
    if (index === this.#clampIndex(this.activeIndex)) {
      return;
    }
    this.#changeSource = 'scroll';
    this.activeIndex = index;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ds-carousel': DsCarousel;
  }

  interface HTMLElementEventMap {
    'ds-slide-change': CustomEvent<DsCarouselSlideChangeEventDetail>;
  }
}
