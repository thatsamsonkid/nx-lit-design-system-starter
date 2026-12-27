#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  docsVersionBasePath,
  readDocsVersions,
  requireDocsVersion,
} from './docs-versions.mjs';
import { normalizeDocsBasePath } from './normalize-docs-base-path.mjs';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fromGit = process.argv.includes('--from-git');
const pagesRoot = join(workspaceRoot, 'dist/pages');

function run(command, args, env = {}) {
  execFileSync(command, args, {
    cwd: workspaceRoot,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
}

function gitOutput(args) {
  return execFileSync('git', args, {
    cwd: workspaceRoot,
    encoding: 'utf8',
  }).trim();
}

function branchExistsOnOrigin(branch) {
  const output = gitOutput(['ls-remote', '--heads', 'origin', branch]);
  return output.length > 0;
}

function snapshotWorkspaceFiles(snapshotDir) {
  mkdirSync(snapshotDir, { recursive: true });
  cpSync(join(workspaceRoot, 'scripts/assemble-pages.mjs'), join(snapshotDir, 'assemble-pages.mjs'));
  cpSync(join(workspaceRoot, 'scripts/docs-versions.mjs'), join(snapshotDir, 'docs-versions.mjs'));
  cpSync(
    join(workspaceRoot, 'scripts/normalize-docs-base-path.mjs'),
    join(snapshotDir, 'normalize-docs-base-path.mjs'),
  );
  cpSync(join(workspaceRoot, 'docs-versions.json'), join(snapshotDir, 'docs-versions.json'));
}

function restoreWorkspaceFiles(snapshotDir) {
  mkdirSync(join(workspaceRoot, 'scripts'), { recursive: true });
  cpSync(join(snapshotDir, 'assemble-pages.mjs'), join(workspaceRoot, 'scripts/assemble-pages.mjs'));
  cpSync(join(snapshotDir, 'docs-versions.mjs'), join(workspaceRoot, 'scripts/docs-versions.mjs'));
  cpSync(
    join(snapshotDir, 'normalize-docs-base-path.mjs'),
    join(workspaceRoot, 'scripts/normalize-docs-base-path.mjs'),
  );
  cpSync(join(snapshotDir, 'docs-versions.json'), join(workspaceRoot, 'docs-versions.json'));
}

function assembleVersion(versionId) {
  run(process.execPath, [join(workspaceRoot, 'scripts/assemble-pages.mjs'), '--version', versionId]);
}

function docsBuildEnv(versionId, siteBasePath) {
  return {
    DOCS_VERSION: versionId,
    DOCS_SITE_BASE_PATH: siteBasePath,
    DOCS_BASE_PATH: docsVersionBasePath(siteBasePath, versionId),
  };
}

const manifest = readDocsVersions(workspaceRoot);
const siteBasePath = normalizeDocsBasePath(
  process.env['DOCS_SITE_BASE_PATH'] ?? process.env['PAGES_BASE_PATH'] ?? '/',
);
const snapshotDir = mkdtempSync(join(tmpdir(), 'docs-pages-'));
snapshotWorkspaceFiles(snapshotDir);
const startingRef = fromGit ? gitOutput(['rev-parse', '--abbrev-ref', 'HEAD']) : '';
const startingSha = fromGit ? gitOutput(['rev-parse', 'HEAD']) : '';

try {
  rmSync(pagesRoot, { recursive: true, force: true });
  mkdirSync(pagesRoot, { recursive: true });

  if (!fromGit) {
    run('pnpm', ['exec', 'nx', 'run-many', '-t', 'build', '-p', '@acme-ds/storybook']);
    for (const version of manifest.versions) {
      const env = docsBuildEnv(version.id, siteBasePath);
      console.log(
        `Building docs ${version.id} from the current tree with DOCS_BASE_PATH=${env.DOCS_BASE_PATH}`,
      );
      run('pnpm', ['exec', 'nx', 'build', '@acme-ds/docs', '--skip-nx-cache'], env);
      assembleVersion(version.id);
    }
  } else {
    let builtDefault = false;
    for (const version of manifest.versions) {
      requireDocsVersion(manifest, version.id);
      if (!branchExistsOnOrigin(version.branch)) {
        console.log(
          `Skipping docs version ${version.id}: branch "${version.branch}" does not exist on origin.`,
        );
        continue;
      }

      console.log(`Building docs version ${version.id} from origin/${version.branch}`);
      run('git', ['fetch', 'origin', version.branch]);
      run('git', ['checkout', '--force', '--detach', 'FETCH_HEAD']);
      run('pnpm', ['install', '--frozen-lockfile']);
      restoreWorkspaceFiles(snapshotDir);

      const env = docsBuildEnv(version.id, siteBasePath);
      run(
        'pnpm',
        ['exec', 'nx', 'run-many', '-t', 'build', '-p', '@acme-ds/storybook', '@acme-ds/docs'],
        env,
      );
      assembleVersion(version.id);
      if (version.id === manifest.defaultVersion) {
        builtDefault = true;
      }
    }

    if (!builtDefault) {
      throw new Error(
        `Default docs version ${manifest.defaultVersion} was not built. Its branch must exist on origin.`,
      );
    }
  }

  restoreWorkspaceFiles(snapshotDir);
  run(process.execPath, [join(workspaceRoot, 'scripts/assemble-pages.mjs'), '--finalize']);
  if (!existsSync(join(pagesRoot, 'index.html')) || !existsSync(join(pagesRoot, '.nojekyll'))) {
    throw new Error('Versioned Pages assembly did not write index.html and .nojekyll.');
  }
  console.log(`Assembled versioned GitHub Pages artifact at ${pagesRoot}`);
} finally {
  if (fromGit && startingSha) {
    try {
      if (startingRef && startingRef !== 'HEAD') {
        run('git', ['checkout', '--force', startingRef]);
      } else {
        run('git', ['checkout', '--force', startingSha]);
      }
    } catch (error) {
      console.error('Failed to restore the original git ref after Pages assembly.', error);
    }
  }
  rmSync(snapshotDir, { recursive: true, force: true });
}
