import { describe, expect, test } from 'vitest';
import { DsCalendar } from './ds-calendar.js';

describe('ds-calendar SSR import safety', () => {
  test('class module exports DsCalendar', async () => {
    const module = await import('./ds-calendar.js');
    expect(module.DsCalendar).toBeTypeOf('function');
  });

  test('constructs under the SSR DOM shim without throwing', () => {
    expect(() => new DsCalendar()).not.toThrow();
  });
});
