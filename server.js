import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHub } from './src/hf.js';
import { answer } from './src/api.js';

const ROOT = fileURLToPath(new URL('./public', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };
const HEADERS = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
};
async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > 10000) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw Object.assign(new Error('Send your answers as JSON.'), { status: 400 }); }
}

export function createApp({ hub = createHub(), demo = false } = {}) {
  const json = (res, status, data) => res.writeHead(status, { ...HEADERS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(data));

  return createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      if (path === '/api/recommend') {
        if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
        const { status, data } = await answer(await readJson(req), hub, demo);
        return json(res, status, data);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Not allowed.' });
      const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
      if (!file.startsWith(ROOT + sep) || !TYPES[extname(file)]) return json(res, 404, { error: 'Not found.' });
      const body = await readFile(file);
      res.writeHead(200, { ...HEADERS, 'content-type': TYPES[extname(file)], 'cache-control': extname(file) === '.woff2' ? 'public, max-age=604800' : 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (e) {
      const status = e.status ?? (e.code === 'ENOENT' ? 404 : e instanceof URIError ? 400 : 500);
      if (status === 500) console.error(e);
      if (!res.headersSent) json(res, status, { error: e.status ? e.message : status === 404 ? 'Not found.' : 'Something went wrong.' });
      else res.end();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const demo = process.argv.includes('--demo');
  const hub = demo ? (await import('./fixtures/demo.js')).demoHub : undefined;
  const port = Number(process.env.PORT) || 3000;
  createApp({ hub, demo }).listen(port, () => console.log(`ModelMatch${demo ? ' (demo, invented models)' : ''}: http://localhost:${port}`));
}
