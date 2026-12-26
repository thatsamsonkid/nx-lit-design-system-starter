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

function streamFile(filePath, statusCode, contentType, response) {
  const stream = createReadStream(filePath);
  stream.once('open', () => {
    response.writeHead(statusCode, {
      'content-type': contentType,
      'cache-control': 'public, max-age=3600, immutable',
    });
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
 * @returns {Promise<{ origin: string, close: () => Promise<void> }>}
 */
export function serveStatic(rootDir) {
  const resolvedRoot = resolve(rootDir);
  const root = existsSync(resolvedRoot) ? realpathSync(resolvedRoot) : resolvedRoot;
  const server = createServer((request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      let relativePath;
      try {
        relativePath = decodeURIComponent(url.pathname);
      } catch {
        response.writeHead(400);
        response.end('Bad request');
        return;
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
