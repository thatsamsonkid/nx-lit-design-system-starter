import { describe, expect, test } from 'vitest';

import {
  canRegisterCustomElements,
  isCustomElementsAvailable,
} from './platform.js';
import {
  importDefineWhenBrowser,
  registerCustomElementsWhenBrowser,
} from './register.js';

describe('SSR-safe registration helpers', () => {
  test('reports customElements as unavailable in the Node test runtime', () => {
    expect(isCustomElementsAvailable()).toBe(false);
    expect(canRegisterCustomElements()).toBe(false);
    expect(canRegisterCustomElements('server')).toBe(false);
    expect(canRegisterCustomElements('browser')).toBe(false);
  });

  test('does not run registration callbacks on the server', async () => {
    let registered = false;
    registerCustomElementsWhenBrowser(() => {
      registered = true;
    });
    await importDefineWhenBrowser(async () => {
      registered = true;
    });
    expect(registered).toBe(false);
  });
});
