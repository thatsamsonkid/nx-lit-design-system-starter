#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArtifactArgs } from './lib/cli.mjs';
import { collectEnvironmentMetadata } from './lib/env-meta.mjs';
import { resolveBaseRef, resolveSha } from './lib/git.mjs';
import {
  publishPrArtifact,
  resolvePublishTarget,
} from './lib/publish-pr-artifact.mjs';
import { runCommand } from './lib/run.mjs';
import {
  formatVerificationReport,
  parseCoverageSummary,
  parseVitestJson,
  summarizeVitestSubset,
} from './lib/verification-format.mjs';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = join(workspaceRoot, '.pr-artifacts');
const rawDir = join(outputDir, 'raw');
const outputFile = join(outputDir, 'verification-report.md');

export async function generateVerificationReport(options) {
  if (options.publishOnly) {
    return publishExistingVerificationReport(options);
  }

  mkdirSync(rawDir, { recursive: true });

  const baseRef = resolveBaseRef(workspaceRoot, options.base);
  const headRef = options.head || 'HEAD';
  const baseSha = resolveSha(workspaceRoot, baseRef);
  const headSha = resolveSha(workspaceRoot, headRef);

  const checks = [
    runNamedCheck('build', 'pnpm', ['exec', 'nx', 'run-many', '-t', 'build', '--skip-nx-cache']),
    runNamedCheck('lint', 'pnpm', ['exec', 'nx', 'run-many', '-t', 'lint', '--skip-nx-cache']),
    // `build` just built every upstream package fresh; skip redundant ^build re-runs.
    runNamedCheck('typecheck', 'pnpm', [
      'exec',
      'nx',
      'run-many',
      '-t',
      'typecheck',
      '--skip-nx-cache',
      '--excludeTaskDependencies',
    ]),
    runNamedCheck('cem', 'pnpm', ['exec', 'nx', 'run-many', '-t', 'cem', '--skip-nx-cache']),
    runNamedCheck('package-exports', 'node', ['scripts/check-package-exports.mjs']),
  ];

  const uiJsonPath = join(rawDir, 'ui-vitest.json');
  const storybookJsonPath = join(rawDir, 'storybook-vitest.json');
  const uiTest = runNamedCheck(
    'test:@acme-ds/ui',
    'pnpm',
    [
      'exec',
      'vitest',
      'run',
      '--config',
      'vitest.config.ts',
      '--coverage',
      '--reporter=default',
      '--reporter=json',
      `--outputFile=${uiJsonPath}`,
    ],
    { cwd: join(workspaceRoot, 'packages/ui') },
  );
  const storybookTest = runNamedCheck(
    'test:@acme-ds/storybook',
    'pnpm',
    [
      'exec',
      'vitest',
      'run',
      '--config',
      'vitest.config.ts',
      '--reporter=default',
      '--reporter=json',
      `--outputFile=${storybookJsonPath}`,
    ],
    { cwd: join(workspaceRoot, 'apps/storybook') },
  );

  const uiParsed = readVitestReport(uiJsonPath);
  const storybookParsed = readVitestReport(storybookJsonPath);
  const coverage = readCoverageSummary(
    join(workspaceRoot, 'packages/ui/coverage/coverage-summary.json'),
  );

  const tests = [];
  if (uiParsed) {
    tests.push({
      name: '@acme-ds/ui Chromium',
      ...summarizeVitestSubset(uiParsed, (file) => file.includes('.browser.test.')),
    });
    tests.push({
      name: '@acme-ds/ui Node',
      ...summarizeVitestSubset(uiParsed, (file) => file.includes('.node.test.')),
    });
    if (tests[0].total + tests[1].total === 0) {
      tests.push({
        name: '@acme-ds/ui',
        passed: uiParsed.passed,
        failed: uiParsed.failed,
        total: uiParsed.total,
      });
    }
  } else {
    tests.push({
      name: '@acme-ds/ui',
      passed: 0,
      failed: uiTest.exitCode === 0 ? 0 : 1,
      total: 0,
    });
  }

  if (storybookParsed) {
    tests.push({
      name: '@acme-ds/storybook story/play/a11y',
      passed: storybookParsed.passed,
      failed: storybookParsed.failed,
      total: storybookParsed.total,
    });
  } else {
    tests.push({
      name: '@acme-ds/storybook story/play/a11y',
      passed: 0,
      failed: storybookTest.exitCode === 0 ? 0 : 1,
      total: 0,
    });
  }

  const metadata = await collectEnvironmentMetadata({
    baseSha,
    headSha,
    baseRef,
    headRef,
  });

  const markdown = formatVerificationReport({
    metadata,
    checks: checks.map(({ name, status, durationMs }) => ({
      name,
      status,
      durationMs,
    })),
    tests,
    coverage,
  });

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputFile, markdown);
  console.log(`Wrote ${outputFile}`);

  const failed =
    checks.some((check) => check.status !== 'passed') ||
    uiTest.status !== 'passed' ||
    storybookTest.status !== 'passed' ||
    tests.some((suite) => suite.failed > 0) ||
    !uiParsed ||
    !storybookParsed ||
    !coverage;

  if (options.publish) {
    const target = resolvePublishTarget(options);
    publishPrArtifact({
      repo: target.repo,
      pr: target.pr,
      name: 'verification-report',
      type: 'generic',
      body: markdown,
      baseSha,
      headSha,
    });
  }

  return { outputFile, failed, baseSha, headSha, markdown };
}

function runNamedCheck(name, command, args, options = {}) {
  console.log(`\n== ${name} ==`);
  const result = runCommand(command, args, { cwd: workspaceRoot, ...options });
  return { name, ...result };
}

function readVitestReport(path) {
  if (!existsSync(path)) {
    console.error(`Missing Vitest JSON report: ${path}`);
    return null;
  }
  try {
    return parseVitestJson(JSON.parse(readFileSync(path, 'utf8')));
  } catch (error) {
    console.error(
      `Failed to parse Vitest JSON report ${path}: ${error instanceof Error ? error.message : error}`,
    );
    return null;
  }
}

function readCoverageSummary(path) {
  if (!existsSync(path)) {
    console.error(`Missing coverage summary: ${path}`);
    return null;
  }
  try {
    return parseCoverageSummary(JSON.parse(readFileSync(path, 'utf8')));
  } catch (error) {
    console.error(
      `Failed to parse coverage summary ${path}: ${error instanceof Error ? error.message : error}`,
    );
    return null;
  }
}

async function publishExistingVerificationReport(options) {
  if (!existsSync(outputFile)) {
    throw new Error(
      `Missing ${outputFile}. Generate the verification report before publishing.`,
    );
  }
  const markdown = readFileSync(outputFile, 'utf8');
  const baseSha = resolveSha(workspaceRoot, resolveBaseRef(workspaceRoot, options.base));
  const headSha = resolveSha(workspaceRoot, options.head || 'HEAD');
  if (options.publish) {
    const target = resolvePublishTarget(options);
    publishPrArtifact({
      repo: target.repo,
      pr: target.pr,
      name: 'verification-report',
      type: 'generic',
      body: markdown,
      baseSha,
      headSha,
    });
  }
  return { outputFile, failed: false, baseSha, headSha, markdown };
}

async function main() {
  const options = parseArtifactArgs(process.argv.slice(2));
  const result = await generateVerificationReport(options);
  if (result.failed) {
    process.exitCode = 1;
  }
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
