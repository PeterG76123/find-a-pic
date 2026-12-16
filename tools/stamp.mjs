// Run before each deploy: node tools/stamp.mjs
// Browsers may cache GitHub Pages files for 10 minutes. This writes an import map into
// index.html that gives every script a content hash (?v=...), so after an update a page
// loads one matching set of files instead of a mix of old and new ones.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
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
console.log(`stamped ${files.length} files`);
