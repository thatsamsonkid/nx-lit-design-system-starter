import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { get as httpGet } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { PNG } from 'pngjs';
import { escapeHtml } from './lib/escape.mjs';
import { diffPngBuffers, encodePng } from './lib/png-diff.mjs';
import {
  artifactPutEndpoint,
  formatGhApiError,
  truncateGhStdout,
  validatePullRequestForPublish,
} from './lib/publish-pr-artifact.mjs';
import { serveStatic } from './lib/static-server.mjs';
import {
  extractExportedGlobals,
  formatGlobals,
  resolveStoryGlobals,
} from './lib/storybook-globals.mjs';
import {
  formatVerificationReport,
  parseCoverageSummary,
  parseVitestJson,
} from './lib/verification-format.mjs';
import { renderVisualDiffHtml } from './lib/visual-diff-html.mjs';

describe('escapeHtml', () => {
  test('escapes markup used in story titles, ids, refs, and SHAs', () => {
    const raw = `<script>alert("xss")</script> &'`;
    assert.equal(
      escapeHtml(raw),
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp;&#39;',
    );
  });
});

describe('visual diff HTML', () => {
  test('escapes untrusted story metadata and keeps the slider markup', () => {
    const html = renderVisualDiffHtml({
      summary: { changed: 1, added: 0, removed: 0, unchanged: 0 },
      metadata: {
        baseRef: 'origin/main',
        headRef: 'HEAD',
        baseSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        headSha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
        chromium: 'Chromium',
        os: 'linux',
        arch: 'x64',
        node: 'v24.0.0',
        pnpm: '12.30.1',
        viewport: '1280x800 @1x',
        timestamp: '2026-12-23T00:00:00.000Z',
      },
      stories: [
        {
          id: 'components-button--primary"><img src=x onerror=alert(1)>',
          title: 'Components/<Button>',
          name: 'Primary & "quoted"',
          status: 'changed',
          mismatchPercent: 1.25,
          baseImage: 'data:image/png;base64,aaa',
          headImage: 'data:image/png;base64,bbb',
          diffImage: 'data:image/png;base64,ccc',
        },
      ],
    });

    assert.match(html, /data-slider/);
    assert.match(html, /Before and after slider/);
    assert.match(html, /visual-diff-shots/);
    assert.equal(html.split('data:image/png;base64,aaa').length - 1, 1);
    assert.equal(html.split('data:image/png;base64,bbb').length - 1, 1);
    assert.doesNotMatch(html, /<script>alert/);
    assert.doesNotMatch(html, /<Button>/);
    assert.match(html, /Components\/&lt;Button&gt;/);
    assert.match(html, /Primary &amp; &quot;quoted&quot;/);
    assert.match(
      html,
      /components-button--primary&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;/,
    );
  });
});

describe('verification report formatting', () => {
  test('parses sample Vitest and coverage JSON without hardcoded live counts', () => {
    const vitest = parseVitestJson({
      numTotalTests: 3,
      numPassedTests: 2,
      numFailedTests: 1,
      testResults: [
        {
          name: '/repo/packages/ui/src/button/ds-button.browser.test.ts',
          assertionResults: [
            { fullName: 'renders', status: 'passed' },
            { fullName: 'fails', status: 'failed' },
          ],
        },
        {
          name: '/repo/packages/ui/src/exports.node.test.ts',
          assertionResults: [{ fullName: 'exports', status: 'passed' }],
        },
      ],
    });
    assert.equal(vitest.total, 3);
    assert.equal(vitest.passed, 2);
    assert.equal(vitest.failed, 1);

    const coverage = parseCoverageSummary({
      total: {
        statements: { pct: 91.2 },
        branches: { pct: 80 },
        functions: { pct: 88.5 },
        lines: { pct: 91.2 },
      },
      '/repo/packages/ui/src/button/ds-button.ts': {
        statements: { pct: 97.5 },
        branches: { pct: 90 },
        functions: { pct: 100 },
        lines: { pct: 97.5 },
      },
    });

    const markdown = formatVerificationReport({
      metadata: {
        runner: 'local',
        os: 'linux',
        arch: 'x64',
        node: 'v24.24.0',
        pnpm: '12.30.1',
        chromium: 'Chromium',
        baseSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        headSha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
        timestamp: '2026-12-23T00:00:00.000Z',
      },
      checks: [
        { name: 'build', status: 'passed', durationMs: 1200 },
        { name: 'lint', status: 'failed', durationMs: 400 },
      ],
      tests: [
        { name: '@acme-ds/ui Chromium', passed: 1, failed: 1, total: 2 },
        { name: '@acme-ds/ui Node', passed: 1, failed: 0, total: 1 },
      ],
      coverage,
    });

    assert.match(markdown, /\| Runner \| local \|/);
    assert.match(markdown, /\| lint \| failed \| 400ms \|/);
    assert.match(markdown, /\| @acme-ds\/ui Chromium \| 1 \| 1 \| 2 \|/);
    assert.match(markdown, /ds-button\.ts/);
    assert.match(markdown, /97\.5%/);
    assert.match(markdown, /One or more checks or tests failed/);
  });
});

