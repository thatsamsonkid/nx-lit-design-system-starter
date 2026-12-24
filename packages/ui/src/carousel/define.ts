import { DsCarousel } from './ds-carousel.js';

export {
  DsCarousel,
  type DsCarouselSlideChangeEventDetail,
  type DsCarouselSlideChangeSource,
} from './ds-carousel.js';

if (typeof customElements !== 'undefined' && !customElements.get('ds-carousel')) {
  customElements.define('ds-carousel', DsCarousel);
}
