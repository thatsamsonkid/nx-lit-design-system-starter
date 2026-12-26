#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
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
import { runCommandAsync } from './lib/run.mjs';
import { serveStatic } from './lib/static-server.mjs';
import { formatGlobals, resolveStoryGlobals } from './lib/storybook-globals.mjs';
import { renderVisualDiffHtml } from './lib/visual-diff-html.mjs';
import {
  addWorktree,
  installWorktreeDependenciesAsync,
  removeWorktree,
  unlinkNodeModules,
} from './lib/worktree.mjs';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = join(workspaceRoot, '.pr-artifacts');
const outputFile = join(outputDir, 'visual-diff.html');
const VIEWPORT = { width: 1280, height: 800 };
const STORYBOOK_DIST = join('apps', 'storybook', 'dist');
const MAX_CAPTURE_WORKERS = 2;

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
    // Create git worktrees sequentially to avoid .git index lock contention,
    // then install dependencies and build base & head Storybooks in parallel.
    const baseWorktree = allocateRevisionRoot({
      sha: baseSha,
      currentSha,
      useWorkingTree: false,
      label: 'base',
      worktrees,
    });
    const headWorktree = allocateRevisionRoot({
      sha: headSha,
      currentSha,
      useWorkingTree: headSha === currentSha,
      label: 'head',
      worktrees,
    });

    await Promise.all([
      prepareAndBuildStorybook(baseWorktree, 'base', baseSha),
      prepareAndBuildStorybook(headWorktree, 'head', headSha),
    ]);

    const baseRoot = baseWorktree.dir;
    const headRoot = headWorktree.dir;

    const baseDist = join(baseRoot, STORYBOOK_DIST);
    const headDist = join(headRoot, STORYBOOK_DIST);
    if (!existsSync(join(baseDist, 'index.json'))) {
      throw new Error(`Base Storybook build is missing ${join(STORYBOOK_DIST, 'index.json')}`);
    }
    if (!existsSync(join(headDist, 'index.json'))) {
      throw new Error(`Head Storybook build is missing ${join(STORYBOOK_DIST, 'index.json')}`);
    }

    const [baseServer, headServer] = await Promise.all([
      serveStatic(baseDist),
      serveStatic(headDist),
    ]);
    servers.push(baseServer, headServer);

    const [baseStories, headStories] = await Promise.all([
      loadStories(baseServer.origin, join(baseRoot, 'apps', 'storybook')),
      loadStories(headServer.origin, join(headRoot, 'apps', 'storybook')),
    ]);
    const storyIds = [...new Set([...baseStories.keys(), ...headStories.keys()])].sort();

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
    });

    /** @type {object[]} */
    const stories = new Array(storyIds.length);
    const workerCount = Math.min(
      MAX_CAPTURE_WORKERS,
      Math.max(1, Math.floor(availableParallelism() / 2)),
      Math.max(1, storyIds.length),
    );
    let nextIndex = 0;

    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        const [basePage, headPage] = await Promise.all([
          context.newPage(),
          context.newPage(),
        ]);
        try {
          while (true) {
            const index = nextIndex;
            nextIndex += 1;
            if (index >= storyIds.length) {
              break;
            }
            const id = storyIds[index];
            const baseStory = baseStories.get(id);
            const headStory = headStories.get(id);
            const metaStory = headStory ?? baseStory;
            const [baseShot, headShot] = await Promise.all([
              baseStory
                ? captureStory(basePage, baseServer.origin, baseStory)
                : Promise.resolve(null),
              headStory
                ? captureStory(headPage, headServer.origin, headStory)
                : Promise.resolve(null),
            ]);

            let status = 'unchanged';
            if (!baseShot && headShot) status = 'added';
            else if (baseShot && !headShot) status = 'removed';

            const diff = diffPngBuffers(baseShot, headShot);
            if (status === 'unchanged' && diff.mismatchedPixels > 0) {
              status = 'changed';
            }

            stories[index] = {
              id,
              title: metaStory?.title ?? id,
              name: metaStory?.name ?? id,
              status,
              mismatchPercent: status === 'unchanged' ? 0 : diff.mismatchPercent,
              baseImage: baseShot ? pngToDataUri(baseShot) : undefined,
              headImage: headShot ? pngToDataUri(headShot) : undefined,
              diffImage: pngToDataUri(diff.diffPng),
            };
          }
        } finally {
          await Promise.all([basePage.close(), headPage.close()]);
        }
      }),
    );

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

function allocateRevisionRoot({ sha, currentSha, useWorkingTree, label, worktrees }) {
  if (useWorkingTree && sha === currentSha) {
    return { dir: workspaceRoot, needsInstall: false, entry: null };
  }
  const dir = addWorktree(workspaceRoot, sha, label);
  const entry = { dir, links: [], owned: true };
  worktrees.push(entry);
  return { dir, needsInstall: true, entry };
}

async function prepareAndBuildStorybook(revision, label, sha) {
  if (revision.needsInstall) {
    const install = await installWorktreeDependenciesAsync(workspaceRoot, revision.dir);
    if (revision.entry) {
      revision.entry.links = install.links;
    }
    console.log(
      `Prepared ${label} worktree at ${sha.slice(0, 7)} using ${install.mode} dependencies.`,
    );
  }
  await buildStorybook(revision.dir);
}

async function buildStorybook(root) {
  const result = await runCommandAsync(
    'pnpm',
    ['exec', 'nx', 'build', '@acme-ds/storybook', '--skip-nx-cache'],
    { cwd: root },
  );
  if (result.exitCode !== 0) {
    throw new Error(`Storybook build failed in ${root}`);
  }
}

async function loadStories(origin, storybookRoot) {
  const response = await fetch(`${origin}/index.json`);
  if (!response.ok) {
    throw new Error(`Failed to load ${origin}/index.json (${response.status})`);
  }
  const index = await response.json();
  const entries = index?.entries && typeof index.entries === 'object' ? index.entries : {};
  /** @type {Map<string, { id: string, title: string, name: string, globals?: string }>} */
  const stories = new Map();
  /** @type {Map<string, string | null>} */
  const fileCache = new Map();
  for (const entry of Object.values(entries)) {
    if (!entry || typeof entry !== 'object' || entry.type !== 'story') continue;
    stories.set(entry.id, {
      id: entry.id,
      title: entry.title ?? entry.id,
      name: entry.name ?? entry.id,
      globals: formatGlobals(resolveStoryGlobals(storybookRoot, entry, fileCache)),
    });
  }
  return stories;
}

async function captureStory(page, origin, story) {
  const params = new URLSearchParams({
    id: story.id,
    viewMode: 'story',
  });
  if (story.globals) {
    params.set('globals', story.globals);
  }
  await page.goto(`${origin}/iframe.html?${params.toString()}`, {
    waitUntil: 'load',
  });
  await page.addStyleTag({
    content:
      '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;}',
  });
  await page.waitForFunction(() => {
    const root = document.querySelector('#storybook-root');
    if (!root || root.childElementCount === 0) {
      return false;
    }
    const hosts = [...document.querySelectorAll('*')].filter((element) =>
      element.tagName.includes('-'),
    );
    return hosts.every((element) => element.matches(':defined'));
  });
  await page.evaluate(async () => {
    const hosts = [...document.querySelectorAll('*')].filter((element) =>
      element.tagName.includes('-'),
    );
    await Promise.all(
      hosts.map((element) =>
        'updateComplete' in element && element.updateComplete
          ? element.updateComplete
          : undefined,
      ),
    );
    await document.fonts.ready;
  });
  return page.screenshot({
    type: 'png',
    animations: 'disabled',
  });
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
