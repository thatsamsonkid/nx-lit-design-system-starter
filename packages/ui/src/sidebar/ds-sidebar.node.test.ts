import { describe, expect, test } from 'vitest';
import { DsSidebar } from './ds-sidebar.js';

describe('ds-sidebar SSR import safety', () => {
  test('class module exports DsSidebar', async () => {
    const module = await import('./ds-sidebar.js');
    expect(module.DsSidebar).toBeTypeOf('function');
  });

  test('constructs under the SSR DOM shim without throwing', () => {
    expect(() => new DsSidebar()).not.toThrow();
  });
});
