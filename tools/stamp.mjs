// Run before each deploy: node tools/stamp.mjs
// Browsers may cache GitHub Pages files for 10 minutes. This writes an import map into
// index.html that gives every script a content hash (?v=...), so after an update a page
// loads one matching set of files instead of a mix of old and new ones.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
// the layout files, with their hashes (js/layouts-index.js is written first, so it is hashed too)
const lay = {}, totals = {}; // totals: how many things to find each layout really holds
try { for (const f of readdirSync(join(root, 'layouts')).sort()) if (f.endsWith('.json')) lay[f.slice(0, -5)] = 'layouts/' + f; } catch { /* none yet */ } // (fetched fresh when online: the editor publishes them on their own)
for (const [id, f] of Object.entries(lay)) totals[id] = JSON.parse(readFileSync(join(root, f), 'utf8')).targets.filter(Boolean).length;
writeFileSync(join(root, 'js', 'layouts-index.js'), '// Written by tools/stamp.mjs: each level\'s fixed layout file.\nexport const LAYOUT_URLS = ' + JSON.stringify(lay, null, 2)
  + ';\n// How many things to find each one holds, counted from the file.\nexport const LAYOUT_TOTALS = ' + JSON.stringify(totals, null, 2) + ';\n');
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
walk(join(root, 'js')); walk(join(root, 'vendor'));
const map = {};
let mainV = '';
for (const f of files.sort()) {
  const rel = './' + relative(root, f).replace(/\\/g, '/');
  const v = createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 10);
  map[rel] = rel + '?v=' + v;
  if (rel === './js/main.js') mainV = v;
}
const html = join(root, 'index.html');
let s = readFileSync(html, 'utf8');
const block = `<!-- importmap:start (written by tools/stamp.mjs) -->\n  <script type="importmap">\n${JSON.stringify({ imports: map }, null, 2).replace(/^/gm, '  ')}\n  </script>\n  <!-- importmap:end -->`;
if (s.includes('<!-- importmap:start')) s = s.replace(/<!-- importmap:start[\s\S]*?<!-- importmap:end -->/, block);
else s = s.replace('</head>', '  ' + block + '\n</head>');
s = s.replace(/<script type="module" src="js\/main\.js[^"]*"><\/script>/, `<script type="module" src="js/main.js?v=${mainV}"></script>`);
writeFileSync(html, s);
// the offline cache: every file the game needs, under one version name
const extra = ['index.html', 'css/style.css', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png'].filter((f) => { try { statSync(join(root, f)); return true; } catch { return false; } });
const all = [...extra.map((f) => './' + f), ...Object.values(map), ...Object.values(lay).map((u) => './' + u)];
const ver = createHash('sha1').update(all.join('|') + extra.map((f) => readFileSync(join(root, f))).join('')).digest('hex').slice(0, 12);
const swFile = join(root, 'sw.js');
try {
  let sw = readFileSync(swFile, 'utf8');
  sw = sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${ver}';`).replace(/const FILES = \[[\s\S]*?\];/, `const FILES = ${JSON.stringify(all, null, 2)};`);
  writeFileSync(swFile, sw);
} catch { /* no service worker */ }
console.log(`stamped ${files.length} files, ${Object.keys(lay).length} layouts, offline cache ${ver}`);
