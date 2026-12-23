#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArtifactArgs } from './lib/cli.mjs';
import { resolveBaseRef, resolveSha } from './lib/git.mjs';
import {
  publishPrArtifact,
  resolvePublishTarget,
} from './lib/publish-pr-artifact.mjs';
import { generateVerificationReport } from './verification-report.mjs';
import { generateVisualDiff } from './visual-diff.mjs';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const visualPath = join(workspaceRoot, '.pr-artifacts/visual-diff.html');
const verifyPath = join(workspaceRoot, '.pr-artifacts/verification-report.md');

async function main() {
  const options = parseArtifactArgs(process.argv.slice(2));
  const generateOptions = { ...options, publish: false };

  let visualError = null;
  let verifyFailed = false;
  let visualResult = null;
  let verifyResult = null;

  if (!options.skipVisual) {
    try {
      visualResult = await generateVisualDiff(generateOptions);
    } catch (error) {
      visualError = error;
      console.error(error instanceof Error ? error.message : error);
    }
  }

  if (!options.skipVerify) {
    try {
      verifyResult = await generateVerificationReport(generateOptions);
      verifyFailed = Boolean(verifyResult.failed);
    } catch (error) {
      verifyFailed = true;
      console.error(error instanceof Error ? error.message : error);
    }
  }

  if (options.publish) {
    const target = resolvePublishTarget(options);
    const baseSha =
      visualResult?.baseSha ||
      verifyResult?.baseSha ||
      resolveSha(workspaceRoot, resolveBaseRef(workspaceRoot, options.base));
    const headSha =
      visualResult?.headSha ||
      verifyResult?.headSha ||
      resolveSha(workspaceRoot, options.head || 'HEAD');

    if (existsSync(visualPath) && !options.skipVisual) {
      publishPrArtifact({
        repo: target.repo,
        pr: target.pr,
        name: 'visual-diff',
        type: 'embedded_html',
        body: readFileSync(visualPath, 'utf8'),
        baseSha,
        headSha,
      });
    }

    if (existsSync(verifyPath)) {
      publishPrArtifact({
        repo: target.repo,
        pr: target.pr,
        name: 'verification-report',
        type: 'generic',
        body: readFileSync(verifyPath, 'utf8'),
        baseSha,
        headSha,
      });
    } else if (!options.skipVerify) {
      throw new Error('verification-report.md was not generated.');
    }
  }

  if (visualError || verifyFailed) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
