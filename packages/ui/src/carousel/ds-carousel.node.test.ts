import { describe, expect, test } from 'vitest';
import { DsCarousel } from './ds-carousel.js';

describe('ds-carousel SSR import safety', () => {
  test('class module exports DsCarousel', async () => {
    const module = await import('./ds-carousel.js');
    expect(module.DsCarousel).toBeTypeOf('function');
  });

  test('constructs under the SSR DOM shim without throwing', () => {
    expect(() => new DsCarousel()).not.toThrow();
  });

  test('class module does not register the custom element', async () => {
    const source = await import('node:fs').then((fs) =>
      fs.readFileSync(new URL('./ds-carousel.ts', import.meta.url), 'utf8'),
    );
    expect(source).not.toMatch(/customElements\.define/);
  });
});
