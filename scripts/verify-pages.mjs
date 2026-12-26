#!/usr/bin/env node
import { createReadStream, existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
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

function isWithinRoot(targetPath, root) {
  return targetPath === root || targetPath.startsWith(root + sep);
}

function streamFile(filePath, statusCode, contentType, response) {
  const stream = createReadStream(filePath);
  stream.once('open', () => {
    response.writeHead(statusCode, { 'content-type': contentType });
    stream.pipe(response);
  });
  stream.once('error', () => {
    if (!response.headersSent) {
      response.writeHead(500);
      response.end('Server error');
    } else {
      response.destroy();
    }
  });
}

function servePages(rootDir, prefix) {
  const resolvedRoot = resolve(rootDir);
  const root = existsSync(resolvedRoot) ? realpathSync(resolvedRoot) : resolvedRoot;
  const server = createServer((request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        response.writeHead(400);
        response.end('Bad request');
        return;
      }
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
      if (!isWithinRoot(unsafePath, root)) {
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
        if (existsSync(fallback) && statSync(fallback).isFile()) {
          const realFallback = realpathSync(fallback);
          if (isWithinRoot(realFallback, root)) {
            streamFile(realFallback, 404, 'text/html; charset=utf-8', response);
            return;
          }
        }
        response.writeHead(404);
        response.end('Not found');
        return;
      }

      const realFilePath = realpathSync(filePath);
      if (!isWithinRoot(realFilePath, root)) {
        response.writeHead(403);
        response.end('Forbidden');
        return;
      }

      const type = MIME_TYPES[extname(realFilePath)] ?? 'application/octet-stream';
      streamFile(realFilePath, 200, type, response);
    } catch {
      if (!response.headersSent) {
        response.writeHead(500);
        response.end('Server error');
      } else {
        response.destroy();
      }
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

function listCemTags() {
  const tags = [];
  for (const module of cem.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      if (declaration.tagName) {
        tags.push(declaration.tagName);
      }
    }
  }
  return tags.sort((left, right) => left.localeCompare(right));
}

const CHILD_TAG_PARENT = {
  'ds-accordion-item': 'ds-accordion',
  'ds-list-item': 'ds-list',
  'ds-radio': 'ds-radio-group',
  'ds-option': 'ds-select',
  'ds-option-group': 'ds-select',
  'ds-tab': 'ds-tabs',
  'ds-tab-panel': 'ds-tabs',
};

function listComponentPageTags() {
  return [...new Set(listCemTags().map((tag) => CHILD_TAG_PARENT[tag] ?? tag))].sort(
    (left, right) => left.localeCompare(right),
  );
}

async function assertVisitOk(browser, url) {
  const fresh = await browser.newPage();
  const { response, consoleErrors, failedRequests } = await collectPageIssues(fresh, url);
  assert(response && response.ok(), `Expected 200 for ${url}, got ${response?.status()}`);
  assert(consoleErrors.length === 0, `Console errors on ${url}: ${consoleErrors.join(' | ')}`);
  assert(
    failedRequests.length === 0,
    `Failed requests on ${url}: ${failedRequests.join(' | ')}`,
  );
  await fresh.close();
}

async function visibleThemeToggle(page) {
  const toggles = page.locator('[data-theme-toggle]');
  const count = await toggles.count();
  for (let index = 0; index < count; index += 1) {
    const toggle = toggles.nth(index);
    if (await toggle.isVisible()) {
      return toggle;
    }
  }
  throw new Error('No visible theme toggle found.');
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
  const componentPages = listComponentPageTags();
  const cemTags = listCemTags();
  const required = [
    '.nojekyll',
    'index.html',
    'tokens/index.html',
    'components/index.html',
    ...componentPages.map((tag) => `components/${tag}/index.html`),
    '404.html',
    'storybook/index.html',
  ];

  for (const relative of required) {
    assert(existsSync(join(pagesDir, relative)), `Missing ${relative} in ${pagesDir}`);
  }

  const server = await servePages(pagesDir, basePath);
  const browser = await chromium.launch();

  try {
    const routes = [
      '',
      'tokens/',
      'components/',
      ...componentPages.map((tag) => `components/${tag}/`),
      'storybook/',
    ];
    for (const route of routes) {
      await assertVisitOk(browser, `${server.origin}${basePath}${route}`);
    }

    const overview = await browser.newPage();
    const overviewUrl = `${server.origin}${basePath}`;
    const overviewVisit = await collectPageIssues(overview, overviewUrl);
    assert(overviewVisit.response?.ok(), `Overview failed: ${overviewVisit.response?.status()}`);
    await overview.getByRole('heading', { name: 'Acme Design System Starter' }).waitFor();
    await overview.locator('ds-sidebar#docs-sidebar[mode="rail"]').waitFor();
    assert(
      (await overview.locator('ds-card').count()) >= 6,
      'Overview page did not render principle ds-card elements',
    );

    const themeBefore = await overview.evaluate(() => document.documentElement.dataset.theme);
    await (await visibleThemeToggle(overview)).click();
    const themeAfter = await overview.evaluate(() => document.documentElement.dataset.theme);
    assert(
      themeAfter === 'light' || themeAfter === 'dark',
      `Theme toggle did not set data-theme, got ${themeAfter}`,
    );
    assert(themeAfter !== themeBefore, `Theme toggle left data-theme unchanged (${themeAfter})`);
    await (await visibleThemeToggle(overview)).click();
    const themeRestored = await overview.evaluate(() => document.documentElement.dataset.theme);
    assert(
      themeRestored === themeBefore,
      `Theme toggle did not restore ${themeBefore}, got ${themeRestored}`,
    );

    await overview.locator('docs-nav a', { hasText: 'Storybook' }).click();
    await overview.waitForURL(`**${basePath}storybook/**`);
    assert(
      (await overview.title()).toLowerCase().includes('storybook'),
      `Storybook nav from overview did not load Storybook, title=${await overview.title()}`,
    );
    await overview.close();

    const matrix = await browser.newPage();
    const matrixUrl = `${server.origin}${basePath}components/`;
    const matrixVisit = await collectPageIssues(matrix, matrixUrl);
    assert(matrixVisit.response?.ok(), `Components index failed: ${matrixVisit.response?.status()}`);
    const renderedTags = await matrix.$$eval('[data-component-tag]', (nodes) =>
      nodes.map((node) => node.getAttribute('data-component-tag')),
    );
    assert(
      JSON.stringify(renderedTags) === JSON.stringify(cemTags),
      `Components matrix ${JSON.stringify(renderedTags)} did not match CEM ${JSON.stringify(cemTags)}`,
    );
    const matrixDescriptions = await matrix.$$eval('[data-component-tag] p', (nodes) =>
      nodes.map((node) => node.textContent ?? ''),
    );
    assert(
      matrixDescriptions.every((text) => !text.includes('`')),
      `Components matrix still shows literal backticks: ${matrixDescriptions.filter((text) => text.includes('`')).join(' | ')}`,
    );
    await matrix.locator('[data-component-search] input').fill('checkbox');
    const filteredTags = await matrix.$$eval('[data-component-tag]', (nodes) =>
      nodes.map((node) => node.getAttribute('data-component-tag')),
    );
    assert(
      filteredTags.includes('ds-checkbox') && !filteredTags.includes('ds-button'),
      `Search filter failed, visible tags=${JSON.stringify(filteredTags)}`,
    );
    assert(
      matrixVisit.consoleErrors.length === 0,
      `Console errors on components index: ${matrixVisit.consoleErrors.join(' | ')}`,
    );
    await matrix.close();

    const buttonPage = await browser.newPage();
    const buttonUrl = `${server.origin}${basePath}components/ds-button/`;
    const buttonVisit = await collectPageIssues(buttonPage, buttonUrl);
    assert(buttonVisit.response?.ok(), `ds-button page failed: ${buttonVisit.response?.status()}`);

    await buttonPage.getByRole('tab', { name: 'API' }).click();
    await buttonPage.locator('ds-tab[name="api"][aria-selected="true"]').waitFor();
    await buttonPage.getByRole('tab', { name: 'Usage' }).click();
    await buttonPage.locator('ds-tab[name="usage"][aria-selected="true"]').waitFor();
    await buttonPage.getByRole('tab', { name: 'Examples' }).click();
    await buttonPage.locator('ds-tab[name="examples"][aria-selected="true"]').waitFor();
    await buttonPage.locator('ds-tab[name="examples"]').focus();
    await buttonPage.keyboard.press('ArrowRight');
    await buttonPage.locator('ds-tab[name="api"][aria-selected="true"]').waitFor();
    await buttonPage.keyboard.press('ArrowLeft');
    await buttonPage.locator('ds-tab[name="examples"][aria-selected="true"]').waitFor();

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
      !(await buttonPage.locator('.snippet-note').isVisible()),
      'Vanilla snippet tab should hide the Angular note',
    );
    await buttonPage.locator('[data-snippet-tab="angular"]').click();
    await buttonPage.locator('[data-snippet-tab="angular"][aria-selected="true"]').waitFor();
    const buttonAngular = await buttonPage.locator('[data-snippet-panel="angular"]').innerText();
    assert(
      buttonAngular.includes('CUSTOM_ELEMENTS_SCHEMA') &&
        buttonAngular.includes("import('@acme-ds/ui/button/define')"),
      'ds-button Angular snippet missing unwrapped SSR-safe pattern',
    );
    const buttonNote = await buttonPage.locator('.snippet-note').innerText();
    assert(!buttonNote.includes('`'), `ds-button Angular note still has backticks: ${buttonNote}`);
    assert(
      (await buttonPage.locator('.lede').innerText()).includes('`') === false,
      'ds-button summary still has literal backticks',
    );
    await buttonPage.locator('[data-snippet-tab="vanilla"]').click();
    await buttonPage.locator('[data-snippet-tab="vanilla"][aria-selected="true"]').waitFor();
    const buttonVanilla = await buttonPage.locator('[data-snippet-panel="vanilla"]').innerText();
    assert(
      buttonVanilla.includes('@acme-ds/ui/button/define'),
      'ds-button Vanilla snippet missing define import',
    );

    await buttonPage.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await buttonPage.locator('[data-copy-snippet]').click();
    await buttonPage.locator('[data-copy-status]', { hasText: 'Copied' }).waitFor();

    assert(
      buttonVisit.consoleErrors.length === 0,
      `Console errors on ds-button page: ${buttonVisit.consoleErrors.join(' | ')}`,
    );
    await buttonPage.close();

    const checkboxPage = await browser.newPage();
    const checkboxUrl = `${server.origin}${basePath}components/ds-checkbox/`;
    const checkboxVisit = await collectPageIssues(checkboxPage, checkboxUrl);
    assert(
      checkboxVisit.response?.ok(),
      `ds-checkbox page failed: ${checkboxVisit.response?.status()}`,
    );
    await checkboxPage.locator('[data-snippet-tab="angular"]').click();
    await checkboxPage.locator('[data-snippet-tab="angular"][aria-selected="true"]').waitFor();
    const checkboxAngular = await checkboxPage.locator('[data-snippet-panel="angular"]').innerText();
    assert(
      checkboxAngular.includes('DsCheckboxDirective') &&
        checkboxAngular.includes('[formField]') &&
        checkboxAngular.includes("import('@acme-ds/ui/checkbox/define')"),
      'ds-checkbox Angular snippet missing Signal Forms directive usage',
    );
    const checkboxNote = await checkboxPage.locator('.snippet-note').innerText();
    assert(
      !checkboxNote.includes('`'),
      `ds-checkbox Angular note still has backticks: ${checkboxNote}`,
    );
    await checkboxPage.locator('[data-snippet-tab="vanilla"]').click();
    await checkboxPage.locator('[data-snippet-tab="vanilla"][aria-selected="true"]').waitFor();
    const checkboxVanilla = await checkboxPage.locator('[data-snippet-panel="vanilla"]').innerText();
    assert(
      checkboxVanilla.includes('@acme-ds/ui/checkbox/define'),
      'ds-checkbox Vanilla snippet missing define import',
    );
    await checkboxPage.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await checkboxPage.locator('[data-copy-snippet]').click();
    await checkboxPage.locator('[data-copy-status]', { hasText: 'Copied' }).waitFor();
    assert(
      checkboxVisit.consoleErrors.length === 0,
      `Console errors on ds-checkbox page: ${checkboxVisit.consoleErrors.join(' | ')}`,
    );
    await checkboxPage.close();

    const textareaPage = await browser.newPage();
    const textareaUrl = `${server.origin}${basePath}components/ds-textarea/`;
    const textareaVisit = await collectPageIssues(textareaPage, textareaUrl);
    assert(
      textareaVisit.response?.ok(),
      `ds-textarea page failed: ${textareaVisit.response?.status()}`,
    );
    await textareaPage.locator('[data-snippet-tab="angular"]').click();
    await textareaPage.locator('[data-snippet-tab="angular"][aria-selected="true"]').waitFor();
    const textareaAngular = await textareaPage.locator('[data-snippet-panel="angular"]').innerText();
    assert(
      textareaAngular.includes('DsTextareaDirective') &&
        textareaAngular.includes('[formField]') &&
        textareaAngular.includes("import('@acme-ds/ui/textarea/define')"),
      'ds-textarea Angular snippet missing Signal Forms directive usage',
    );
    const textareaNote = await textareaPage.locator('.snippet-note').innerText();
    assert(
      !textareaNote.includes('`'),
      `ds-textarea Angular note still has backticks: ${textareaNote}`,
    );
    await textareaPage.locator('[data-snippet-tab="vanilla"]').click();
    await textareaPage.locator('[data-snippet-tab="vanilla"][aria-selected="true"]').waitFor();
    const textareaVanilla = await textareaPage.locator('[data-snippet-panel="vanilla"]').innerText();
    assert(
      textareaVanilla.includes('@acme-ds/ui/textarea/define'),
      'ds-textarea Vanilla snippet missing define import',
    );
    const textareaHost = textareaPage.locator('#docs-demo-textarea');
    await textareaHost.waitFor();
    const textareaHasShadow = await textareaHost.evaluate((element) =>
      Boolean(element.shadowRoot),
    );
    assert(textareaHasShadow, 'Live ds-textarea did not render Shadow DOM');
    assert(
      textareaVisit.consoleErrors.length === 0,
      `Console errors on ds-textarea page: ${textareaVisit.consoleErrors.join(' | ')}`,
    );
    await textareaPage.close();

    const prerenderHtml = readFileSync(join(pagesDir, 'index.html'), 'utf8');
    const prerenderMobileBar = prerenderHtml.match(/<div[^>]*class="mobile-bar"[^>]*>/);
    assert(prerenderMobileBar, 'Prerendered overview HTML is missing .mobile-bar');
    assert(
      !/\binert\b/.test(prerenderMobileBar[0]),
      `Prerendered closed .mobile-bar should not include inert: ${prerenderMobileBar[0]}`,
    );
    assert(
      !/aria-hidden\s*=\s*["']true["']/.test(prerenderMobileBar[0]),
      `Prerendered closed .mobile-bar should not include aria-hidden="true": ${prerenderMobileBar[0]}`,
    );
    assert(
      /<ds-sidebar\b[^>]*\bid="docs-sidebar"/.test(prerenderHtml),
      'Prerendered overview HTML is missing ds-sidebar#docs-sidebar',
    );
    assert(
      /<ds-card\b/.test(prerenderHtml),
      'Prerendered overview HTML is missing ds-card',
    );

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const mobileUrl = `${server.origin}${basePath}`;
    const mobileVisit = await collectPageIssues(mobile, mobileUrl);
    assert(mobileVisit.response?.ok(), `Mobile overview failed: ${mobileVisit.response?.status()}`);

    const navToggle = mobile.locator('[data-nav-toggle]');
    const navClose = mobile.getByRole('button', { name: 'Close navigation' });
    const mobileBar = mobile.locator('.mobile-bar');
    const sidebar = mobile.locator('ds-sidebar#docs-sidebar');

    await sidebar.waitFor({ state: 'attached' });
    await mobile.waitForFunction(
      () => document.querySelector('ds-sidebar#docs-sidebar')?.getAttribute('mode') === 'drawer',
    );
    assert(
      (await sidebar.getAttribute('mode')) === 'drawer',
      `Mobile sidebar mode should be drawer, got ${await sidebar.getAttribute('mode')}`,
    );

    async function assertDrawerOpen() {
      await mobile.locator('ds-sidebar#docs-sidebar[open]').waitFor({ state: 'attached' });
      await navClose.waitFor();
      assert(
        ((await navToggle.innerText()) ?? '').trim() === 'Menu',
        `Open drawer left [data-nav-toggle] labeled ${JSON.stringify(await navToggle.innerText())}`,
      );
      await mobile.waitForFunction(() => {
        const host = document.querySelector('ds-sidebar#docs-sidebar');
        const dialog = host?.shadowRoot?.querySelector('dialog');
        return dialog instanceof HTMLDialogElement && dialog.open;
      });
      await mobile.waitForFunction(() => {
        const host = document.querySelector('ds-sidebar#docs-sidebar');
        const active = document.activeElement;
        return Boolean(host && active && (host === active || host.contains(active)));
      });
    }

    async function assertDrawerClosed(reason) {
      await mobile.locator('ds-sidebar#docs-sidebar:not([open])').waitFor({ state: 'attached' });
      await mobile.waitForFunction(
        () => document.querySelector('.mobile-bar')?.hasAttribute('inert') !== true,
      );
      assert(
        !(await mobileBar.evaluate((bar) => bar.hasAttribute('inert'))),
        `${reason} did not clear inert on .mobile-bar`,
      );
      assert(
        (await mobileBar.getAttribute('aria-hidden')) !== 'true',
        `${reason} did not clear aria-hidden on .mobile-bar`,
      );
      await mobile.waitForFunction(
        () => document.activeElement?.hasAttribute('data-nav-toggle') === true,
      );
    }

    await navToggle.click();
    await assertDrawerOpen();
    await mobile.keyboard.press('Escape');
    await assertDrawerClosed('Escape');

    await navToggle.click();
    await assertDrawerOpen();
    await navClose.click();
    await assertDrawerClosed('Close button');

    await navToggle.click();
    await assertDrawerOpen();
    await mobile.mouse.click(360, 400);
    await assertDrawerClosed('Backdrop');

    await navToggle.click();
    await assertDrawerOpen();
    await mobile.locator('ds-sidebar#docs-sidebar a', { hasText: 'Tokens' }).click();
    await mobile.waitForURL(`**${basePath}tokens**`);
    await mobile.locator('ds-sidebar#docs-sidebar:not([open])').waitFor({ state: 'attached' });
    await mobile.close();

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
