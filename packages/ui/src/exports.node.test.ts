import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('package exports and SSR hygiene', () => {
  test('root barrel exports the classes without registering every element', async () => {
    const barrel = await import('@acme-ds/ui');
    const indexJs = readFileSync(join(packageRoot, 'dist/index.js'), 'utf8');
    expect(barrel.DsButton).toBeTypeOf('function');
    expect(barrel.DsLink).toBeTypeOf('function');
    expect(barrel.DsBadge).toBeTypeOf('function');
    expect(indexJs).not.toMatch(/customElements\.define/);
  });

  test('class entry does not register ds-button, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/button');
    expect(classModule.DsButton).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/button/ds-button.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/button/define');
    expect(customElements.get('ds-button')).toBe(classModule.DsButton);
  });

  test('class entry does not register ds-link, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/link');
    expect(classModule.DsLink).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/link/ds-link.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/link/define');
    expect(customElements.get('ds-link')).toBe(classModule.DsLink);
  });

  test('class entry does not register ds-badge, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/badge');
    expect(classModule.DsBadge).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/badge/ds-badge.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/badge/define');
    expect(customElements.get('ds-badge')).toBe(classModule.DsBadge);
  });

  test('built modules keep lit external and ship declarations', () => {
    const buttonJs = readFileSync(join(packageRoot, 'dist/button/ds-button.js'), 'utf8');
    const buttonDefineJs = readFileSync(join(packageRoot, 'dist/button/define.js'), 'utf8');
    const linkJs = readFileSync(join(packageRoot, 'dist/link/ds-link.js'), 'utf8');
    const linkDefineJs = readFileSync(join(packageRoot, 'dist/link/define.js'), 'utf8');
    const badgeJs = readFileSync(join(packageRoot, 'dist/badge/ds-badge.js'), 'utf8');
    const badgeDefineJs = readFileSync(join(packageRoot, 'dist/badge/define.js'), 'utf8');
    const buttonDts = readFileSync(join(packageRoot, 'dist/button/ds-button.d.ts'), 'utf8');
    const linkDts = readFileSync(join(packageRoot, 'dist/link/ds-link.d.ts'), 'utf8');
    const badgeDts = readFileSync(join(packageRoot, 'dist/badge/ds-badge.d.ts'), 'utf8');
    const indexDts = readFileSync(join(packageRoot, 'dist/index.d.ts'), 'utf8');
    const distJs = [
      buttonJs,
      buttonDefineJs,
      linkJs,
      linkDefineJs,
      badgeJs,
      badgeDefineJs,
      readFileSync(join(packageRoot, 'dist/index.js'), 'utf8'),
    ].join('\n');
    const pkg = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
      peerDependencies?: { lit?: string };
      exports?: Record<string, unknown>;
    };

    expect(distJs).toMatch(/from\s+['"]lit(?:\/[^'"]*)?['"]/);
    expect(buttonJs).not.toMatch(/customElements\.define/);
    expect(buttonDefineJs).toMatch(/customElements\.define/);
    expect(linkJs).not.toMatch(/customElements\.define/);
    expect(linkDefineJs).toMatch(/customElements\.define/);
    expect(badgeJs).not.toMatch(/customElements\.define/);
    expect(badgeDefineJs).toMatch(/customElements\.define/);
    expect(distJs).not.toMatch(/lit-html\/lit-html\.js/);
    expect(buttonDts).toMatch(/export declare class DsButton/);
    expect(linkDts).toMatch(/export declare class DsLink/);
    expect(linkDts).toMatch(/DsLinkPressEventDetail/);
    expect(badgeDts).toMatch(/export declare class DsBadge/);
    expect(indexDts).toMatch(/DsLink/);
    expect(indexDts).toMatch(/DsBadge/);
    expect(indexDts).toMatch(/DsLinkPressEventDetail/);
    expect(pkg.peerDependencies?.lit).toBe('^3.3.3');
    expect(pkg.exports).toHaveProperty('./button');
    expect(pkg.exports).toHaveProperty('./button/define');
    expect(pkg.exports).toHaveProperty('./link');
    expect(pkg.exports).toHaveProperty('./link/define');
    expect(pkg.exports).toHaveProperty('./badge');
    expect(pkg.exports).toHaveProperty('./badge/define');
    expect(pkg.exports).toHaveProperty('./custom-elements.json');
  });

  test('lifecycle methods stay free of browser globals', () => {
    for (const relative of [
      'src/button/ds-button.ts',
      'src/link/ds-link.ts',
      'src/badge/ds-badge.ts',
    ]) {
      const source = readFileSync(join(packageRoot, relative), 'utf8');
      expect(source).not.toMatch(/\bwindow\b/);
      expect(source).not.toMatch(/\bdocument\b/);
      expect(source).not.toMatch(/\bResizeObserver\b/);
      expect(source).not.toMatch(/\blocalStorage\b/);
    }
  });
});
