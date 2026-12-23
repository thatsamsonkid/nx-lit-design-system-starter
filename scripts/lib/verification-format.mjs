import { escapeMarkdownCell } from './escape.mjs';
import { formatDuration } from './run.mjs';

/**
 * @param {unknown} report
 */
export function parseVitestJson(report) {
  if (!report || typeof report !== 'object') {
    throw new Error('Vitest JSON report is missing or invalid.');
  }

  const data = /** @type {Record<string, unknown>} */ (report);
  const testResults = Array.isArray(data.testResults) ? data.testResults : [];
  /** @type {{ name: string, file: string, status: string }[]} */
  const tests = [];

  for (const suite of testResults) {
    if (!suite || typeof suite !== 'object') continue;
    const suiteRecord = /** @type {Record<string, unknown>} */ (suite);
    const file = String(suiteRecord.name ?? '');
    const assertions = Array.isArray(suiteRecord.assertionResults)
      ? suiteRecord.assertionResults
      : [];
    for (const assertion of assertions) {
      if (!assertion || typeof assertion !== 'object') continue;
      const item = /** @type {Record<string, unknown>} */ (assertion);
      tests.push({
        name: String(item.fullName ?? item.title ?? 'unnamed'),
        file,
        status: String(item.status ?? 'unknown'),
      });
    }
  }

  const total =
    typeof data.numTotalTests === 'number' ? data.numTotalTests : tests.length;
  const passed =
    typeof data.numPassedTests === 'number'
      ? data.numPassedTests
      : tests.filter((test) => test.status === 'passed').length;
  const failed =
    typeof data.numFailedTests === 'number'
      ? data.numFailedTests
      : tests.filter((test) => test.status === 'failed').length;

  return { total, passed, failed, tests };
}

/**
 * @param {ReturnType<typeof parseVitestJson>} parsed
 * @param {(file: string) => boolean} predicate
 */
export function summarizeVitestSubset(parsed, predicate) {
  const tests = parsed.tests.filter((test) => predicate(test.file));
  return {
    total: tests.length,
    passed: tests.filter((test) => test.status === 'passed').length,
    failed: tests.filter((test) => test.status === 'failed').length,
  };
}

/**
 * @param {unknown} summary
 */
export function parseCoverageSummary(summary) {
  if (!summary || typeof summary !== 'object') {
    throw new Error('coverage-summary.json is missing or invalid.');
  }
  const data = /** @type {Record<string, any>} */ (summary);
  const files = Object.keys(data)
    .filter((key) => key !== 'total')
    .sort();
  return {
    total: normalizeCoverageMetrics(data.total),
    files: files.map((file) => ({
      file,
      ...normalizeCoverageMetrics(data[file]),
    })),
  };
}

/**
 * @param {any} metrics
 */
function normalizeCoverageMetrics(metrics) {
  return {
    statements: pct(metrics?.statements),
    branches: pct(metrics?.branches),
    functions: pct(metrics?.functions),
    lines: pct(metrics?.lines),
  };
}

/**
 * @param {any} metric
 */
function pct(metric) {
  if (!metric || typeof metric.pct !== 'number') {
    return 'n/a';
  }
  return `${metric.pct}%`;
}

/**
 * @param {object} report
 */
export function formatVerificationReport(report) {
  const meta = report.metadata ?? {};
  const checks = Array.isArray(report.checks) ? report.checks : [];
  const tests = Array.isArray(report.tests) ? report.tests : [];
  const coverage = report.coverage;

  const lines = [
    '# Verification report',
    '',
    'Generated from live workspace commands. Counts and coverage percentages are parsed from tool output.',
    '',
    '## Environment',
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| Runner | ${escapeMarkdownCell(meta.runner)} |`,
    `| OS/arch | ${escapeMarkdownCell(`${meta.os ?? ''} / ${meta.arch ?? ''}`)} |`,
    `| Node | ${escapeMarkdownCell(meta.node)} |`,
    `| pnpm | ${escapeMarkdownCell(meta.pnpm)} |`,
    `| Chromium | ${escapeMarkdownCell(meta.chromium)} |`,
    `| Base SHA | ${escapeMarkdownCell(meta.baseSha)} |`,
    `| Head SHA | ${escapeMarkdownCell(meta.headSha)} |`,
    `| Timestamp | ${escapeMarkdownCell(meta.timestamp)} |`,
    '',
    '## Checks',
    '',
    '| Check | Status | Duration |',
    '| --- | --- | --- |',
  ];

  for (const check of checks) {
    lines.push(
      `| ${escapeMarkdownCell(check.name)} | ${escapeMarkdownCell(check.status)} | ${escapeMarkdownCell(formatDuration(check.durationMs ?? 0))} |`,
    );
  }

  lines.push(
    '',
    '## Tests',
    '',
    '| Suite | Passed | Failed | Total |',
    '| --- | --- | --- | --- |',
  );

  for (const suite of tests) {
    lines.push(
      `| ${escapeMarkdownCell(suite.name)} | ${escapeMarkdownCell(suite.passed)} | ${escapeMarkdownCell(suite.failed)} | ${escapeMarkdownCell(suite.total)} |`,
    );
  }

  lines.push('', '## Code coverage (`@acme-ds/ui`)', '');

  if (!coverage) {
    lines.push('Coverage summary was not produced.', '');
  } else {
    lines.push(
      '| File | Statements | Branches | Functions | Lines |',
      '| --- | --- | --- | --- | --- |',
      `| total | ${coverage.total.statements} | ${coverage.total.branches} | ${coverage.total.functions} | ${coverage.total.lines} |`,
    );
    for (const file of coverage.files) {
      lines.push(
        `| ${escapeMarkdownCell(shortenCoveragePath(file.file))} | ${file.statements} | ${file.branches} | ${file.functions} | ${file.lines} |`,
      );
    }
    lines.push('');
  }

  const failedChecks = checks.filter((check) => check.status !== 'passed');
  const failedTests = tests.filter((suite) => suite.failed > 0);
  lines.push('## Result', '');
  if (failedChecks.length === 0 && failedTests.length === 0) {
    lines.push('All recorded checks and tests passed.');
  } else {
    lines.push('One or more checks or tests failed. See the tables above.');
  }
  lines.push('');
  return lines.join('\n');
}

/**
 * @param {string} file
 */
function shortenCoveragePath(file) {
  const marker = 'packages/ui/';
  const index = file.replaceAll('\\', '/').lastIndexOf(marker);
  if (index >= 0) {
    return file.replaceAll('\\', '/').slice(index);
  }
  return file;
}
