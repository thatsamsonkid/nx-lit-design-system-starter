import '@angular/compiler';
import { renderApplication } from '@angular/platform-server';
import { describe, expect, test } from 'vitest';

import bootstrap from './main.server';

describe('Angular SSR', () => {
  test('renderApplication succeeds without custom element upgrade', async () => {
    expect(typeof customElements).toBe('undefined');
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');

    const html = await renderApplication(bootstrap, {
      document: '<app-root></app-root>',
      url: 'http://localhost/',
      allowedHosts: ['localhost'],
    });

    expect(html).toContain('ds-text-input');
    expect(html).toContain('ds-checkbox');
    expect(html).toContain('<ds-switch');
    expect(html).toContain('<ds-radio-group');
    expect(html).toContain('<ds-radio');
    expect(html).toContain('<ds-select');
    expect(html).toContain('<ds-option');
    expect(html).toContain('Signal Forms');
    expect(html).toContain('Reactive Forms');
    expect(html).toContain('Template-Driven Forms');
  });
});
