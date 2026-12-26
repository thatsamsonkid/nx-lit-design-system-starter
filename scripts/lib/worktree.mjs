import { existsSync, lstatSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCapture, runCommand, runCommandAsync } from './run.mjs';

/**
 * @param {string[]} links
 */
export function unlinkNodeModules(links) {
  for (const link of links) {
    try {
      if (existsSync(link) && lstatSync(link).isSymbolicLink()) {
        unlinkSync(link);
      }
    } catch {
      // Best-effort cleanup before worktree removal.
    }
  }
}

/**
 * @param {string} repoRoot
 * @param {string} sha
 * @param {string} label
 */
export function addWorktree(repoRoot, sha, label) {
  const directory = join(
    tmpdir(),
    `pr-artifacts-${label}-${sha.slice(0, 12)}-${process.pid}`,
  );
  runCapture('git', ['worktree', 'add', '--detach', directory, sha], {
    cwd: repoRoot,
  });
  return directory;
}

/**
 * @param {string} repoRoot
 * @param {string} directory
 */
export function removeWorktree(repoRoot, directory) {
  try {
    runCapture('git', ['worktree', 'remove', '--force', directory], {
      cwd: repoRoot,
    });
  } catch {
    runCommand('git', ['worktree', 'prune'], { cwd: repoRoot });
  }
}

/**
 * Install dependencies in a worktree with that revision's own lockfile.
 * Do not symlink HEAD `node_modules` into the worktree: pnpm workspace
 * links such as `@acme-ds/tokens` are relative to the linked directory, so
 * a reused `apps/storybook/node_modules` would resolve `@acme-ds/*` to
 * HEAD's `packages/*` instead of the worktree revision.
 *
 * @param {string} _sourceRoot
 * @param {string} worktreeRoot
 */
export function installWorktreeDependencies(_sourceRoot, worktreeRoot) {
  const result = runCommand(
    'pnpm',
    ['install', '--frozen-lockfile', '--prefer-offline'],
    {
      cwd: worktreeRoot,
      env: {
        ...process.env,
        PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1',
      },
    },
  );
  if (result.exitCode !== 0) {
    throw new Error(`pnpm install failed in worktree ${worktreeRoot}`);
  }
  return { mode: 'install', links: [] };
}

/**
 * Async variant of `installWorktreeDependencies` so a worktree install can run
 * concurrently with builds in another directory.
 *
 * @param {string} _sourceRoot
 * @param {string} worktreeRoot
 */
export async function installWorktreeDependenciesAsync(
  _sourceRoot,
  worktreeRoot,
) {
  const result = await runCommandAsync(
    'pnpm',
    ['install', '--frozen-lockfile', '--prefer-offline'],
    {
      cwd: worktreeRoot,
      env: {
        ...process.env,
        PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1',
      },
    },
  );
  if (result.exitCode !== 0) {
    throw new Error(`pnpm install failed in worktree ${worktreeRoot}`);
  }
  return { mode: 'install', links: [] };
}
