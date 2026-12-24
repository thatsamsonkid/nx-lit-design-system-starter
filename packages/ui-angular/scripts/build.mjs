import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

rmSync(resolve(packageRoot, 'dist'), { recursive: true, force: true });

const result = spawnSync(
  'pnpm',
  ['exec', 'ngc', '-p', 'tsconfig.lib.json', '--pretty', 'false'],
  { stdio: 'inherit', cwd: packageRoot },
);

if (result.status !== 0) {
  throw new Error('Angular library compilation failed');
}
