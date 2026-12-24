import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';

import { ComponentDocLayout } from '../../component-doc-layout';

@Component({
  selector: 'docs-ds-carousel',
  imports: [ComponentDocLayout],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <docs-component-doc-layout tagName="ds-carousel">
      <div class="demo stack">
        <ds-carousel
          id="docs-demo-carousel"
          label="Featured"
          show-counter
          (ds-slide-change)="onChange($event)"
        >
          <div class="slide">
            <h3>Slide 1</h3>
            <p>Horizontally snapped slides with previous and next controls.</p>
          </div>
          <div class="slide">
            <h3>Slide 2</h3>
            <p>Keyboard users can move with ArrowLeft, ArrowRight, Home, and End.</p>
          </div>
          <div class="slide">
            <h3>Slide 3</h3>
            <p>Indicators jump to a slide. The live region announces the change.</p>
          </div>
        </ds-carousel>
        <ds-carousel loop label="Looping">
          <div class="slide">Looping first</div>
          <div class="slide">Looping second</div>
        </ds-carousel>
        <ds-carousel show-controls="false" show-indicators="false" label="Swipe only">
          <div class="slide">Swipe or scroll to move.</div>
          <div class="slide">Controls and indicators are hidden.</div>
        </ds-carousel>
      </div>
      <pre id="docs-carousel-log" aria-live="polite">{{ changeLog }}</pre>
    </docs-component-doc-layout>
  `,
  styles: `
    .slide {
      min-height: 8rem;
      padding: var(--ds-space-4);
      background: var(--ds-color-bg);
    }

    .slide h3,
    .slide p {
      margin: 0;
    }

    .slide p {
      margin-top: var(--ds-space-2);
    }
  `,
})
export default class DsCarouselPage {
  protected changeLog = 'No events yet.';

  protected onChange(event: Event): void {
    const detail = (event as CustomEvent<{ index: number; previousIndex: number; source: string }>)
      .detail;
    this.changeLog = `ds-slide-change index=${detail.index} previousIndex=${detail.previousIndex} source=${detail.source}`;
  }
}
