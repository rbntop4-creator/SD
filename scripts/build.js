/**
 * "build" step: copy the static site into dist/ (the folder a static host or
 * AI Studio preview serves). No bundling needed — the site is plain HTML/CSS/JS.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');

const COPY = ['index.html', 'assets', 'data'];
const PAGES = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const name of PAGES) {
  fs.copyFileSync(path.join(ROOT, name), path.join(OUT, name));
}
for (const name of COPY) {
  const src = path.join(ROOT, name);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(OUT, name), { recursive: true });
}

console.log('Built ' + PAGES.length + ' pages into dist/');