describe('publisher guards', () => {
  const expected = {
    baseSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    headSha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  };

  const openSameRepo = {
    state: 'open',
    head: {
      sha: expected.headSha,
      repo: { full_name: 'example/starter' },
    },
    base: {
      sha: expected.baseSha,
      repo: { full_name: 'example/starter' },
    },
  };

  test('accepts an open same-repo pull request with matching SHAs', () => {
    assert.doesNotThrow(() =>
      validatePullRequestForPublish(openSameRepo, expected),
    );
  });

  test('rejects a closed pull request', () => {
    assert.throws(
      () =>
        validatePullRequestForPublish(
          { ...openSameRepo, state: 'closed' },
          expected,
        ),
      /state is 'closed'/,
    );
  });

  test('rejects a fork pull request', () => {
    assert.throws(
      () =>
        validatePullRequestForPublish(
          {
            ...openSameRepo,
            head: {
              sha: expected.headSha,
              repo: { full_name: 'contributor/starter' },
            },
          },
          expected,
        ),
      /fork pull requests/,
    );
  });

  test('rejects a SHA mismatch', () => {
    assert.throws(
      () =>
        validatePullRequestForPublish(openSameRepo, {
          ...expected,
          headSha: 'cccccccccccccccccccccccccccccccccccccccc',
        }),
      /stale artifacts/,
    );
  });
});

describe('publisher error logging and URL encoding', () => {
  test('truncates large echoed stdout while keeping status and stderr visible', () => {
    const html = `<html>${'x'.repeat(2000)}</html>`;
    assert.equal(truncateGhStdout('short'), 'short');
    assert.match(truncateGhStdout(html), /truncated/);
    assert.ok(truncateGhStdout(html).length < html.length);

    const message = formatGhApiError(
      {
        status: 422,
        stderr: 'HTTP 422: Unprocessable Entity',
        stdout: html,
      },
      ['--method', 'PUT', 'repos/example/starter/pulls/1/artifacts/visual-diff'],
    );
    assert.match(message, /status 422/);
    assert.match(message, /HTTP 422: Unprocessable Entity/);
    assert.match(message, /truncated/);
    assert.doesNotMatch(message, /x{600}/);
  });

  test('encodes the artifact name path segment', () => {
    assert.equal(
      artifactPutEndpoint('example/starter', 12, 'visual diff'),
      'repos/example/starter/pulls/12/artifacts/visual%20diff',
    );
  });
});

describe('visual diff globals', () => {
  test('formats Storybook globals metadata for iframe query params', () => {
    assert.equal(formatGlobals({ theme: 'dark' }), 'theme:dark');
    assert.equal(formatGlobals(undefined), '');
  });

  test('reads story globals from CSF when Storybook 11 index.json omits them', () => {
    const source = `
export const Primary: Story = {
  args: { 'default-slot': 'Primary' },
};

export const DarkTheme: Story = {
  args: {
    'default-slot': 'Dark theme',
  },
  globals: {
    theme: 'dark',
  },
};
`;
    assert.deepEqual(extractExportedGlobals(source, 'DarkTheme'), {
      theme: 'dark',
    });
    assert.equal(extractExportedGlobals(source, 'Primary'), undefined);
    assert.equal(
      formatGlobals(
        resolveStoryGlobals('/missing-storybook', {
          exportName: 'DarkTheme',
          name: 'Dark Theme',
          id: 'components-button--dark-theme',
        }),
      ),
      '',
    );
  });

  test('reuses cached CSF file contents when fileCache is provided', () => {
    const fileCache = new Map([
      [
        '/virtual/src/button.stories.ts',
        `export const Dark = { globals: { theme: 'dark' } };`,
      ],
    ]);
    assert.deepEqual(
      resolveStoryGlobals(
        '/virtual',
        {
          importPath: './src/button.stories.ts',
          exportName: 'Dark',
        },
        fileCache,
      ),
      { theme: 'dark' },
    );
  });
});

