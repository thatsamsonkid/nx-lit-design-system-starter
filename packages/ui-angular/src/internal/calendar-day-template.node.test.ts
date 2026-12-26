import type { ApplicationRef, EmbeddedViewRef, TemplateRef } from '@angular/core';
import type { DsCalendarDayContext } from '@acme-ds/ui/calendar';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  CalendarDayTemplateAdapter,
  applyCalendarRenderDay,
  type CalendarRenderDayHost,
  type DsCalendarDayTemplateContext,
} from './calendar-day-template.js';

interface FakeNode {
  attributes: Record<string, string>;
  children: FakeNode[];
  setAttribute(name: string, value: string): void;
  appendChild(node: FakeNode): FakeNode;
  remove(): void;
}

function createFakeSpan(): FakeNode {
  const node: FakeNode = {
    attributes: {},
    children: [],
    setAttribute(name: string, value: string) {
      this.attributes[name] = value;
    },
    appendChild(child: FakeNode) {
      this.children.push(child);
      return child;
    },
    remove() {
      this.children.length = 0;
    },
  };
  return node;
}

function makeDayContext(
  overrides: Partial<DsCalendarDayContext> = {},
): DsCalendarDayContext {
  return {
    date: '2026-04-15',
    day: 15,
    month: 4,
    year: 2026,
    outsideMonth: false,
    today: false,
    selected: false,
    inRange: false,
    rangeStart: false,
    rangeEnd: false,
    rangePreview: false,
    disabled: false,
    disabledReason: undefined,
    ...overrides,
  };
}

describe('CalendarDayTemplateAdapter', () => {
  const originalDocument = globalThis.document;

  afterEach(() => {
    if (originalDocument === undefined) {
      Reflect.deleteProperty(globalThis, 'document');
    } else {
      globalThis.document = originalDocument;
    }
  });

  test('skips detectChanges when a cached day context has unchanged fields', () => {
    globalThis.document = {
      createElement: () => createFakeSpan(),
    } as unknown as Document;

    const views: Array<{
      context: DsCalendarDayTemplateContext;
      detectChanges: ReturnType<typeof vi.fn>;
      destroy: ReturnType<typeof vi.fn>;
    }> = [];

    const templateRef = {
      createEmbeddedView(context: DsCalendarDayTemplateContext) {
        const view = {
          context,
          rootNodes: [createFakeSpan()],
          detectChanges: vi.fn(),
          destroy: vi.fn(),
        };
        views.push(view);
        return view as unknown as EmbeddedViewRef<DsCalendarDayTemplateContext>;
      },
    } as unknown as TemplateRef<DsCalendarDayTemplateContext>;

    const applicationRef = {
      attachView: vi.fn(),
      detachView: vi.fn(),
    } as unknown as ApplicationRef;

    const adapter = new CalendarDayTemplateAdapter(templateRef, applicationRef);

    const firstNode = adapter.render(makeDayContext());
    expect(firstNode).not.toBeNull();
    expect(views).toHaveLength(1);
    expect(views[0]?.detectChanges).toHaveBeenCalledTimes(1);

    // Re-rendering with a fresh object holding identical fields skips CD.
    const sameNode = adapter.render(makeDayContext());
    expect(sameNode).toBe(firstNode);
    expect(views[0]?.detectChanges).toHaveBeenCalledTimes(1);

    // Changing any field updates $implicit and runs detectChanges once.
    const updatedContext = makeDayContext({ rangePreview: true });
    const updatedNode = adapter.render(updatedContext);
    expect(updatedNode).toBe(firstNode);
    expect(views[0]?.context.$implicit).toBe(updatedContext);
    expect(views[0]?.detectChanges).toHaveBeenCalledTimes(2);

    adapter.destroy();
    expect(adapter.viewCount).toBe(0);
    expect(views[0]?.destroy).toHaveBeenCalledTimes(1);
  });
});

describe('applyCalendarRenderDay', () => {
  test('skips redundant host property writes when renderDay is unchanged', () => {
    let writes = 0;
    let current: CalendarRenderDayHost['renderDay'];
    const host: CalendarRenderDayHost = {
      get renderDay() {
        return current;
      },
      set renderDay(value) {
        writes += 1;
        current = value;
      },
    };

    const explicit = () => 'explicit';
    const template = () => 'template';
    const binding = { wrote: false };

    applyCalendarRenderDay(host, explicit, template, binding);
    expect(current).toBe(explicit);
    expect(writes).toBe(1);

    applyCalendarRenderDay(host, explicit, template, binding);
    expect(writes).toBe(1);

    applyCalendarRenderDay(host, undefined, template, binding);
    expect(current).toBe(template);
    expect(writes).toBe(2);

    applyCalendarRenderDay(host, undefined, template, binding);
    expect(writes).toBe(2);

    applyCalendarRenderDay(host, undefined, undefined, binding);
    expect(current).toBeUndefined();
    expect(writes).toBe(3);

    applyCalendarRenderDay(host, undefined, undefined, binding);
    expect(writes).toBe(3);
  });
});
