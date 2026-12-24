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
    expect(barrel.DsTextInput).toBeTypeOf('function');
    expect(barrel.DsCheckbox).toBeTypeOf('function');
    expect(barrel.DsSwitch).toBeTypeOf('function');
    expect(barrel.DsAlert).toBeTypeOf('function');
    expect(barrel.DsCard).toBeTypeOf('function');
    expect(barrel.DsRadioGroup).toBeTypeOf('function');
    expect(barrel.DsRadio).toBeTypeOf('function');
    expect(barrel.DsProgress).toBeTypeOf('function');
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

  test('class entry does not register ds-text-input, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/text-input');
    expect(classModule.DsTextInput).toBeTypeOf('function');
    expect(
      readFileSync(join(packageRoot, 'dist/text-input/ds-text-input.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);

    await import('@acme-ds/ui/text-input/define');
    expect(customElements.get('ds-text-input')).toBe(classModule.DsTextInput);
  });

  test('class entry does not register ds-checkbox, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/checkbox');
    expect(classModule.DsCheckbox).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/checkbox/ds-checkbox.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/checkbox/define');
    expect(customElements.get('ds-checkbox')).toBe(classModule.DsCheckbox);
  });

  test('class entry does not register ds-switch, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/switch');
    expect(classModule.DsSwitch).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/switch/ds-switch.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/switch/define');
    expect(customElements.get('ds-switch')).toBe(classModule.DsSwitch);
  });

  test('class entry does not register ds-alert, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/alert');
    expect(classModule.DsAlert).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/alert/ds-alert.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/alert/define');
    expect(customElements.get('ds-alert')).toBe(classModule.DsAlert);
  });

  test('class entry does not register ds-card, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/card');
    expect(classModule.DsCard).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/card/ds-card.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/card/define');
    expect(customElements.get('ds-card')).toBe(classModule.DsCard);
  });

  test('class entry does not register ds-radio-group or ds-radio, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/radio-group');
    expect(classModule.DsRadioGroup).toBeTypeOf('function');
    expect(classModule.DsRadio).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/radio-group/index.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );
    expect(
      readFileSync(join(packageRoot, 'dist/radio-group/ds-radio-group.js'), 'utf8'),
    ).not.toMatch(/customElements\.define/);
    expect(readFileSync(join(packageRoot, 'dist/radio-group/ds-radio.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/radio-group/define');
    expect(customElements.get('ds-radio-group')).toBe(classModule.DsRadioGroup);
    expect(customElements.get('ds-radio')).toBe(classModule.DsRadio);
  });

  test('class entry does not register ds-progress, define entry does', async () => {
    const classModule = await import('@acme-ds/ui/progress');
    expect(classModule.DsProgress).toBeTypeOf('function');
    expect(readFileSync(join(packageRoot, 'dist/progress/ds-progress.js'), 'utf8')).not.toMatch(
      /customElements\.define/,
    );

    await import('@acme-ds/ui/progress/define');
    expect(customElements.get('ds-progress')).toBe(classModule.DsProgress);
  });

  test('form-associated classes construct under Node without throwing', async () => {
    const { DsTextInput } = await import('@acme-ds/ui/text-input');
    const { DsCheckbox } = await import('@acme-ds/ui/checkbox');
    const { DsSwitch } = await import('@acme-ds/ui/switch');
    const { DsRadioGroup, DsRadio } = await import('@acme-ds/ui/radio-group');
    const { DsProgress } = await import('@acme-ds/ui/progress');

    expect(() => new DsTextInput()).not.toThrow();
    expect(() => new DsCheckbox()).not.toThrow();
    expect(() => new DsSwitch()).not.toThrow();
    expect(() => new DsRadioGroup()).not.toThrow();
    expect(() => new DsRadio()).not.toThrow();
    expect(() => new DsProgress()).not.toThrow();
  });

  test('built modules keep lit external and ship declarations', () => {
    const buttonJs = readFileSync(join(packageRoot, 'dist/button/ds-button.js'), 'utf8');
    const buttonDefineJs = readFileSync(join(packageRoot, 'dist/button/define.js'), 'utf8');
    const linkJs = readFileSync(join(packageRoot, 'dist/link/ds-link.js'), 'utf8');
    const linkDefineJs = readFileSync(join(packageRoot, 'dist/link/define.js'), 'utf8');
    const badgeJs = readFileSync(join(packageRoot, 'dist/badge/ds-badge.js'), 'utf8');
    const badgeDefineJs = readFileSync(join(packageRoot, 'dist/badge/define.js'), 'utf8');
    const textInputJs = readFileSync(join(packageRoot, 'dist/text-input/ds-text-input.js'), 'utf8');
    const textInputDefineJs = readFileSync(
      join(packageRoot, 'dist/text-input/define.js'),
      'utf8',
    );
    const checkboxJs = readFileSync(join(packageRoot, 'dist/checkbox/ds-checkbox.js'), 'utf8');
    const checkboxDefineJs = readFileSync(join(packageRoot, 'dist/checkbox/define.js'), 'utf8');
    const switchJs = readFileSync(join(packageRoot, 'dist/switch/ds-switch.js'), 'utf8');
    const switchDefineJs = readFileSync(join(packageRoot, 'dist/switch/define.js'), 'utf8');
    const alertJs = readFileSync(join(packageRoot, 'dist/alert/ds-alert.js'), 'utf8');
    const alertDefineJs = readFileSync(join(packageRoot, 'dist/alert/define.js'), 'utf8');
    const cardJs = readFileSync(join(packageRoot, 'dist/card/ds-card.js'), 'utf8');
    const cardDefineJs = readFileSync(join(packageRoot, 'dist/card/define.js'), 'utf8');
    const radioGroupJs = readFileSync(join(packageRoot, 'dist/radio-group/index.js'), 'utf8');
    const radioGroupDefineJs = readFileSync(join(packageRoot, 'dist/radio-group/define.js'), 'utf8');
    const progressJs = readFileSync(join(packageRoot, 'dist/progress/ds-progress.js'), 'utf8');
    const progressDefineJs = readFileSync(join(packageRoot, 'dist/progress/define.js'), 'utf8');
    const buttonDts = readFileSync(join(packageRoot, 'dist/button/ds-button.d.ts'), 'utf8');
    const linkDts = readFileSync(join(packageRoot, 'dist/link/ds-link.d.ts'), 'utf8');
    const badgeDts = readFileSync(join(packageRoot, 'dist/badge/ds-badge.d.ts'), 'utf8');
    const textInputDts = readFileSync(
      join(packageRoot, 'dist/text-input/ds-text-input.d.ts'),
      'utf8',
    );
    const checkboxDts = readFileSync(join(packageRoot, 'dist/checkbox/ds-checkbox.d.ts'), 'utf8');
    const switchDts = readFileSync(join(packageRoot, 'dist/switch/ds-switch.d.ts'), 'utf8');
    const alertDts = readFileSync(join(packageRoot, 'dist/alert/ds-alert.d.ts'), 'utf8');
    const cardDts = readFileSync(join(packageRoot, 'dist/card/ds-card.d.ts'), 'utf8');
    const radioGroupDts = readFileSync(join(packageRoot, 'dist/radio-group/index.d.ts'), 'utf8');
    const radioGroupClassDts = readFileSync(
      join(packageRoot, 'dist/radio-group/ds-radio-group.d.ts'),
      'utf8',
    );
    const radioDts = readFileSync(join(packageRoot, 'dist/radio-group/ds-radio.d.ts'), 'utf8');
    const progressDts = readFileSync(join(packageRoot, 'dist/progress/ds-progress.d.ts'), 'utf8');
    const indexDts = readFileSync(join(packageRoot, 'dist/index.d.ts'), 'utf8');
    const distJs = [
      buttonJs,
      buttonDefineJs,
      linkJs,
      linkDefineJs,
      badgeJs,
      badgeDefineJs,
      textInputJs,
      textInputDefineJs,
      checkboxJs,
      checkboxDefineJs,
      switchJs,
      switchDefineJs,
      alertJs,
      alertDefineJs,
      cardJs,
      cardDefineJs,
      radioGroupJs,
      radioGroupDefineJs,
      progressJs,
      progressDefineJs,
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
    expect(textInputJs).not.toMatch(/customElements\.define/);
    expect(textInputDefineJs).toMatch(/customElements\.define/);
    expect(checkboxJs).not.toMatch(/customElements\.define/);
    expect(checkboxDefineJs).toMatch(/customElements\.define/);
    expect(switchJs).not.toMatch(/customElements\.define/);
    expect(switchDefineJs).toMatch(/customElements\.define/);
    expect(alertJs).not.toMatch(/customElements\.define/);
    expect(alertDefineJs).toMatch(/customElements\.define/);
    expect(cardJs).not.toMatch(/customElements\.define/);
    expect(cardDefineJs).toMatch(/customElements\.define/);
    expect(radioGroupJs).not.toMatch(/customElements\.define/);
    expect(radioGroupDefineJs).toMatch(/customElements\.define/);
    expect(progressJs).not.toMatch(/customElements\.define/);
    expect(progressDefineJs).toMatch(/customElements\.define/);
    expect(distJs).not.toMatch(/lit-html\/lit-html\.js/);
    expect(buttonDts).toMatch(/export declare class DsButton/);
    expect(linkDts).toMatch(/export declare class DsLink/);
    expect(linkDts).toMatch(/DsLinkPressEventDetail/);
    expect(badgeDts).toMatch(/export declare class DsBadge/);
    expect(textInputDts).toMatch(/export declare class DsTextInput/);
    expect(textInputDts).toMatch(/DsTextInputEventDetail/);
    expect(checkboxDts).toMatch(/export declare class DsCheckbox/);
    expect(checkboxDts).toMatch(/DsCheckboxChangeEventDetail/);
    expect(switchDts).toMatch(/export declare class DsSwitch/);
    expect(switchDts).toMatch(/DsSwitchChangeEventDetail/);
    expect(alertDts).toMatch(/export declare class DsAlert/);
    expect(alertDts).toMatch(/DsAlertDismissEventDetail/);
    expect(cardDts).toMatch(/export declare class DsCard/);
    expect(radioGroupDts).toMatch(/DsRadioGroup/);
    expect(radioGroupDts).toMatch(/DsRadio/);
    expect(radioGroupClassDts).toMatch(/export declare class DsRadioGroup/);
    expect(radioGroupClassDts).toMatch(/DsRadioGroupChangeEventDetail/);
    expect(radioDts).toMatch(/export declare class DsRadio/);
    expect(progressDts).toMatch(/export declare class DsProgress/);
    expect(indexDts).toMatch(/DsLink/);
    expect(indexDts).toMatch(/DsBadge/);
    expect(indexDts).toMatch(/DsTextInput/);
    expect(indexDts).toMatch(/DsCheckbox/);
    expect(indexDts).toMatch(/DsSwitch/);
    expect(indexDts).toMatch(/DsAlert/);
    expect(indexDts).toMatch(/DsCard/);
    expect(indexDts).toMatch(/DsRadioGroup/);
    expect(indexDts).toMatch(/DsRadio/);
    expect(indexDts).toMatch(/DsProgress/);
    expect(indexDts).toMatch(/DsLinkPressEventDetail/);
    expect(indexDts).toMatch(/DsAlertDismissEventDetail/);
    expect(pkg.peerDependencies?.lit).toBe('^3.3.3');
    expect(pkg.exports).toHaveProperty('./button');
    expect(pkg.exports).toHaveProperty('./button/define');
    expect(pkg.exports).toHaveProperty('./link');
    expect(pkg.exports).toHaveProperty('./link/define');
    expect(pkg.exports).toHaveProperty('./badge');
    expect(pkg.exports).toHaveProperty('./badge/define');
    expect(pkg.exports).toHaveProperty('./text-input');
    expect(pkg.exports).toHaveProperty('./text-input/define');
    expect(pkg.exports).toHaveProperty('./checkbox');
    expect(pkg.exports).toHaveProperty('./checkbox/define');
    expect(pkg.exports).toHaveProperty('./switch');
    expect(pkg.exports).toHaveProperty('./switch/define');
    expect(pkg.exports).toHaveProperty('./alert');
    expect(pkg.exports).toHaveProperty('./alert/define');
    expect(pkg.exports).toHaveProperty('./card');
    expect(pkg.exports).toHaveProperty('./card/define');
    expect(pkg.exports).toHaveProperty('./radio-group');
    expect(pkg.exports).toHaveProperty('./radio-group/define');
    expect(pkg.exports).toHaveProperty('./progress');
    expect(pkg.exports).toHaveProperty('./progress/define');
    expect(pkg.exports).toHaveProperty('./custom-elements.json');

    const manifest = JSON.parse(
      readFileSync(join(packageRoot, 'custom-elements.json'), 'utf8'),
    ) as {
      modules?: Array<{
        path?: string;
        exports?: Array<{
          kind?: string;
          declaration?: { module?: string };
        }>;
      }>;
    };
    const serialized = JSON.stringify(manifest);
    expect(serialized).not.toMatch(/internal\//);
    expect(serialized).not.toMatch(/#formDisabled|#defaultValue|#defaultChecked/);
    for (const module of manifest.modules ?? []) {
      expect(module.path?.startsWith('/')).toBeFalsy();
      for (const entry of module.exports ?? []) {
        if (entry.kind === 'custom-element-definition') {
          expect(entry.declaration?.module?.startsWith('/')).toBe(false);
        }
      }
    }
  });

  test('lifecycle methods stay free of browser globals', () => {
    for (const relative of [
      'src/button/ds-button.ts',
      'src/link/ds-link.ts',
      'src/badge/ds-badge.ts',
      'src/text-input/ds-text-input.ts',
      'src/checkbox/ds-checkbox.ts',
      'src/switch/ds-switch.ts',
      'src/alert/ds-alert.ts',
      'src/card/ds-card.ts',
      'src/radio-group/ds-radio-group.ts',
      'src/radio-group/ds-radio.ts',
      'src/progress/ds-progress.ts',
      'src/internal/id.ts',
      'src/internal/form-associated.ts',
      'src/internal/slot.ts',
      'src/internal/roving-tabindex.ts',
    ]) {
      const source = readFileSync(join(packageRoot, relative), 'utf8');
      expect(source).not.toMatch(/\bwindow\b/);
      expect(source).not.toMatch(/\bdocument\b/);
      expect(source).not.toMatch(/\bResizeObserver\b/);
      expect(source).not.toMatch(/\blocalStorage\b/);
    }
  });
});