function makeSolidPng(width, height, rgba) {
  const png = new PNG({ width, height });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = rgba[0];
    png.data[i + 1] = rgba[1];
    png.data[i + 2] = rgba[2];
    png.data[i + 3] = rgba[3];
  }
  return encodePng(png);
}

describe('diffPngBuffers', () => {
  test('short-circuits byte-identical PNG buffers without re-encoding', () => {
    const shot = makeSolidPng(12, 8, [30, 60, 90, 255]);
    const copy = Buffer.from(shot);
    const result = diffPngBuffers(shot, copy);
    assert.equal(result.width, 12);
    assert.equal(result.height, 8);
    assert.equal(result.mismatchedPixels, 0);
    assert.equal(result.mismatchPercent, 0);
    assert.equal(result.diffPng, shot);
  });

  test('returns present buffer directly for added or removed screenshots', () => {
    const shot = makeSolidPng(10, 6, [200, 100, 50, 255]);
    const added = diffPngBuffers(null, shot);
    assert.equal(added.width, 10);
    assert.equal(added.height, 6);
    assert.equal(added.mismatchedPixels, 60);
    assert.equal(added.mismatchPercent, 100);
    assert.equal(added.diffPng, shot);
  });

  test('detects pixel differences when PNG buffers differ', () => {
    const base = makeSolidPng(4, 4, [0, 0, 0, 255]);
    const head = makeSolidPng(4, 4, [255, 255, 255, 255]);
    const diff = diffPngBuffers(base, head);
    assert.equal(diff.width, 4);
    assert.equal(diff.height, 4);
    assert.equal(diff.mismatchedPixels, 16);
    assert.equal(diff.mismatchPercent, 100);
    assert.ok(Buffer.isBuffer(diff.diffPng));
  });
});

describe('serveStatic', () => {
  test('serves files with default immutable cache headers and supports subpath + 404 fallback', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'acme-ds-static-'));
    try {
      writeFileSync(join(dir, 'index.html'), '<h1>Home</h1>', 'utf8');
      writeFileSync(join(dir, '404.html'), '<h1>Missing</h1>', 'utf8');

      const rootServer = await serveStatic(dir);
      try {
        const res = await fetch(`${rootServer.origin}/`);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('cache-control'), 'public, max-age=3600, immutable');
        assert.equal(await res.text(), '<h1>Home</h1>');

        const missing = await fetch(`${rootServer.origin}/nope`);
        assert.equal(missing.status, 404);
      } finally {
        await rootServer.close();
      }

      const subServer = await serveStatic(dir, {
        basePath: '/subpath/',
        fallback404: true,
        cacheControl: 'no-store',
      });
      try {
        const redirect = await fetch(`${subServer.origin}/subpath`, { redirect: 'manual' });
        assert.equal(redirect.status, 302);
        assert.equal(redirect.headers.get('location'), '/subpath/');

        const outside = await fetch(`${subServer.origin}/index.html`);
        assert.equal(outside.status, 404);

        const home = await fetch(`${subServer.origin}/subpath/`);
        assert.equal(home.status, 200);
        assert.equal(home.headers.get('cache-control'), 'no-store');
        assert.equal(await home.text(), '<h1>Home</h1>');

        const fallback = await fetch(`${subServer.origin}/subpath/does-not-exist`);
        assert.equal(fallback.status, 404);
        assert.equal(await fallback.text(), '<h1>Missing</h1>');

        const { hostname, port } = new URL(subServer.origin);
        const traversalStatus = await new Promise((resolve, reject) => {
          httpGet(
            { hostname, port, path: '/subpath/..%2f..%2fetc/passwd' },
            (res) => {
              res.resume();
              resolve(res.statusCode);
            },
          ).on('error', reject);
        });
        assert.equal(traversalStatus, 403);
      } finally {
        await subServer.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
