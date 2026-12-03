#!/usr/bin/env node
// Static server that behaves like GitHub Pages, for checking a build locally.
//   node scripts/serve.mjs [--base /tale-drop] [--port 4173] [--dir apps/shell/build]
// Directories serve index.html, "/games/foo" redirects to "/games/foo/",
// anything missing (or outside the base path) gets 404.html with status 404.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = '/' + (opt('--base', process.env.BASE_PATH ?? '') ?? '').replace(/^\/+|\/+$/g, '');
const prefix = base === '/' ? '' : base;
const port = Number(opt('--port', 4173));
const dir = join(root, opt('--dir', 'apps/shell/build'));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function notFound(res) {
  const page = join(dir, '404.html');
  res.writeHead(404, { 'content-type': TYPES['.html'] });
  res.end(existsSync(page) ? readFileSync(page) : 'Not found');
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://local');
  let path = decodeURIComponent(url.pathname);
  if (prefix) {
    if (path !== prefix && !path.startsWith(prefix + '/')) return notFound(res);
    path = path.slice(prefix.length) || '/';
  }
  const file = normalize(join(dir, path));
  if (!file.startsWith(dir)) return notFound(res);
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!url.pathname.endsWith('/')) {
      res.writeHead(301, { location: url.pathname + '/' + url.search });
      return res.end();
    }
    const index = join(file, 'index.html');
    if (existsSync(index)) {
      res.writeHead(200, { 'content-type': TYPES['.html'] });
      return res.end(readFileSync(index));
    }
    return notFound(res);
  }
  if (existsSync(file)) {
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    return res.end(readFileSync(file));
  }
  // Pages also serves "foo.html" for "/foo".
  if (existsSync(file + '.html')) {
    res.writeHead(200, { 'content-type': TYPES['.html'] });
    return res.end(readFileSync(file + '.html'));
  }
  notFound(res);
}).listen(port, () => {
  console.log(`Serving ${dir.replace(root + '/', '')} at http://localhost:${port}${prefix}/`);
});
