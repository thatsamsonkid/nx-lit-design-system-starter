let nextId = 0;

/**
 * SSR-safe monotonic ID generator for associating labels and descriptions
 * inside a single shadow root. Does not use `crypto.randomUUID()` or DOM
 * globals, so constructors can call it during server rendering.
 */
export function createId(prefix = 'ds'): string {
  nextId += 1;
  return `${prefix}-${nextId}`;
}
