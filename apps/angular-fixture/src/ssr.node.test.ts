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
    expect(html).toContain('ds-textarea');
    expect(html).toContain('ds-checkbox');
    expect(html).toContain('<ds-switch');
    expect(html).toContain('<ds-radio-group');
    expect(html).toContain('<ds-radio');
    expect(html).toContain('<ds-select');
    expect(html).toContain('<ds-option');
    expect(html).toContain('<ds-option-group');
    expect(html).toContain('data-testid="signal-toppings"');
    expect(html).toContain('<ds-counter');
    expect(html).toContain('<ds-date-picker');
    expect(html).toContain('<ds-calendar');
    expect(html).toContain('data-testid="template-calendar"');
    expect(html).toContain('data-testid="forwarded-date-picker"');
    expect(html).toContain('<ds-pagination');
    expect(html).toContain('data-testid="bound-pagination"');
    expect(html).toContain('data-testid="static-pagination"');
    expect(html).toContain('<ds-sidebar');
    expect(html).toContain('data-testid="bound-sidebar"');
    expect(html).toContain('data-testid="static-sidebar"');
    expect(html).toContain('<ds-carousel');
    expect(html).toContain('data-testid="bound-carousel"');
    expect(html).toContain('data-testid="static-carousel"');
    expect(html).toContain('data-testid="bound-slide-0"');
    expect(html).toContain('data-testid="static-slide-0"');
    expect(html).toContain('<ds-data-table');
    expect(html).toContain('data-testid="bound-data-table"');
    expect(html).toContain('data-testid="static-data-table"');
    expect(html).toContain('data-testid="empty-data-table"');
    expect(html).toContain('data-testid="loading-data-table"');
    expect(html).toContain('data-testid="filtered-data-table"');
    expect(html).toContain('data-testid="filtered-table-set-filter"');
    expect(html).toContain('data-testid="filtered-table-hide-hours"');
    expect(html).toContain('data-testid="bound-table-toolbar"');
    expect(html).toContain('data-testid="bound-table-caption"');
    expect(html).toContain('data-testid="empty-table-slot"');
    expect(html).toContain('data-testid="loading-table-slot"');
    expect(html).toContain('<ds-modal');
    expect(html).toContain('data-testid="bound-modal"');
    expect(html).toContain('data-testid="required-modal"');
    expect(html).toContain('data-testid="static-modal"');
    expect(html).toContain('<ds-drawer');
    expect(html).toContain('data-testid="bound-drawer"');
    expect(html).toContain('data-testid="required-drawer"');
    expect(html).toContain('data-testid="static-drawer"');
    expect(html).toContain('<ds-tabs');
    expect(html).toContain('data-testid="bound-tabs"');
    expect(html).toContain('data-testid="static-tabs"');
    expect(html).toContain('<ds-accordion-item');
    expect(html).toContain('data-testid="bound-accordion-item"');
    expect(html).toContain('data-testid="static-accordion-item"');
    expect(html).toContain('<ds-tooltip');
    expect(html).toContain('data-testid="bound-tooltip"');
    expect(html).toContain('data-testid="static-tooltip"');
    expect(html).not.toContain('NaN');
    expect(html).toContain('Signal Forms');
    expect(html).toContain('Reactive Forms');
    expect(html).toContain('Template-Driven Forms');
    expect(html).toContain('Checkbox indeterminate');
    expect(html).toContain('Signal Forms validation');
    expect(html).toContain('data-testid="validation-name"');
    expect(html).toContain('data-testid="two-way-indeterminate-checkbox"');
    expect(html).toContain('required');
    expect(html).toContain('error-message');
  });
});
