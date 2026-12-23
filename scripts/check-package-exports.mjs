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
const defineJs = readFileSync(join(uiRoot, 'dist/button/define.js'), 'utf8');
const indexJs = readFileSync(join(uiRoot, 'dist/index.js'), 'utf8');
const indexDts = readFileSync(join(uiRoot, 'dist/index.d.ts'), 'utf8');
const buttonDts = readFileSync(join(uiRoot, 'dist/button/ds-button.d.ts'), 'utf8');
const distJs = `${buttonJs}\n${defineJs}\n${indexJs}`;

assert(/from\s+['"]lit(?:\/[^'"]*)?['"]/.test(distJs), 'built modules must import lit as an external');
assert(!buttonJs.includes('customElements.define'), 'class entry must not register ds-button');
assert(defineJs.includes('customElements.define'), 'define entry must register ds-button');
assert(!distJs.includes('lit-html/lit-html.js'), 'lit must not be bundled into the library output');
assert(indexDts.includes('DsButton'), 'root declarations must export DsButton');
assert(buttonDts.includes('export declare class DsButton'), 'button declarations must export DsButton');

writeFileSync(
  typecheckFile,
  `import type { DsButton } from '@acme-ds/ui/button';
import type { DsPressEventDetail } from '@acme-ds/ui';
export type ExportCheck = DsButton | DsPressEventDetail;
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
