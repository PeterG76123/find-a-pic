// Local dev server: serves the game with no caching, and lets the browser save layout files
// into the project (POST /save?path=layouts/<id>.json with the JSON as the body; or
// icon-<size>.png with the picture as base64).
// Usage: node tools/devserver.mjs [port]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join, normalize, extname, dirname } from 'node:path';

const root = normalize(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const port = +(process.argv[2] || 5182);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'POST' && url.pathname === '/save') {
      const rel = url.searchParams.get('path') || '';
      if (!/^(layouts\/[\w-]+\.json|icon-\d+\.png|review\/[\w-]+\.png)$/.test(rel)) { res.writeHead(400); res.end('bad path'); return; }
      const chunks = []; for await (const c of req) chunks.push(c);
      const file = join(root, rel);
      await mkdir(dirname(file), { recursive: true });
      const body = Buffer.concat(chunks);
      await writeFile(file, rel.endsWith('.png') ? Buffer.from(body.toString(), 'base64') : body); // (pictures come as base64)
      res.writeHead(200); res.end('saved ' + rel); return;
    }
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(root, p));
    if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    await stat(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`find-a-pic dev server on http://localhost:${port}`));
