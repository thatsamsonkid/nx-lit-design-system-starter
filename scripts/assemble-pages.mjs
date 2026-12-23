#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const docsPublic = join(workspaceRoot, 'apps/docs/dist/analog/public');
const storybookDist = join(workspaceRoot, 'apps/storybook/dist');
const outputDir = join(workspaceRoot, 'dist/pages');

function assertDir(path, label) {
  if (!existsSync(path)) {
    throw new Error(`${label} is missing at ${path}. Build it before assembling Pages output.`);
  }
}

assertDir(docsPublic, 'Docs static output');
assertDir(storybookDist, 'Storybook static output');

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

cpSync(docsPublic, outputDir, { recursive: true });
cpSync(storybookDist, join(outputDir, 'storybook'), { recursive: true });
writeFileSync(join(outputDir, '.nojekyll'), '');

console.log(`Assembled GitHub Pages artifact at ${outputDir}`);
