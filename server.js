/**
 * Fabrilife — zero-dependency Node server for the static storefront.
 *
 * Uses only Node built-ins (http/fs/path), so there is nothing to install:
 * "npm start" runs the site immediately.
 *
 * - Serves every page and asset from the project root (or from dist/ after a build).
 * - Exposes a few tiny JSON endpoints an app layer can call.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const DIST = path.join(__dirname, 'dist');
const ROOT = fs.existsSync(DIST) ? DIST : __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; }
}

const catalogue = readJson(path.join(__dirname, 'data', 'products.json'), []);
const categoryTree = readJson(path.join(__dirname, 'data', 'categories.json'), []);

function sendJson(res, code, body) {
  const payload = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(payload) });
  res.end(payload);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  let pathname = decodeURIComponent(url.pathname);

  /* ---------- JSON API ---------- */
  if (pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', name: 'fabrilife', products: catalogue.length });
  }
  if (pathname === '/api/products') {
    const { cat, type, q, limit } = url.searchParams;
    let list = catalogue;
    if (cat) list = list.filter((p) => p.buckets.includes(cat));
    if (type) list = list.filter((p) => p.type === type);
    if (q) {
      const needle = q.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(needle));
    }
    return sendJson(res, 200, { total: list.length, products: list.slice(0, Number(limit) || 60) });
  }
  if (pathname === '/api/categories') {
    return sendJson(res, 200, categoryTree);
  }

  /* ---------- static files ---------- */
  if (pathname.endsWith('/')) pathname += 'index.html';
  const filePath = path.join(ROOT, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': 'max-age=3600'
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
    const notFound = path.join(ROOT, '404.html');
    if (fs.existsSync(notFound)) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(notFound).pipe(res);
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Fabrilife storefront running on http://0.0.0.0:' + PORT);
});
