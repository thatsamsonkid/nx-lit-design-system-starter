import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

function collectJs(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJs(path));
      continue;
    }
    if (entry.name.endsWith('.js')) {
      files.push(path);
    }
  }
  return files;
}

describe('built @acme-ds/ui-angular output', () => {
  test('imports the public helpers without registering custom elements', async () => {
    const api = await import('@acme-ds/ui-angular');
    expect(api.isCustomElementsAvailable).toBeTypeOf('function');
    expect(api.canRegisterCustomElements).toBeTypeOf('function');
    expect(api.registerCustomElementsWhenBrowser).toBeTypeOf('function');
    expect(api.importDefineWhenBrowser).toBeTypeOf('function');
    expect(api.DsTextInputDirective).toBeTypeOf('function');
    expect(api.DsCarouselDirective).toBeTypeOf('function');
    expect(api.DsDataTableDirective).toBeTypeOf('function');
    expect(api.DsCheckboxDirective).toBeTypeOf('function');
    expect(api.DsSwitchDirective).toBeTypeOf('function');
    expect(api.DsRadioGroupDirective).toBeTypeOf('function');
    expect(api.DsRadioDirective).toBeTypeOf('function');
    expect(api.DsSelectDirective).toBeTypeOf('function');
    expect(api.DsOptionDirective).toBeTypeOf('function');
    expect(api.DsCounterDirective).toBeTypeOf('function');
    expect(api.DsDatePickerDirective).toBeTypeOf('function');
    expect(api.DsCalendarDirective).toBeTypeOf('function');
    expect(api.DsCalendarDayDirective).toBeTypeOf('function');
    expect(api.DsPaginationDirective).toBeTypeOf('function');
    expect(api.DsSidebarDirective).toBeTypeOf('function');
    expect(api.isCustomElementsAvailable()).toBe(false);
    expect(typeof customElements).toBe('undefined');
    expect(typeof window).toBe('undefined');
  });

  test('importing DsPaginationDirective does not register ds-pagination', async () => {
    const module = await import('./pagination/ds-pagination.directive.js');
    expect(module.DsPaginationDirective).toBeTypeOf('function');
    expect(typeof customElements).toBe('undefined');
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  test('importing DsCarouselDirective does not register ds-carousel', async () => {
    const module = await import('./carousel/ds-carousel.directive.js');
    expect(module.DsCarouselDirective).toBeTypeOf('function');
    expect(typeof customElements).toBe('undefined');
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  test('importing DsDataTableDirective does not register ds-data-table', async () => {
    const module = await import('./data-table/ds-data-table.directive.js');
    expect(module.DsDataTableDirective).toBeTypeOf('function');
    expect(typeof customElements).toBe('undefined');
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  test('importing DsSidebarDirective does not register ds-sidebar', async () => {
    const module = await import('./sidebar/ds-sidebar.directive.js');
    expect(module.DsSidebarDirective).toBeTypeOf('function');
    expect(typeof customElements).toBe('undefined');
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  test('importing calendar directives does not register ds-calendar', async () => {
    const calendar = await import('./calendar/ds-calendar.directive.js');
    const day = await import('./calendar/ds-calendar-day.directive.js');
    expect(calendar.DsCalendarDirective).toBeTypeOf('function');
    expect(day.DsCalendarDayDirective).toBeTypeOf('function');
    expect(typeof customElements).toBe('undefined');
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  test('built JavaScript keeps Angular, Lit, and @acme-ds/ui external', () => {
    const distJs = collectJs(join(packageRoot, 'dist'))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const indexDts = readFileSync(join(packageRoot, 'dist/index.d.ts'), 'utf8');

    expect(distJs).not.toMatch(/customElements\.define\(/);
    expect(distJs).not.toMatch(
      /from\s+['"]@acme-ds\/ui\/pagination\/define['"]/,
    );
    expect(distJs).not.toMatch(
      /import\(\s*['"]@acme-ds\/ui\/pagination\/define['"]\s*\)/,
    );
    expect(distJs).not.toMatch(
      /from\s+['"]@acme-ds\/ui\/calendar\/define['"]/,
    );
    expect(distJs).not.toMatch(
      /import\(\s*['"]@acme-ds\/ui\/calendar\/define['"]\s*\)/,
    );
    expect(distJs).not.toMatch(
      /from\s+['"]@acme-ds\/ui\/sidebar\/define['"]/,
    );
    expect(distJs).not.toMatch(
      /import\(\s*['"]@acme-ds\/ui\/sidebar\/define['"]\s*\)/,
    );
    expect(distJs).not.toMatch(
      /from\s+['"]@acme-ds\/ui\/carousel\/define['"]/,
    );
    expect(distJs).not.toMatch(
      /import\(\s*['"]@acme-ds\/ui\/carousel\/define['"]\s*\)/,
    );
    expect(distJs).not.toMatch(
      /from\s+['"]@acme-ds\/ui\/data-table\/define['"]/,
    );
    expect(distJs).not.toMatch(
      /import\(\s*['"]@acme-ds\/ui\/data-table\/define['"]\s*\)/,
    );
    expect(distJs).not.toMatch(/@tanstack\//);
    expect(distJs).toMatch(/from\s+['"]@angular\/common['"]/);
    expect(distJs).not.toMatch(/lit-html\/lit-html\.js/);
    expect(indexDts).toContain('isCustomElementsAvailable');
    expect(indexDts).toContain('importDefineWhenBrowser');
    expect(indexDts).toContain('FormValueControl');
    expect(indexDts).toContain('FormCheckboxControl');
    expect(indexDts).toContain('DsTextInputDirective');
    expect(indexDts).toContain('DsCarouselDirective');
    expect(indexDts).toContain('DsDataTableDirective');
    expect(indexDts).toContain('DsCheckboxDirective');
    expect(indexDts).toContain('DsSwitchDirective');
    expect(indexDts).toContain('DsRadioGroupDirective');
    expect(indexDts).toContain('DsRadioDirective');
    expect(indexDts).toContain('DsSelectDirective');
    expect(indexDts).toContain('DsOptionDirective');
    expect(indexDts).toContain('DsCounterDirective');
    expect(indexDts).toContain('DsDatePickerDirective');
    expect(indexDts).toContain('DsCalendarDirective');
    expect(indexDts).toContain('DsCalendarDayDirective');
    expect(indexDts).toContain('DsCalendarDayTemplateContext');
    expect(indexDts).toContain('DsPaginationDirective');
    expect(indexDts).toContain('DsSidebarDirective');
    expect(indexDts).not.toContain('optionalBooleanAttribute');
  });
});
