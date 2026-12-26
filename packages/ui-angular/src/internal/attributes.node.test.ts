import { describe, expect, test } from 'vitest';

import {
  errorMessageFromErrors,
  htmlPatternFromSignal,
  optionalBooleanAttribute,
  optionalNumberAttribute,
  optionalPatternAttribute,
  syncHostProperty,
} from './attributes.js';

describe('optional form attribute helpers', () => {
  test('optionalBooleanAttribute leaves omitted values undefined', () => {
    expect(optionalBooleanAttribute(undefined)).toBeUndefined();
    expect(optionalBooleanAttribute(null)).toBeUndefined();
    expect(optionalBooleanAttribute('')).toBe(true);
    expect(optionalBooleanAttribute(false)).toBe(false);
    expect(optionalBooleanAttribute(true)).toBe(true);
  });

  test('errorMessageFromErrors maps Signal Forms errors without inventing unbound state', () => {
    expect(errorMessageFromErrors(undefined)).toBeUndefined();
    expect(errorMessageFromErrors([])).toBe('');
    expect(errorMessageFromErrors([{ kind: 'required' }])).toBe('required');
    expect(
      errorMessageFromErrors([{ kind: 'required', message: 'Enter a name' }]),
    ).toBe('Enter a name');
  });

  test('htmlPatternFromSignal converts RegExp arrays to a Lit pattern string', () => {
    expect(htmlPatternFromSignal(undefined)).toBeUndefined();
    expect(htmlPatternFromSignal([])).toBe('');
    expect(htmlPatternFromSignal([/^[A-Za-z]+$/])).toBe('^[A-Za-z]+$');
    expect(htmlPatternFromSignal([/abc/, /def/])).toBeUndefined();
  });

  test('optionalNumberAttribute coerces static min/max strings', () => {
    expect(optionalNumberAttribute(undefined)).toBeUndefined();
    expect(optionalNumberAttribute('2')).toBe(2);
    expect(optionalNumberAttribute(8)).toBe(8);
  });

  test('optionalPatternAttribute accepts HTML strings and Signal Forms arrays', () => {
    expect(optionalPatternAttribute(undefined)).toBeUndefined();
    expect(optionalPatternAttribute('[A-Z]+')?.[0]?.source).toBe('[A-Z]+');
    expect(optionalPatternAttribute([/abc/])?.[0]?.source).toBe('abc');
  });

  test('optionalPatternAttribute ignores invalid regex strings without throwing', () => {
    expect(() => optionalPatternAttribute('[')).not.toThrow();
    expect(optionalPatternAttribute('[')).toBeUndefined();
    expect(optionalPatternAttribute('(?<name>a)')?.[0]?.source).toBe(
      '(?<name>a)',
    );
  });

  test('syncHostProperty skips undefined and equal values', () => {
    let writes = 0;
    let label = 'Initial';
    const host = {
      get label() {
        return label;
      },
      set label(next: string) {
        writes += 1;
        label = next;
      },
    };

    syncHostProperty(host, 'label', undefined);
    syncHostProperty(host, 'label', 'Initial');
    expect(writes).toBe(0);

    syncHostProperty(host, 'label', 'Updated');
    expect(writes).toBe(1);
    expect(host.label).toBe('Updated');

    syncHostProperty(host, 'label', 'Updated');
    expect(writes).toBe(1);
  });
});
