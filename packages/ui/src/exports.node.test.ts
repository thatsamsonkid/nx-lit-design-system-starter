import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('package exports and SSR hygiene', () => {
  test('class entry does not register ds-button, define entry does', async () => {
    expect(customElements.get('ds-button')).toBeUndefined();

    const classModule = await import('@acme-ds/ui/button');
    expect(classModule.DsButton).toBeTypeOf('function');
    expect(customElements.get('ds-button')).toBeUndefined();

    await import('@acme-ds/ui/button/define');
    expect(customElements.get('ds-button')).toBe(classModule.DsButton);
  });

  test('root barrel exports the class without registering every element', async () => {
    const barrel = await import('@acme-ds/ui');
    expect(barrel.DsButton).toBeTypeOf('function');
  });

  test('built modules keep lit external and ship declarations', () => {
    const buttonJs = readFileSync(join(packageRoot, 'dist/button/ds-button.js'), 'utf8');
    const defineJs = readFileSync(join(packageRoot, 'dist/button/define.js'), 'utf8');
    const buttonDts = readFileSync(join(packageRoot, 'dist/button/ds-button.d.ts'), 'utf8');
    const distJs = [buttonJs, defineJs, readFileSync(join(packageRoot, 'dist/index.js'), 'utf8')].join(
      '\n',
    );
    const pkg = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
      peerDependencies?: { lit?: string };
      exports?: Record<string, unknown>;
    };

    expect(distJs).toMatch(/from\s+['"]lit(?:\/[^'"]*)?['"]/);
    expect(buttonJs).not.toMatch(/customElements\.define/);
    expect(defineJs).toMatch(/customElements\.define/);
    expect(distJs).not.toMatch(/lit-html\/lit-html\.js/);
    expect(buttonDts).toMatch(/export declare class DsButton/);
    expect(pkg.peerDependencies?.lit).toBe('^3.3.3');
    expect(pkg.exports).toHaveProperty('./button');
    expect(pkg.exports).toHaveProperty('./button/define');
    expect(pkg.exports).toHaveProperty('./custom-elements.json');
  });

  test('lifecycle methods stay free of browser globals', () => {
    const source = readFileSync(join(packageRoot, 'src/button/ds-button.ts'), 'utf8');
    expect(source).not.toMatch(/\bwindow\b/);
    expect(source).not.toMatch(/\bdocument\b/);
    expect(source).not.toMatch(/\bResizeObserver\b/);
    expect(source).not.toMatch(/\blocalStorage\b/);
  });
});
