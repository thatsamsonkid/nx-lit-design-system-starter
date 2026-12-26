import type {
  ApplicationRef,
  EmbeddedViewRef,
  TemplateRef,
} from '@angular/core';
import type {
  DsCalendarDayContext,
  DsCalendarDayRenderResult,
} from '@acme-ds/ui/calendar';

/**
 * Typed context for `ng-template[dsCalendarDay]`. `let-day` binds
 * `$implicit` to the Lit `DsCalendarDayContext` for that cell.
 */
export interface DsCalendarDayTemplateContext {
  $implicit: DsCalendarDayContext;
}

interface CachedDayView {
  view: EmbeddedViewRef<DsCalendarDayTemplateContext>;
  host: HTMLElement;
}

function sameDayContext(
  left: DsCalendarDayContext,
  right: DsCalendarDayContext,
): boolean {
  return (
    left.date === right.date &&
    left.day === right.day &&
    left.month === right.month &&
    left.year === right.year &&
    left.outsideMonth === right.outsideMonth &&
    left.today === right.today &&
    left.selected === right.selected &&
    left.inRange === right.inRange &&
    left.rangeStart === right.rangeStart &&
    left.rangeEnd === right.rangeEnd &&
    left.rangePreview === right.rangePreview &&
    left.disabled === right.disabled &&
    left.disabledReason === right.disabledReason
  );
}

/**
 * Adapts an Angular `TemplateRef` into `<ds-calendar>` `renderDay`.
 *
 * Lit inserts a returned `Node` into Shadow DOM. A `DocumentFragment` would
 * detach its children on the first insert and render empty on reuse, so each
 * embedded view is wrapped in a persistent `<span>`. Views are keyed by ISO
 * date, reused across re-renders, and destroyed when a date leaves the
 * visible grid or the host directive is destroyed.
 */
export class CalendarDayTemplateAdapter {
  readonly #views = new Map<string, CachedDayView>();
  readonly #rendered = new Set<string>();
  #cleanupScheduled = false;
  #destroyed = false;

  constructor(
    private readonly templateRef: TemplateRef<DsCalendarDayTemplateContext>,
    private readonly applicationRef: ApplicationRef,
  ) {}

  get viewCount(): number {
    return this.#views.size;
  }

  render(context: DsCalendarDayContext): DsCalendarDayRenderResult {
    if (this.#destroyed || typeof document === 'undefined') {
      return null;
    }

    this.#rendered.add(context.date);
    this.#scheduleCleanup();

    const existing = this.#views.get(context.date);
    if (existing) {
      if (!sameDayContext(existing.view.context.$implicit, context)) {
        existing.view.context.$implicit = context;
        existing.view.detectChanges();
      }
      return existing.host;
    }

    const view = this.templateRef.createEmbeddedView({ $implicit: context });
    this.applicationRef.attachView(view);
    view.detectChanges();

    const host = document.createElement('span');
    host.setAttribute('data-ds-calendar-day', context.date);
    for (const node of view.rootNodes) {
      host.appendChild(node);
    }
    this.#views.set(context.date, { view, host });
    return host;
  }

  destroy(): void {
    this.#destroyed = true;
    for (const entry of this.#views.values()) {
      this.#destroyView(entry);
    }
    this.#views.clear();
    this.#rendered.clear();
  }

  #scheduleCleanup(): void {
    if (this.#cleanupScheduled) {
      return;
    }
    this.#cleanupScheduled = true;
    queueMicrotask(() => {
      this.#cleanupScheduled = false;
      if (this.#destroyed) {
        return;
      }
      for (const [date, entry] of this.#views) {
        if (!this.#rendered.has(date)) {
          this.#destroyView(entry);
          this.#views.delete(date);
        }
      }
      this.#rendered.clear();
    });
  }

  #destroyView(entry: CachedDayView): void {
    this.applicationRef.detachView(entry.view);
    entry.view.destroy();
    entry.host.remove();
  }
}

export interface CalendarRenderDayHost {
  renderDay:
    | ((context: DsCalendarDayContext) => DsCalendarDayRenderResult)
    | undefined;
}

export interface CalendarRenderDayBinding {
  wrote: boolean;
}

/**
 * Writes `renderDay` only when Angular owns the callback. An explicit
 * `[renderDay]` binding wins over `ng-template[dsCalendarDay]`. When neither
 * is present, the host property stays untouched so named day slots keep
 * working.
 */
export function applyCalendarRenderDay(
  element: CalendarRenderDayHost,
  explicit:
    | ((context: DsCalendarDayContext) => DsCalendarDayRenderResult)
    | undefined,
  templateRenderDay:
    | ((context: DsCalendarDayContext) => DsCalendarDayRenderResult)
    | undefined,
  binding: CalendarRenderDayBinding,
): void {
  if (explicit !== undefined) {
    if (element.renderDay !== explicit) {
      element.renderDay = explicit;
    }
    binding.wrote = true;
    return;
  }
  if (templateRenderDay) {
    if (element.renderDay !== templateRenderDay) {
      element.renderDay = templateRenderDay;
    }
    binding.wrote = true;
    return;
  }
  if (binding.wrote) {
    if (element.renderDay !== undefined) {
      element.renderDay = undefined;
    }
    binding.wrote = false;
  }
}
