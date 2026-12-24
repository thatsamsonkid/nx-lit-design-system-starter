import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const workspaceRoot = new URL('..', import.meta.url).pathname;
const uiRoot = join(workspaceRoot, 'packages/ui');
const tokensRoot = join(workspaceRoot, 'packages/tokens');
const typecheckFile = join(workspaceRoot, 'apps/vanilla-fixture/src/export-check.ts');

function packDryRun(cwd) {
  return execFileSync('pnpm', ['pack', '--dry-run'], {
    cwd,
    encoding: 'utf8',
  });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

console.log(packDryRun(tokensRoot));
console.log(packDryRun(uiRoot));

const buttonJs = readFileSync(join(uiRoot, 'dist/button/ds-button.js'), 'utf8');
const buttonDefineJs = readFileSync(join(uiRoot, 'dist/button/define.js'), 'utf8');
const linkJs = readFileSync(join(uiRoot, 'dist/link/ds-link.js'), 'utf8');
const linkDefineJs = readFileSync(join(uiRoot, 'dist/link/define.js'), 'utf8');
const badgeJs = readFileSync(join(uiRoot, 'dist/badge/ds-badge.js'), 'utf8');
const badgeDefineJs = readFileSync(join(uiRoot, 'dist/badge/define.js'), 'utf8');
const textInputJs = readFileSync(join(uiRoot, 'dist/text-input/ds-text-input.js'), 'utf8');
const textInputDefineJs = readFileSync(join(uiRoot, 'dist/text-input/define.js'), 'utf8');
const checkboxJs = readFileSync(join(uiRoot, 'dist/checkbox/ds-checkbox.js'), 'utf8');
const checkboxDefineJs = readFileSync(join(uiRoot, 'dist/checkbox/define.js'), 'utf8');
const switchJs = readFileSync(join(uiRoot, 'dist/switch/ds-switch.js'), 'utf8');
const switchDefineJs = readFileSync(join(uiRoot, 'dist/switch/define.js'), 'utf8');
const alertJs = readFileSync(join(uiRoot, 'dist/alert/ds-alert.js'), 'utf8');
const alertDefineJs = readFileSync(join(uiRoot, 'dist/alert/define.js'), 'utf8');
const cardJs = readFileSync(join(uiRoot, 'dist/card/ds-card.js'), 'utf8');
const cardDefineJs = readFileSync(join(uiRoot, 'dist/card/define.js'), 'utf8');
const indexJs = readFileSync(join(uiRoot, 'dist/index.js'), 'utf8');
const indexDts = readFileSync(join(uiRoot, 'dist/index.d.ts'), 'utf8');
const buttonDts = readFileSync(join(uiRoot, 'dist/button/ds-button.d.ts'), 'utf8');
const linkDts = readFileSync(join(uiRoot, 'dist/link/ds-link.d.ts'), 'utf8');
const badgeDts = readFileSync(join(uiRoot, 'dist/badge/ds-badge.d.ts'), 'utf8');
const textInputDts = readFileSync(join(uiRoot, 'dist/text-input/ds-text-input.d.ts'), 'utf8');
const checkboxDts = readFileSync(join(uiRoot, 'dist/checkbox/ds-checkbox.d.ts'), 'utf8');
const switchDts = readFileSync(join(uiRoot, 'dist/switch/ds-switch.d.ts'), 'utf8');
const alertDts = readFileSync(join(uiRoot, 'dist/alert/ds-alert.d.ts'), 'utf8');
const cardDts = readFileSync(join(uiRoot, 'dist/card/ds-card.d.ts'), 'utf8');
const distJs = `${buttonJs}\n${buttonDefineJs}\n${linkJs}\n${linkDefineJs}\n${badgeJs}\n${badgeDefineJs}\n${textInputJs}\n${textInputDefineJs}\n${checkboxJs}\n${checkboxDefineJs}\n${switchJs}\n${switchDefineJs}\n${alertJs}\n${alertDefineJs}\n${cardJs}\n${cardDefineJs}\n${indexJs}`;

assert(/from\s+['"]lit(?:\/[^'"]*)?['"]/.test(distJs), 'built modules must import lit as an external');
assert(!buttonJs.includes('customElements.define'), 'class entry must not register ds-button');
assert(buttonDefineJs.includes('customElements.define'), 'define entry must register ds-button');
assert(!linkJs.includes('customElements.define'), 'class entry must not register ds-link');
assert(linkDefineJs.includes('customElements.define'), 'define entry must register ds-link');
assert(!badgeJs.includes('customElements.define'), 'class entry must not register ds-badge');
assert(badgeDefineJs.includes('customElements.define'), 'define entry must register ds-badge');
assert(!textInputJs.includes('customElements.define'), 'class entry must not register ds-text-input');
assert(textInputDefineJs.includes('customElements.define'), 'define entry must register ds-text-input');
assert(!checkboxJs.includes('customElements.define'), 'class entry must not register ds-checkbox');
assert(checkboxDefineJs.includes('customElements.define'), 'define entry must register ds-checkbox');
assert(!switchJs.includes('customElements.define'), 'class entry must not register ds-switch');
assert(switchDefineJs.includes('customElements.define'), 'define entry must register ds-switch');
assert(!alertJs.includes('customElements.define'), 'class entry must not register ds-alert');
assert(alertDefineJs.includes('customElements.define'), 'define entry must register ds-alert');
assert(!cardJs.includes('customElements.define'), 'class entry must not register ds-card');
assert(cardDefineJs.includes('customElements.define'), 'define entry must register ds-card');
assert(!indexJs.includes('customElements.define'), 'root barrel must not register elements');
assert(!distJs.includes('lit-html/lit-html.js'), 'lit must not be bundled into the library output');
assert(indexDts.includes('DsButton'), 'root declarations must export DsButton');
assert(indexDts.includes('DsLink'), 'root declarations must export DsLink');
assert(indexDts.includes('DsBadge'), 'root declarations must export DsBadge');
assert(indexDts.includes('DsTextInput'), 'root declarations must export DsTextInput');
assert(indexDts.includes('DsCheckbox'), 'root declarations must export DsCheckbox');
assert(indexDts.includes('DsSwitch'), 'root declarations must export DsSwitch');
assert(indexDts.includes('DsLinkPressEventDetail'), 'root declarations must export DsLinkPressEventDetail');
assert(indexDts.includes('DsTextInputEventDetail'), 'root declarations must export DsTextInputEventDetail');
assert(indexDts.includes('DsCheckboxChangeEventDetail'), 'root declarations must export DsCheckboxChangeEventDetail');
assert(indexDts.includes('DsSwitchChangeEventDetail'), 'root declarations must export DsSwitchChangeEventDetail');
assert(indexDts.includes('DsAlert'), 'root declarations must export DsAlert');
assert(indexDts.includes('DsCard'), 'root declarations must export DsCard');
assert(indexDts.includes('DsAlertDismissEventDetail'), 'root declarations must export DsAlertDismissEventDetail');
assert(buttonDts.includes('export declare class DsButton'), 'button declarations must export DsButton');
assert(linkDts.includes('export declare class DsLink'), 'link declarations must export DsLink');
assert(badgeDts.includes('export declare class DsBadge'), 'badge declarations must export DsBadge');
assert(textInputDts.includes('export declare class DsTextInput'), 'text-input declarations must export DsTextInput');
assert(checkboxDts.includes('export declare class DsCheckbox'), 'checkbox declarations must export DsCheckbox');
assert(switchDts.includes('export declare class DsSwitch'), 'switch declarations must export DsSwitch');
assert(alertDts.includes('export declare class DsAlert'), 'alert declarations must export DsAlert');
assert(cardDts.includes('export declare class DsCard'), 'card declarations must export DsCard');

writeFileSync(
  typecheckFile,
  `import type { DsButton } from '@acme-ds/ui/button';
import type { DsLink, DsLinkPressEventDetail } from '@acme-ds/ui/link';
import type { DsBadge } from '@acme-ds/ui/badge';
import type { DsTextInput, DsTextInputEventDetail } from '@acme-ds/ui/text-input';
import type { DsCheckbox, DsCheckboxChangeEventDetail } from '@acme-ds/ui/checkbox';
import type { DsSwitch, DsSwitchChangeEventDetail } from '@acme-ds/ui/switch';
import type { DsAlert, DsAlertDismissEventDetail } from '@acme-ds/ui/alert';
import type { DsCard } from '@acme-ds/ui/card';
import type { DsPressEventDetail } from '@acme-ds/ui';
export type ExportCheck =
  | DsButton
  | DsPressEventDetail
  | DsLink
  | DsLinkPressEventDetail
  | DsBadge
  | DsTextInput
  | DsTextInputEventDetail
  | DsCheckbox
  | DsCheckboxChangeEventDetail
  | DsSwitch
  | DsSwitchChangeEventDetail
  | DsAlert
  | DsAlertDismissEventDetail
  | DsCard;
`,
);

try {
  execFileSync('pnpm', ['exec', 'tsc', '--noEmit', '--pretty', 'false', '-p', 'apps/vanilla-fixture/tsconfig.json'], {
    cwd: workspaceRoot,
    encoding: 'utf8',
    stdio: 'inherit',
  });
} finally {
  rmSync(typecheckFile, { force: true });
}

console.log('Package export check passed.');
