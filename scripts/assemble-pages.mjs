#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readDocsVersions } from './docs-versions.mjs';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const docsPublic = join(workspaceRoot, 'apps/docs/dist/analog/public');
const storybookDist = join(workspaceRoot, 'apps/storybook/dist');
const pagesRoot = join(workspaceRoot, 'dist/pages');

function assertDir(path, label) {
  if (!existsSync(path)) {
    throw new Error(`${label} is missing at ${path}. Build it before assembling Pages output.`);
  }
}

function readFlag(name) {
  const index = process.argv.indexOf(name);
  if (index === -1) {
    return undefined;
  }
  return process.argv[index + 1];
}

function hasFlag(name) {
  return process.argv.includes(name);
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function writeRootRedirect(manifest) {
  const latest = manifest.versions.find((version) => version.id === manifest.defaultVersion);
  const label = latest?.label ?? manifest.defaultVersion;
  const href = `./${manifest.defaultVersion}/`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="refresh" content="0; url=${href}" />
    <title>Redirecting to ${escapeHtml(label)}</title>
    <script>
      location.replace(${JSON.stringify(href)});
    </script>
  </head>
  <body>
    <p>
      <a href="${href}">Continue to ${escapeHtml(label)} documentation</a>
    </p>
  </body>
</html>
`;
  writeFileSync(join(pagesRoot, 'index.html'), html);
}

function assembleInto(outputDir) {
  assertDir(docsPublic, 'Docs static output');
  assertDir(storybookDist, 'Storybook static output');
  mkdirSync(outputDir, { recursive: true });
  cpSync(docsPublic, outputDir, { recursive: true });
  cpSync(storybookDist, join(outputDir, 'storybook'), { recursive: true });
}

const version = readFlag('--version')?.trim();
const clean = hasFlag('--clean');
const finalize = hasFlag('--finalize');
const singleVersion = !version && !finalize;

if (clean || singleVersion) {
  rmSync(pagesRoot, { recursive: true, force: true });
}

mkdirSync(pagesRoot, { recursive: true });

if (singleVersion) {
  assembleInto(pagesRoot);
  writeFileSync(join(pagesRoot, '.nojekyll'), '');
  console.log(`Assembled GitHub Pages artifact at ${pagesRoot}`);
} else {
  if (version) {
    const versionDir = join(pagesRoot, version);
    rmSync(versionDir, { recursive: true, force: true });
    assembleInto(versionDir);
    console.log(`Assembled docs version ${version} at ${versionDir}`);
  }

  if (finalize) {
    const manifest = readDocsVersions(workspaceRoot);
    const defaultDocs = join(pagesRoot, manifest.defaultVersion);
    assertDir(defaultDocs, `Default docs version ${manifest.defaultVersion}`);
    writeRootRedirect(manifest);
    const defaultNotFound = join(defaultDocs, '404.html');
    if (existsSync(defaultNotFound)) {
      cpSync(defaultNotFound, join(pagesRoot, '404.html'));
    }
    writeFileSync(join(pagesRoot, '.nojekyll'), '');
    console.log(`Wrote versioned Pages root redirect at ${pagesRoot}`);
  }
}
