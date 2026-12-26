import { html } from 'lit';
import { render } from 'vitest-browser-lit';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, test } from 'vitest';
import axe from 'axe-core';
import { DsCarousel, type DsCarouselSlideChangeEventDetail } from './ds-carousel.js';

async function mount(template: ReturnType<typeof html>) {
  render(template);
  const element = document.querySelector('ds-carousel');
  if (!(element instanceof HTMLElement)) {
    throw new Error('ds-carousel did not render');
  }
  await (element as DsCarousel).updateComplete;
  await waitForSlides(element as DsCarousel);
  return element as DsCarousel;
}

async function waitForSlides(element: DsCarousel): Promise<void> {
  await element.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  await element.updateComplete;
}

function region(element: DsCarousel): HTMLElement {
  const node = element.shadowRoot?.querySelector('[part="region"]');
  if (!(node instanceof HTMLElement)) {
    throw new Error('carousel region missing');
  }
  return node;
}

function track(element: DsCarousel): HTMLElement {
  const node = element.shadowRoot?.querySelector('[part="track"]');
  if (!(node instanceof HTMLElement)) {
    throw new Error('carousel track missing');
  }
  return node;
}

function prevButton(element: DsCarousel): HTMLButtonElement {
  const button = element.shadowRoot?.querySelector('[part="prev-button"]');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('previous button missing');
  }
  return button;
}

function nextButton(element: DsCarousel): HTMLButtonElement {
  const button = element.shadowRoot?.querySelector('[part="next-button"]');
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('next button missing');
  }
  return button;
}

function indicators(element: DsCarousel): HTMLButtonElement[] {
  return Array.from(element.shadowRoot?.querySelectorAll('[part="indicator"]') ?? []).filter(
    (node): node is HTMLButtonElement => node instanceof HTMLButtonElement,
  );
}

function liveRegion(element: DsCarousel): HTMLElement {
  const node = element.shadowRoot?.querySelector('[aria-live="polite"]');
  if (!(node instanceof HTMLElement)) {
    throw new Error('live region missing');
  }
  return node;
}

function slides(element: DsCarousel): HTMLElement[] {
  return Array.from(element.children).filter((node): node is HTMLElement => node instanceof HTMLElement);
}

function collectEvents(element: DsCarousel): DsCarouselSlideChangeEventDetail[] {
  const details: DsCarouselSlideChangeEventDetail[] = [];
  element.addEventListener('ds-slide-change', (event) => {
    details.push((event as CustomEvent<DsCarouselSlideChangeEventDetail>).detail);
  });
  return details;
}

async function waitForScrollSettle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 450));
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.style.background = 'var(--ds-color-bg)';
  document.body.style.color = 'var(--ds-color-fg)';
}

const fourSlides = html`
  <ds-carousel label="Featured">
    <div>Slide A</div>
    <div>Slide B</div>
    <div>Slide C</div>
    <div>Slide D</div>
  </ds-carousel>
`;

