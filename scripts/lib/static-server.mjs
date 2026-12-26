import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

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

function isWithinRoot(targetPath, root) {
  return targetPath === root || targetPath.startsWith(root + sep);
}

function normalizeBasePath(basePath) {
  if (!basePath || basePath === '/') {
    return '/';
  }
  const withLeading = basePath.startsWith('/') ? basePath : `/${basePath}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function streamFile(filePath, statusCode, contentType, cacheControl, response) {
  const stream = createReadStream(filePath);
  stream.once('open', () => {
    const headers = { 'content-type': contentType };
    if (cacheControl) {
      headers['cache-control'] = cacheControl;
    }
    response.writeHead(statusCode, headers);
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

/**
 * Serve a static directory on an ephemeral localhost port.
 * @param {string} rootDir
 * @param {{ basePath?: string, fallback404?: boolean, cacheControl?: string | null }} [options]
 * @returns {Promise<{ origin: string, close: () => Promise<void> }>}
 */
export function serveStatic(rootDir, options = {}) {
  const prefix = normalizeBasePath(options.basePath ?? '/');
  const fallback404 = options.fallback404 ?? false;
  const cacheControl =
    options.cacheControl === undefined
      ? 'public, max-age=3600, immutable'
      : options.cacheControl;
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

      let relativePath = pathname;
      if (prefix !== '/') {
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
        relativePath = pathname.slice(prefix.length - 1) || '/';
      }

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
        if (fallback404) {
          const fallback = join(root, '404.html');
          if (existsSync(fallback) && statSync(fallback).isFile()) {
            const realFallback = realpathSync(fallback);
            if (isWithinRoot(realFallback, root)) {
              streamFile(
                realFallback,
                404,
                'text/html; charset=utf-8',
                cacheControl,
                response,
              );
              return;
            }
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
      streamFile(realFilePath, 200, type, cacheControl, response);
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
        reject(new Error('Failed to bind static server.'));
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
