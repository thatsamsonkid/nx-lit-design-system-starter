import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { DsDataTable } from './ds-data-table.js';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ds-data-table SSR import safety', () => {
  test('class module exports DsDataTable', async () => {
    const module = await import('./ds-data-table.js');
    expect(module.DsDataTable).toBeTypeOf('function');
  });

  test('constructs under the SSR DOM shim without throwing', () => {
    expect(() => new DsDataTable()).not.toThrow();
  });

  test('class module does not register the custom element', async () => {
    const source = await import('node:fs').then((fs) =>
      fs.readFileSync(new URL('./ds-data-table.ts', import.meta.url), 'utf8'),
    );
    expect(source).not.toMatch(/customElements\.define/);
    expect(source).not.toMatch(/unsafeHTML/);
    expect(source).not.toMatch(/innerHTML/);
  });

  test('package class entry imports when window, document, and customElements are undefined', () => {
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
          for (const key of ['window', 'document', 'customElements']) {
            try { delete globalThis[key]; } catch {}
            try { globalThis[key] = undefined; } catch {}
          }
          if (typeof window !== 'undefined') throw new Error('window is defined');
          if (typeof document !== 'undefined') throw new Error('document is defined');
          if (typeof customElements !== 'undefined') throw new Error('customElements is defined');
          const module = await import('@acme-ds/ui/data-table');
          if (typeof module.DsDataTable !== 'function') {
            throw new Error('DsDataTable export missing');
          }
          if (typeof customElements !== 'undefined' && customElements.get?.('ds-data-table')) {
            throw new Error('class entry registered ds-data-table');
          }
          console.log('ssr-safe');
        `,
      ],
      {
        cwd: packageRoot,
        encoding: 'utf8',
        env: { ...process.env, NODE_OPTIONS: '' },
      },
    );

    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/ssr-safe/);
  });
});
