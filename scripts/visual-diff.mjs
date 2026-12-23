#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { parseArtifactArgs } from './lib/cli.mjs';
import { collectEnvironmentMetadata } from './lib/env-meta.mjs';
import {
  commitHasPath,
  currentHeadSha,
  resolveBaseRef,
  resolveSha,
} from './lib/git.mjs';
import { diffPngBuffers, pngToDataUri } from './lib/png-diff.mjs';
import {
  publishPrArtifact,
  resolvePublishTarget,
} from './lib/publish-pr-artifact.mjs';
import { runCommand } from './lib/run.mjs';
import { serveStatic } from './lib/static-server.mjs';
import { renderVisualDiffHtml } from './lib/visual-diff-html.mjs';
import {
  addWorktree,
  installWorktreeDependencies,
  removeWorktree,
  unlinkNodeModules,
} from './lib/worktree.mjs';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = join(workspaceRoot, '.pr-artifacts');
const outputFile = join(outputDir, 'visual-diff.html');
const VIEWPORT = { width: 1280, height: 800 };
const STORYBOOK_DIST = join('apps', 'storybook', 'dist');

export async function generateVisualDiff(options) {
  if (options.publishOnly) {
    return publishExistingVisualDiff(options);
  }

  const baseRef = resolveBaseRef(workspaceRoot, options.base);
  const headRef = options.head || 'HEAD';
  const baseSha = resolveSha(workspaceRoot, baseRef);
  const headSha = resolveSha(workspaceRoot, headRef);
  const currentSha = currentHeadSha(workspaceRoot);

  if (!commitHasPath(workspaceRoot, baseSha, 'apps/storybook/package.json')) {
    throw new Error(
      `Base ref ${baseRef} (${baseSha}) does not contain apps/storybook. Visual diffs need a Storybook build on both sides.`,
    );
  }
  if (!commitHasPath(workspaceRoot, headSha, 'apps/storybook/package.json')) {
    throw new Error(
      `Head ref ${headRef} (${headSha}) does not contain apps/storybook. Visual diffs need a Storybook build on both sides.`,
    );
  }

  /** @type {{ dir: string, links: string[], owned: boolean }[]} */
  const worktrees = [];
  /** @type {{ close: () => Promise<void> }[]} */
  const servers = [];
  /** @type {import('playwright').Browser | undefined} */
  let browser;

  try {
    const baseRoot = prepareRevisionRoot({
      sha: baseSha,
      currentSha,
      useWorkingTree: false,
      label: 'base',
      worktrees,
    });
    const headRoot = prepareRevisionRoot({
      sha: headSha,
      currentSha,
      useWorkingTree: headSha === currentSha,
      label: 'head',
      worktrees,
    });

    buildStorybook(baseRoot);
    buildStorybook(headRoot);

    const baseDist = join(baseRoot, STORYBOOK_DIST);
    const headDist = join(headRoot, STORYBOOK_DIST);
    if (!existsSync(join(baseDist, 'index.json'))) {
      throw new Error(`Base Storybook build is missing ${join(STORYBOOK_DIST, 'index.json')}`);
    }
    if (!existsSync(join(headDist, 'index.json'))) {
      throw new Error(`Head Storybook build is missing ${join(STORYBOOK_DIST, 'index.json')}`);
    }

    const baseServer = await serveStatic(baseDist);
    const headServer = await serveStatic(headDist);
    servers.push(baseServer, headServer);

    const baseStories = await loadStories(baseServer.origin);
    const headStories = await loadStories(headServer.origin);
    const storyIds = [...new Set([...baseStories.keys(), ...headStories.keys()])].sort();

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
    });

    /** @type {object[]} */
    const stories = [];
    for (const id of storyIds) {
      const baseStory = baseStories.get(id);
      const headStory = headStories.get(id);
      const metaStory = headStory ?? baseStory;
      const baseShot = baseStory
        ? await captureStory(context, baseServer.origin, baseStory)
        : null;
      const headShot = headStory
        ? await captureStory(context, headServer.origin, headStory)
        : null;

      let status = 'unchanged';
      if (!baseShot && headShot) status = 'added';
      else if (baseShot && !headShot) status = 'removed';

      const diff = diffPngBuffers(baseShot, headShot);
      if (status === 'unchanged' && diff.mismatchedPixels > 0) {
        status = 'changed';
      }

      stories.push({
        id,
        title: metaStory?.title ?? id,
        name: metaStory?.name ?? id,
        status,
        mismatchPercent: status === 'unchanged' ? 0 : diff.mismatchPercent,
        baseImage: baseShot ? pngToDataUri(baseShot) : undefined,
        headImage: headShot ? pngToDataUri(headShot) : undefined,
        diffImage: pngToDataUri(diff.diffPng),
      });
    }

    await context.close();

    const summary = {
      changed: stories.filter((story) => story.status === 'changed').length,
      added: stories.filter((story) => story.status === 'added').length,
      removed: stories.filter((story) => story.status === 'removed').length,
      unchanged: stories.filter((story) => story.status === 'unchanged').length,
    };

    const metadata = await collectEnvironmentMetadata({
      baseSha,
      headSha,
      baseRef,
      headRef,
    });
    metadata.viewport = `${VIEWPORT.width}x${VIEWPORT.height} @1x`;

    const html = renderVisualDiffHtml({ stories, summary, metadata });
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(outputFile, html);
    console.log(`Wrote ${outputFile}`);
    console.log(
      `Visual diff summary: ${summary.changed} changed, ${summary.added} added, ${summary.removed} removed, ${summary.unchanged} unchanged.`,
    );

    if (options.publish) {
      const target = resolvePublishTarget(options);
      publishPrArtifact({
        repo: target.repo,
        pr: target.pr,
        name: 'visual-diff',
        type: 'embedded_html',
        body: html,
        baseSha,
        headSha,
      });
    }

    return { outputFile, summary, baseSha, headSha };
  } finally {
    if (browser) {
      await browser.close();
    }
    for (const server of servers) {
      await server.close();
    }
    for (const worktree of worktrees.reverse()) {
      unlinkNodeModules(worktree.links);
      if (worktree.owned) {
        removeWorktree(workspaceRoot, worktree.dir);
      }
    }
  }
}

