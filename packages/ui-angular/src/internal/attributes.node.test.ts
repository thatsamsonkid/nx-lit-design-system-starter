import { describe, expect, test } from 'vitest';

import {
  errorMessageFromErrors,
  htmlPatternFromSignal,
  optionalBooleanAttribute,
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
    expect(htmlPatternFromSignal([/abc/, /def/])).toBe('(?:abc)|(?:def)');
  });
});
