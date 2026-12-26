// Serves public/ on your own computer. The published site needs no server.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('./public', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

export function createApp({ demo = false } = {}) {
  return createServer(async (req, res) => {
    const send = (status, type, body) => res.writeHead(status, { 'content-type': type, 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' }).end(req.method === 'HEAD' ? undefined : body);
    try {
      // The published site lives under this folder, so links to it work here too.
      req.url = req.url.replace(/^\/modelmatch(?=\/)/, '');
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, TYPES['.txt'], 'Not allowed');
      const path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      let file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
      if (!file.startsWith(ROOT + sep) || !TYPES[extname(file)]) return send(404, TYPES['.txt'], 'Not found');
      if (demo && path === '/lib/source.js') file = fileURLToPath(new URL('./fixtures/demo.js', import.meta.url));
      return send(200, TYPES[extname(file)], await readFile(file));
    } catch (e) {
      return send(e.code === 'ENOENT' ? 404 : e instanceof URIError ? 400 : 500, TYPES['.txt'], 'Not found');
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const demo = process.argv.includes('--demo');
  const port = Number(process.env.PORT) || 3000;
  createApp({ demo }).listen(port, () => console.log(`ModelMatch${demo ? ' (demo, invented models)' : ''}: http://localhost:${port}`));
}
