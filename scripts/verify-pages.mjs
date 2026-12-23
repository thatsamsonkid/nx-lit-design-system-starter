#!/usr/bin/env node
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const workspaceRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const pagesDir = join(workspaceRoot, 'dist/pages');
const cem = JSON.parse(
  readFileSync(join(workspaceRoot, 'packages/ui/custom-elements.json'), 'utf8'),
);
const basePath = '/nx-lit-design-system-starter/';

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function servePages(rootDir, prefix) {
  const root = resolve(rootDir);
  const server = createServer((request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === prefix.slice(0, -1)) {
        response.writeHead(302, { location: prefix });
        response.end();
        return;
      }
      if (!pathname.startsWith(prefix)) {
        response.writeHead(404);
        response.end('Not found');
        return;
      }

      const relativePath = pathname.slice(prefix.length - 1) || '/';
      const unsafePath = normalize(join(root, relativePath));
      if (unsafePath !== root && !unsafePath.startsWith(root + sep)) {
        response.writeHead(403);
        response.end('Forbidden');
        return;
      }

      let filePath = unsafePath;
      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = join(filePath, 'index.html');
      }
      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        const fallback = join(root, '404.html');
        if (existsSync(fallback)) {
          response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
          createReadStream(fallback).pipe(response);
          return;
        }
        response.writeHead(404);
        response.end('Not found');
        return;
      }

      const type = MIME_TYPES[extname(filePath)] ?? 'application/octet-stream';
      response.writeHead(200, { 'content-type': type });
      createReadStream(filePath).pipe(response);
    } catch {
      response.writeHead(500);
      response.end('Server error');
    }
  });

  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Failed to bind Pages server.'));
        return;
      }
      resolvePromise({
        origin: `http://127.0.0.1:${address.port}`,
        close: () =>
          new Promise((closeResolve, closeReject) => {
            server.close((error) => {
              if (error) closeReject(error);
              else closeResolve();
            });
          }),
      });
    });
  });
}

function declarationFor(tagName) {
  for (const module of cem.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      if (declaration.tagName === tagName) {
        return declaration;
      }
    }
  }
  throw new Error(`Missing CEM declaration for ${tagName}`);
}

async function collectPageIssues(page, url) {
  const consoleErrors = [];
  const failedRequests = [];

  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    consoleErrors.push(error.message);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      failedRequests.push(`${response.status()} ${response.url()}`);
    }
  });
  page.on('requestfailed', (request) => {
    failedRequests.push(`failed ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`);
  });

  const response = await page.goto(url, { waitUntil: 'networkidle' });
  return { response, consoleErrors, failedRequests };
}

async function main() {
  const required = [
    '.nojekyll',
    'index.html',
    'tokens/index.html',
    'components/ds-button/index.html',
    '404.html',
    'storybook/index.html',
  ];

  for (const relative of required) {
    assert(existsSync(join(pagesDir, relative)), `Missing ${relative} in ${pagesDir}`);
  }

  const server = await servePages(pagesDir, basePath);
  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    const routes = ['', 'tokens/', 'components/ds-button/', 'storybook/'];
    for (const route of routes) {
      const fresh = await browser.newPage();
      const url = `${server.origin}${basePath}${route}`;
      const { response, consoleErrors, failedRequests } = await collectPageIssues(fresh, url);
      assert(response && response.ok(), `Expected 200 for ${url}, got ${response?.status()}`);
      assert(consoleErrors.length === 0, `Console errors on ${url}: ${consoleErrors.join(' | ')}`);
      assert(
        failedRequests.length === 0,
        `Failed requests on ${url}: ${failedRequests.join(' | ')}`,
      );
      await fresh.close();
    }

    const buttonPage = await browser.newPage();
    const buttonUrl = `${server.origin}${basePath}components/ds-button/`;
    const buttonVisit = await collectPageIssues(buttonPage, buttonUrl);
    assert(buttonVisit.response?.ok(), `ds-button page failed: ${buttonVisit.response?.status()}`);

    const declaration = declarationFor('ds-button');
    const expected = {
      attributes: (declaration.attributes ?? []).map((item) => item.name),
      events: (declaration.events ?? []).map((item) => item.name),
      slots: (declaration.slots ?? []).map((item) => (item.name === '' ? '(default)' : item.name)),
      'css-parts': (declaration.cssParts ?? []).map((item) => item.name),
      'css-properties': (declaration.cssProperties ?? []).map((item) => item.name),
    };

    for (const [api, names] of Object.entries(expected)) {
      const rendered = await buttonPage.$$eval(
        `[data-api="${api}"] [data-name]`,
        (rows) => rows.map((row) => row.getAttribute('data-name')),
      );
      assert(
        JSON.stringify(rendered) === JSON.stringify(names),
        `${api} rows ${JSON.stringify(rendered)} did not match CEM ${JSON.stringify(names)}`,
      );
    }

    const host = buttonPage.locator('#docs-demo-button');
    await host.waitFor();
    const hasShadow = await host.evaluate((element) => Boolean(element.shadowRoot));
    assert(hasShadow, 'Live ds-button did not render Shadow DOM');

    const presses = [];
    await buttonPage.exposeFunction('recordPress', (detail) => {
      presses.push(detail);
    });
    await buttonPage.evaluate(() => {
      document.body.addEventListener('ds-press', (event) => {
        window.recordPress(event.detail?.originalEvent?.type ?? 'unknown');
      });
    });

    await buttonPage.getByRole('button', { name: 'Press me' }).click();
    await buttonPage.getByRole('button', { name: 'Press me' }).focus();
    await buttonPage.keyboard.press('Enter');
    await buttonPage.keyboard.press(' ');

    assert(presses.length >= 3, `Expected click/keyboard ds-press events, got ${presses.length}`);
    assert(
      buttonVisit.consoleErrors.length === 0,
      `Console errors on ds-button page: ${buttonVisit.consoleErrors.join(' | ')}`,
    );

    const overview = await browser.newPage();
    await overview.goto(`${server.origin}${basePath}`, { waitUntil: 'networkidle' });
    await overview.locator('docs-nav a', { hasText: 'Storybook' }).click();
    await overview.waitForURL(`**${basePath}storybook/**`);
    assert(
      (await overview.title()).toLowerCase().includes('storybook'),
      `Storybook nav from overview did not load Storybook, title=${await overview.title()}`,
    );
    await overview.close();

    const storybook = await browser.newPage();
    const storybookUrl = `${server.origin}${basePath}storybook/`;
    const storybookVisit = await collectPageIssues(storybook, storybookUrl);
    assert(storybookVisit.response?.ok(), `Storybook failed: ${storybookVisit.response?.status()}`);
    await storybook.waitForSelector('#storybook-preview-iframe, #root, body', {
      state: 'attached',
    });
    assert(
      storybookVisit.consoleErrors.length === 0,
      `Storybook console errors: ${storybookVisit.consoleErrors.join(' | ')}`,
    );
    assert(
      storybookVisit.failedRequests.length === 0,
      `Storybook failed requests: ${storybookVisit.failedRequests.join(' | ')}`,
    );

    console.log('Pages subpath verification passed.');
  } finally {
    await browser.close();
    await server.close();
  }
}

await main();