function prepareRevisionRoot({ sha, currentSha, useWorkingTree, label, worktrees }) {
  if (useWorkingTree && sha === currentSha) {
    return workspaceRoot;
  }
  const dir = addWorktree(workspaceRoot, sha, label);
  const install = installWorktreeDependencies(workspaceRoot, dir);
  worktrees.push({ dir, links: install.links, owned: true });
  console.log(
    `Prepared ${label} worktree at ${sha.slice(0, 7)} using node_modules ${install.mode}.`,
  );
  return dir;
}

function buildStorybook(root) {
  const result = runCommand(
    'pnpm',
    ['exec', 'nx', 'build', '@acme-ds/storybook', '--skip-nx-cache'],
    { cwd: root },
  );
  if (result.exitCode !== 0) {
    throw new Error(`Storybook build failed in ${root}`);
  }
}

async function loadStories(origin) {
  const response = await fetch(`${origin}/index.json`);
  if (!response.ok) {
    throw new Error(`Failed to load ${origin}/index.json (${response.status})`);
  }
  const index = await response.json();
  const entries = index?.entries && typeof index.entries === 'object' ? index.entries : {};
  /** @type {Map<string, { id: string, title: string, name: string, globals?: string }>} */
  const stories = new Map();
  for (const entry of Object.values(entries)) {
    if (!entry || typeof entry !== 'object' || entry.type !== 'story') continue;
    stories.set(entry.id, {
      id: entry.id,
      title: entry.title ?? entry.id,
      name: entry.name ?? entry.id,
      globals: formatGlobals(entry),
    });
  }
  return stories;
}

function formatGlobals(entry) {
  const globals = entry.globals ?? entry.initialGlobals;
  if (!globals || typeof globals !== 'object') {
    if (
      entry.exportName === 'DarkTheme' ||
      entry.name === 'DarkTheme' ||
      entry.name === 'Dark Theme' ||
      String(entry.id ?? '').includes('dark-theme')
    ) {
      return 'theme:dark';
    }
    return '';
  }
  return Object.entries(globals)
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
}

async function captureStory(context, origin, story) {
  const page = await context.newPage();
  try {
    const params = new URLSearchParams({
      id: story.id,
      viewMode: 'story',
    });
    if (story.globals) {
      params.set('globals', story.globals);
    }
    await page.goto(`${origin}/iframe.html?${params.toString()}`, {
      waitUntil: 'networkidle',
    });
    await page.addStyleTag({
      content:
        '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;}',
    });
    await page.waitForFunction(() => {
      const hosts = [...document.querySelectorAll('*')].filter((element) =>
        element.tagName.includes('-'),
      );
      return hosts.every((element) => element.matches(':defined'));
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const buffer = await page.screenshot({
      type: 'png',
      animations: 'disabled',
    });
    return buffer;
  } finally {
    await page.close();
  }
}

async function publishExistingVisualDiff(options) {
  if (!existsSync(outputFile)) {
    throw new Error(`Missing ${outputFile}. Generate the visual diff before publishing.`);
  }
  const html = readFileSync(outputFile, 'utf8');
  const baseSha = resolveSha(workspaceRoot, resolveBaseRef(workspaceRoot, options.base));
  const headSha = resolveSha(workspaceRoot, options.head || 'HEAD');
  if (options.publish) {
    const target = resolvePublishTarget(options);
    publishPrArtifact({
      repo: target.repo,
      pr: target.pr,
      name: 'visual-diff',
      type: 'embedded_html',
      body: html,
      baseSha,
      headSha,
    });
  }
  return { outputFile, baseSha, headSha };
}

async function main() {
  const options = parseArtifactArgs(process.argv.slice(2));
  await generateVisualDiff(options);
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}

export { outputFile as visualDiffOutputFile };
export function readVisualDiffHtml() {
  return readFileSync(outputFile, 'utf8');
}
