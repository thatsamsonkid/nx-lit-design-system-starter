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
const indexJs = readFileSync(join(uiRoot, 'dist/index.js'), 'utf8');
const indexDts = readFileSync(join(uiRoot, 'dist/index.d.ts'), 'utf8');
const buttonDts = readFileSync(join(uiRoot, 'dist/button/ds-button.d.ts'), 'utf8');
const linkDts = readFileSync(join(uiRoot, 'dist/link/ds-link.d.ts'), 'utf8');
const badgeDts = readFileSync(join(uiRoot, 'dist/badge/ds-badge.d.ts'), 'utf8');
const distJs = `${buttonJs}\n${buttonDefineJs}\n${linkJs}\n${linkDefineJs}\n${badgeJs}\n${badgeDefineJs}\n${indexJs}`;

assert(/from\s+['"]lit(?:\/[^'"]*)?['"]/.test(distJs), 'built modules must import lit as an external');
assert(!buttonJs.includes('customElements.define'), 'class entry must not register ds-button');
assert(buttonDefineJs.includes('customElements.define'), 'define entry must register ds-button');
assert(!linkJs.includes('customElements.define'), 'class entry must not register ds-link');
assert(linkDefineJs.includes('customElements.define'), 'define entry must register ds-link');
assert(!badgeJs.includes('customElements.define'), 'class entry must not register ds-badge');
assert(badgeDefineJs.includes('customElements.define'), 'define entry must register ds-badge');
assert(!indexJs.includes('customElements.define'), 'root barrel must not register elements');
assert(!distJs.includes('lit-html/lit-html.js'), 'lit must not be bundled into the library output');
assert(indexDts.includes('DsButton'), 'root declarations must export DsButton');
assert(indexDts.includes('DsLink'), 'root declarations must export DsLink');
assert(indexDts.includes('DsBadge'), 'root declarations must export DsBadge');
assert(indexDts.includes('DsLinkPressEventDetail'), 'root declarations must export DsLinkPressEventDetail');
assert(buttonDts.includes('export declare class DsButton'), 'button declarations must export DsButton');
assert(linkDts.includes('export declare class DsLink'), 'link declarations must export DsLink');
assert(badgeDts.includes('export declare class DsBadge'), 'badge declarations must export DsBadge');

writeFileSync(
  typecheckFile,
  `import type { DsButton } from '@acme-ds/ui/button';
import type { DsLink, DsLinkPressEventDetail } from '@acme-ds/ui/link';
import type { DsBadge } from '@acme-ds/ui/badge';
import type { DsPressEventDetail } from '@acme-ds/ui';
export type ExportCheck = DsButton | DsPressEventDetail | DsLink | DsLinkPressEventDetail | DsBadge;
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