describe('ds-carousel', () => {
  test('exposes carousel region semantics and slotted slide labels', async () => {
    const element = await mount(fourSlides);
    const landmark = region(element);
    expect(landmark.getAttribute('role')).toBe('region');
    expect(landmark.getAttribute('aria-roledescription')).toBe('carousel');
    expect(landmark.getAttribute('aria-label')).toBe('Featured');

    const items = slides(element);
    expect(items).toHaveLength(4);
    items.forEach((slide, index) => {
      expect(slide.getAttribute('role')).toBe('group');
      expect(slide.getAttribute('aria-roledescription')).toBe('slide');
      expect(slide.getAttribute('aria-label')).toBe(`${index + 1} of 4`);
    });
    await expect.element(page.getByRole('region', { name: 'Featured' })).toBeVisible();
  });

  test('preserves author-provided slide role, roledescription, and label', async () => {
    const element = await mount(html`
      <ds-carousel>
        <div role="article" aria-roledescription="card" aria-label="Custom card">One</div>
        <div>Two</div>
      </ds-carousel>
    `);
    const [first, second] = slides(element);
    expect(first?.getAttribute('role')).toBe('article');
    expect(first?.getAttribute('aria-roledescription')).toBe('card');
    expect(first?.getAttribute('aria-label')).toBe('Custom card');
    expect(second?.getAttribute('role')).toBe('group');
    expect(second?.getAttribute('aria-label')).toBe('2 of 2');
  });

  test('falls back to the Carousel label when blank', async () => {
    const element = await mount(html`
      <ds-carousel label="   ">
        <div>Only</div>
      </ds-carousel>
    `);
    expect(region(element).getAttribute('aria-label')).toBe('Carousel');
  });

  test('moves with previous and next buttons and fires ds-slide-change', async () => {
    const element = await mount(fourSlides);
    const events = collectEvents(element);

    expect(prevButton(element).disabled).toBe(true);
    expect(nextButton(element).disabled).toBe(false);

    nextButton(element).click();
    await element.updateComplete;
    expect(element.activeIndex).toBe(1);
    expect(element.getAttribute('active-index')).toBe('1');
    expect(events).toEqual([{ index: 1, previousIndex: 0, source: 'next' }]);
    expect(liveRegion(element).textContent).toBe('Slide 2 of 4');

    prevButton(element).click();
    await element.updateComplete;
    expect(element.activeIndex).toBe(0);
    expect(events.at(-1)).toEqual({ index: 0, previousIndex: 1, source: 'prev' });
  });

  test('disables boundary buttons unless loop is set', async () => {
    const bounded = await mount(fourSlides);
    bounded.activeIndex = 3;
    await bounded.updateComplete;
    expect(nextButton(bounded).disabled).toBe(true);
    expect(prevButton(bounded).disabled).toBe(false);

    render(html`
      <ds-carousel loop label="Looping">
        <div>One</div>
        <div>Two</div>
        <div>Three</div>
      </ds-carousel>
    `);
    const looping = document.querySelector('ds-carousel[loop]') as DsCarousel;
    await looping.updateComplete;
    await waitForSlides(looping);
    expect(prevButton(looping).disabled).toBe(false);
    expect(nextButton(looping).disabled).toBe(false);

    looping.activeIndex = 2;
    await looping.updateComplete;
    const events = collectEvents(looping);
    nextButton(looping).click();
    await looping.updateComplete;
    expect(looping.activeIndex).toBe(0);
    expect(events).toEqual([{ index: 0, previousIndex: 2, source: 'next' }]);
  });

  test('selects a slide from indicator clicks', async () => {
    const element = await mount(fourSlides);
    const events = collectEvents(element);
    const dots = indicators(element);
    expect(dots).toHaveLength(4);
    expect(dots[0]?.getAttribute('aria-current')).toBe('true');

    dots[2]?.click();
    await element.updateComplete;
    expect(element.activeIndex).toBe(2);
    expect(indicators(element)[2]?.getAttribute('aria-current')).toBe('true');
    expect(events).toEqual([{ index: 2, previousIndex: 0, source: 'indicator' }]);
  });

  test('shows an optional counter and hides controls or indicators from attributes', async () => {
    const counted = await mount(html`
      <ds-carousel show-counter>
        <div>One</div>
        <div>Two</div>
        <div>Three</div>
        <div>Four</div>
      </ds-carousel>
    `);
    expect(counted.shadowRoot?.querySelector('[part="counter"]')?.textContent?.trim()).toBe('1 / 4');
    counted.goTo(1);
    await counted.updateComplete;
    expect(counted.shadowRoot?.querySelector('[part="counter"]')?.textContent?.trim()).toBe('2 / 4');

    render(html`
      <ds-carousel show-controls="false" show-indicators="false" label="Minimal">
        <div>One</div>
        <div>Two</div>
      </ds-carousel>
    `);
    const minimal = document.querySelector('ds-carousel[label="Minimal"]') as DsCarousel;
    await minimal.updateComplete;
    expect(minimal.showControls).toBe(false);
    expect(minimal.showIndicators).toBe(false);
    expect(prevButton(minimal).hidden).toBe(true);
    expect(nextButton(minimal).hidden).toBe(true);
    expect(minimal.shadowRoot?.querySelector('[part="indicators"]')?.hasAttribute('hidden')).toBe(
      true,
    );
  });

  test('navigates with ArrowLeft, ArrowRight, Home, and End', async () => {
    const element = await mount(fourSlides);
    const events = collectEvents(element);
    const scroller = track(element);
    scroller.focus();

    await userEvent.keyboard('{ArrowRight}');
    await element.updateComplete;
    expect(element.activeIndex).toBe(1);
    expect(events.at(-1)?.source).toBe('keyboard');

    await userEvent.keyboard('{End}');
    await element.updateComplete;
    expect(element.activeIndex).toBe(3);

    await userEvent.keyboard('{Home}');
    await element.updateComplete;
    expect(element.activeIndex).toBe(0);

    await userEvent.keyboard('{ArrowLeft}');
    await element.updateComplete;
    expect(element.activeIndex).toBe(0);
  });

  test('does not hijack arrow keys inside a slotted input', async () => {
    const element = await mount(html`
      <ds-carousel>
        <div>
          <input id="carousel-slide-input" value="hello" />
        </div>
        <div>Second</div>
      </ds-carousel>
    `);
    const input = element.querySelector('#carousel-slide-input');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('slotted input missing');
    }
    input.focus();
    input.setSelectionRange(5, 5);
    await userEvent.keyboard('{ArrowLeft}');
    await element.updateComplete;
    expect(element.activeIndex).toBe(0);
    expect(input.selectionStart).toBe(4);
  });

  test('snaps the active slide to the track start inside a padded positioned wrapper', async () => {
    const element = await mount(html`
      <div style="position: relative; padding-left: 120px;">
        <ds-carousel label="Padded">
          <div>Slide A</div>
          <div>Slide B</div>
          <div>Slide C</div>
        </ds-carousel>
      </div>
    `);
    const scroller = track(element);

    const expectAligned = (index: number) => {
      const slide = slides(element)[index];
      if (!slide) {
        throw new Error(`missing slide ${index}`);
      }
      expect(Math.abs(slide.getBoundingClientRect().left - scroller.getBoundingClientRect().left)).toBeLessThanOrEqual(
        2,
      );
    };

    nextButton(element).click();
    await element.updateComplete;
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(1);
    expectAligned(1);

    prevButton(element).click();
    await element.updateComplete;
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(0);
    expectAligned(0);
  });

  test('advances to the inline-start edge in RTL with buttons and keyboard', async () => {
    const element = await mount(html`
      <ds-carousel label="RTL" dir="rtl" style="direction: rtl;">
        <div>Slide A</div>
        <div>Slide B</div>
        <div>Slide C</div>
      </ds-carousel>
    `);
    const scroller = track(element);
    expect(getComputedStyle(element).direction).toBe('rtl');

    const expectRtlAligned = (index: number) => {
      const slide = slides(element)[index];
      if (!slide) {
        throw new Error(`missing slide ${index}`);
      }
      expect(
        Math.abs(slide.getBoundingClientRect().right - scroller.getBoundingClientRect().right),
      ).toBeLessThanOrEqual(2);
    };

    nextButton(element).click();
    await element.updateComplete;
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(1);
    expectRtlAligned(1);

    prevButton(element).click();
    await element.updateComplete;
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(0);
    expectRtlAligned(0);

    scroller.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await element.updateComplete;
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(1);
    expectRtlAligned(1);

    await userEvent.keyboard('{ArrowRight}');
    await element.updateComplete;
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(0);
    expectRtlAligned(0);
  });

  test('does not hijack keys inside a slotted custom element shadow input', async () => {
    const element = await mount(html`
      <ds-carousel>
        <div>
          <ds-text-input id="carousel-shadow-input" label="Name" value="hello"></ds-text-input>
        </div>
        <div>Second</div>
        <div>Third</div>
      </ds-carousel>
    `);
    const field = element.querySelector('#carousel-shadow-input');
    if (!(field instanceof HTMLElement)) {
      throw new Error('slotted ds-text-input missing');
    }
    await (field as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;
    const input = field.shadowRoot?.querySelector('input');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('shadow input missing');
    }
    input.focus();
    input.setSelectionRange(5, 5);

    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      input.dispatchEvent(event);
      await element.updateComplete;
      expect(event.defaultPrevented).toBe(false);
      expect(element.activeIndex).toBe(0);
    }

    await userEvent.keyboard('{ArrowLeft}');
    await element.updateComplete;
    expect(element.activeIndex).toBe(0);
    expect(input.selectionStart).toBe(4);
  });

  test('recomputes slide semantics after dynamic add and remove', async () => {
    const element = await mount(html`
      <ds-carousel>
        <div>One</div>
        <div>Two</div>
      </ds-carousel>
    `);
    expect(slides(element)[1]?.getAttribute('aria-label')).toBe('2 of 2');

    const added = document.createElement('div');
    added.textContent = 'Three';
    element.append(added);
    await waitForSlides(element);
    expect(slides(element)).toHaveLength(3);
    expect(slides(element)[2]?.getAttribute('aria-label')).toBe('3 of 3');
    expect(indicators(element)).toHaveLength(3);

    slides(element)[0]?.remove();
    await waitForSlides(element);
    expect(slides(element)).toHaveLength(2);
    expect(slides(element)[0]?.getAttribute('aria-label')).toBe('1 of 2');
    expect(indicators(element)).toHaveLength(2);
  });

  test('handles 0-slide and 1-slide edge cases without NaN', async () => {
    const empty = await mount(html`<ds-carousel show-counter label="Empty"></ds-carousel>`);
    expect(empty.activeIndex).toBe(0);
    expect(prevButton(empty).disabled).toBe(true);
    expect(nextButton(empty).disabled).toBe(true);
    expect(empty.shadowRoot?.querySelector('[part="counter"]')?.textContent?.trim()).toBe('0 / 0');
    empty.next();
    empty.prev();
    empty.goTo(3);
    await empty.updateComplete;
    expect(empty.activeIndex).toBe(0);

    render(html`
      <ds-carousel show-counter label="Single">
        <div>Only slide</div>
      </ds-carousel>
    `);
    const single = document.querySelector('ds-carousel[label="Single"]') as DsCarousel;
    await single.updateComplete;
    await waitForSlides(single);
    expect(prevButton(single).disabled).toBe(true);
    expect(nextButton(single).disabled).toBe(true);
    expect(single.shadowRoot?.querySelector('[part="counter"]')?.textContent?.trim()).toBe('1 / 1');
    expect(Number.isNaN(single.activeIndex)).toBe(false);
  });

  test('updates activeIndex from manual scroll and fires source scroll', async () => {
    const element = await mount(fourSlides);
    const events = collectEvents(element);
    const scroller = track(element);
    const width = scroller.clientWidth;
    expect(width).toBeGreaterThan(0);

    scroller.scrollTo({ left: width, behavior: 'auto' });
    await waitForScrollSettle();
    await element.updateComplete;
    expect(element.activeIndex).toBe(1);
    expect(events.some((detail) => detail.source === 'scroll' && detail.index === 1)).toBe(true);
  });

  test('does not fire a second scroll event after programmatic next', async () => {
    const element = await mount(fourSlides);
    const events = collectEvents(element);
    nextButton(element).click();
    await element.updateComplete;
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(1);
    expect(events).toEqual([{ index: 1, previousIndex: 0, source: 'next' }]);
  });

  test('clamps out-of-range activeIndex values', async () => {
    const element = await mount(fourSlides);
    element.activeIndex = 99;
    await element.updateComplete;
    expect(element.activeIndex).toBe(3);

    element.activeIndex = -4;
    await element.updateComplete;
    expect(element.activeIndex).toBe(0);
  });

  test('uses public next, prev, and goTo methods', async () => {
    const element = await mount(fourSlides);
    const events = collectEvents(element);
    element.next();
    await element.updateComplete;
    element.goTo(3);
    await element.updateComplete;
    element.prev();
    await element.updateComplete;
    expect(element.activeIndex).toBe(2);
    expect(events.map((detail) => detail.source)).toEqual(['api', 'api', 'api']);
  });

  test('includes reduced-motion, focus-visible, and forced-colors styling', async () => {
    const element = await mount(fourSlides);
    const cssText = Array.from(element.shadowRoot?.adoptedStyleSheets ?? [])
      .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
      .join('\n');
    const styles =
      cssText ||
      Array.from(element.shadowRoot?.querySelectorAll('style') ?? [])
        .map((style) => style.textContent ?? '')
        .join('\n');
    expect(styles).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(styles).toMatch(/:focus-visible/);
    expect(styles).toMatch(/--ds-color-focus/);
    expect(styles).toMatch(/forced-colors:\s*active/);
    expect(styles).toMatch(/scroll-snap-type:\s*x mandatory/);
  });

  test('respects prefers-reduced-motion when changing slides', async () => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const element = await mount(fourSlides);
    const scroller = track(element);
    nextButton(element).click();
    await element.updateComplete;
    if (media.matches) {
      expect(getComputedStyle(scroller).scrollBehavior).toBe('auto');
    }
    await waitForScrollSettle();
    expect(element.activeIndex).toBe(1);
  });

  test('constructs without throwing', () => {
    expect(() => new DsCarousel()).not.toThrow();
  });

  test('restores slide semantics and scroll tracking after disconnect and reconnect', async () => {
    const element = await mount(fourSlides);
    const parent = element.parentElement;
    if (!parent) {
      throw new Error('carousel parent missing');
    }

    element.remove();
    const slides = Array.from(element.children);
    expect(slides[0]?.getAttribute('aria-roledescription')).toBeNull();

    parent.appendChild(element);
    await element.updateComplete;
    expect(slides[0]?.getAttribute('aria-roledescription')).toBe('slide');
    expect(slides[0]?.getAttribute('aria-label')).toBe('1 of 4');

    const scroller = track(element);
    await waitForScrollSettle();
    scroller.scrollTo({ left: scroller.clientWidth * 2, behavior: 'instant' });
    await waitForScrollSettle();
    await element.updateComplete;
    expect(element.activeIndex).toBe(2);
  });

  test('has no axe-core violations in light and dark themes', async () => {
    const element = await mount(html`
      <ds-carousel show-counter label="Featured">
        <div>Slide A</div>
        <div>Slide B</div>
        <div>Slide C</div>
      </ds-carousel>
    `);

    applyTheme('light');
    expect((await axe.run(element)).violations).toEqual([]);

    applyTheme('dark');
    await element.updateComplete;
    expect((await axe.run(element)).violations).toEqual([]);
    applyTheme('light');
  });
});
