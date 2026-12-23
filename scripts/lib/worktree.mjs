import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { runCapture, runCommand } from './run.mjs';

/**
 * @param {string} root
 * @returns {string[]}
 */
export function listWorkspaceNodeModules(root) {
  /** @type {string[]} */
  const found = [];
  const rootModules = join(root, 'node_modules');
  if (existsSync(rootModules)) {
    found.push(rootModules);
  }

  for (const group of ['packages', 'apps']) {
    const groupDir = join(root, group);
    if (!existsSync(groupDir)) continue;
    for (const name of readdirSync(groupDir)) {
      const modules = join(groupDir, name, 'node_modules');
      if (existsSync(modules)) {
        found.push(modules);
      }
    }
  }
  return found;
}

/**
 * @param {string} left
 * @param {string} right
 */
export function lockfilesMatch(left, right) {
  const leftLock = join(left, 'pnpm-lock.yaml');
  const rightLock = join(right, 'pnpm-lock.yaml');
  if (!existsSync(leftLock) || !existsSync(rightLock)) {
    return false;
  }
  return readFileSync(leftLock, 'utf8') === readFileSync(rightLock, 'utf8');
}

/**
 * @param {string} sourceRoot
 * @param {string} targetRoot
 * @returns {string[]}
 */
export function reuseNodeModules(sourceRoot, targetRoot) {
  /** @type {string[]} */
  const created = [];
  for (const source of listWorkspaceNodeModules(sourceRoot)) {
    const destination = join(targetRoot, relative(sourceRoot, source));
    mkdirSync(dirname(destination), { recursive: true });
    if (existsSync(destination)) {
      continue;
    }
    symlinkSync(source, destination, 'dir');
    created.push(destination);
  }
  return created;
}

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
 * Install dependencies in a worktree. Reuse node_modules when the lockfile matches.
 * @param {string} sourceRoot
 * @param {string} worktreeRoot
 */
export function installWorktreeDependencies(sourceRoot, worktreeRoot) {
  if (lockfilesMatch(sourceRoot, worktreeRoot) && existsSync(join(sourceRoot, 'node_modules'))) {
    const links = reuseNodeModules(sourceRoot, worktreeRoot);
    return { mode: 'reuse', links };
  }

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
