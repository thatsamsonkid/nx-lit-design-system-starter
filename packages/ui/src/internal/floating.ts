export type DsFloatingPlacement = 'top' | 'bottom' | 'start' | 'end';

export interface FloatingRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface FloatingViewport {
  width: number;
  height: number;
}

export interface FloatingPosition {
  top: number;
  left: number;
  placement: DsFloatingPlacement;
}

const DEFAULT_GAP = 8;
const DEFAULT_PADDING = 8;

function oppositePlacement(placement: DsFloatingPlacement): DsFloatingPlacement {
  switch (placement) {
    case 'top':
      return 'bottom';
    case 'bottom':
      return 'top';
    case 'start':
      return 'end';
    default:
      return 'start';
  }
}

function fitsPlacement(
  placement: DsFloatingPlacement,
  anchor: FloatingRect,
  floating: FloatingRect,
  viewport: FloatingViewport,
  gap: number,
): boolean {
  switch (placement) {
    case 'top':
      return anchor.top - gap - floating.height >= 0;
    case 'bottom':
      return anchor.top + anchor.height + gap + floating.height <= viewport.height;
    case 'start':
      return anchor.left - gap - floating.width >= 0;
    default:
      return anchor.left + anchor.width + gap + floating.width <= viewport.width;
  }
}

function coordsFor(
  placement: DsFloatingPlacement,
  anchor: FloatingRect,
  floating: FloatingRect,
  gap: number,
): { top: number; left: number } {
  switch (placement) {
    case 'top':
      return {
        top: anchor.top - floating.height - gap,
        left: anchor.left + (anchor.width - floating.width) / 2,
      };
    case 'bottom':
      return {
        top: anchor.top + anchor.height + gap,
        left: anchor.left + (anchor.width - floating.width) / 2,
      };
    case 'start':
      return {
        top: anchor.top + (anchor.height - floating.height) / 2,
        left: anchor.left - floating.width - gap,
      };
    default:
      return {
        top: anchor.top + (anchor.height - floating.height) / 2,
        left: anchor.left + anchor.width + gap,
      };
  }
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

/**
 * Computes a viewport-clamped position for a floating surface.
 * Flips to the opposite side when the preferred placement overflows.
 */
export function computeFloatingPosition(
  anchor: FloatingRect,
  floating: FloatingRect,
  viewport: FloatingViewport,
  placement: DsFloatingPlacement,
  gap = DEFAULT_GAP,
  padding = DEFAULT_PADDING,
): FloatingPosition {
  const preferred = placement;
  const resolved = fitsPlacement(preferred, anchor, floating, viewport, gap)
    ? preferred
    : oppositePlacement(preferred);
  const coords = coordsFor(resolved, anchor, floating, gap);
  return {
    top: clamp(coords.top, padding, viewport.height - floating.height - padding),
    left: clamp(coords.left, padding, viewport.width - floating.width - padding),
    placement: resolved,
  };
}

/**
 * Reads the visual viewport from the element's browsing context.
 * Call only after the element is connected in a browser.
 */
export function readViewport(element: Element): FloatingViewport {
  const view = element.ownerDocument.defaultView;
  return {
    width: view?.innerWidth ?? 0,
    height: view?.innerHeight ?? 0,
  };
}

/**
 * Positions a floating element against an anchor using `getBoundingClientRect()`.
 * Intended to run only while the surface is open.
 */
export function positionFloatingElement(
  anchor: HTMLElement,
  floating: HTMLElement,
  placement: DsFloatingPlacement,
): FloatingPosition {
  const result = computeFloatingPosition(
    anchor.getBoundingClientRect(),
    floating.getBoundingClientRect(),
    readViewport(anchor),
    placement,
  );
  floating.style.top = `${result.top}px`;
  floating.style.left = `${result.left}px`;
  floating.style.right = 'auto';
  floating.style.bottom = 'auto';
  return result;
}

/**
 * Keeps a floating surface aligned while it is open.
 * Scroll and resize listeners are removed by `stop()`.
 */
export class FloatingSession {
  /** @internal */
  #anchor: HTMLElement | undefined;

  /** @internal */
  #floating: HTMLElement | undefined;

  /** @internal */
  #placement: DsFloatingPlacement = 'top';

  /** @internal */
  #onUpdate: ((position: FloatingPosition) => void) | undefined;

  /** @internal */
  #listening = false;

  /** @internal */
  #rafId: number | null = null;

  /** @internal */
  readonly #handleReposition = (): void => {
    this.#scheduleUpdate();
  };

  start(
    anchor: HTMLElement,
    floating: HTMLElement,
    placement: DsFloatingPlacement,
    onUpdate?: (position: FloatingPosition) => void,
  ): void {
    this.stop();
    this.#anchor = anchor;
    this.#floating = floating;
    this.#placement = placement;
    this.#onUpdate = onUpdate;
    this.#listen();
    this.update();
  }

  setPlacement(placement: DsFloatingPlacement): void {
    this.#placement = placement;
    this.update();
  }

  update(): void {
    this.#cancelScheduledUpdate();
    if (!this.#anchor || !this.#floating) {
      return;
    }
    const position = positionFloatingElement(this.#anchor, this.#floating, this.#placement);
    this.#onUpdate?.(position);
  }

  stop(): void {
    this.#cancelScheduledUpdate();
    this.#unlisten();
    this.#anchor = undefined;
    this.#floating = undefined;
    this.#onUpdate = undefined;
  }

  /** @internal */
  #scheduleUpdate(): void {
    if (this.#rafId !== null || !this.#anchor || !this.#floating) {
      return;
    }
    const view = this.#anchor.ownerDocument.defaultView;
    if (view && typeof view.requestAnimationFrame === 'function') {
      this.#rafId = view.requestAnimationFrame(() => {
        this.#rafId = null;
        this.update();
      });
      return;
    }
    this.update();
  }

  /** @internal */
  #cancelScheduledUpdate(): void {
    if (this.#rafId === null) {
      return;
    }
    const id = this.#rafId;
    this.#rafId = null;
    this.#anchor?.ownerDocument.defaultView?.cancelAnimationFrame(id);
  }

  /** @internal */
  #listen(): void {
    if (this.#listening || !this.#anchor) {
      return;
    }
    const owner = this.#anchor.ownerDocument;
    const view = owner.defaultView;
    owner.addEventListener('scroll', this.#handleReposition, { capture: true, passive: true });
    view?.addEventListener('resize', this.#handleReposition, { passive: true });
    this.#listening = true;
  }

  /** @internal */
  #unlisten(): void {
    if (!this.#listening || !this.#anchor) {
      this.#listening = false;
      return;
    }
    const owner = this.#anchor.ownerDocument;
    const view = owner.defaultView;
    owner.removeEventListener('scroll', this.#handleReposition, true);
    view?.removeEventListener('resize', this.#handleReposition);
    this.#listening = false;
  }
}
