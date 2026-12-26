// Cloudflare Worker. Cloudflare serves the files in public/ itself; only /api/ requests reach this code.
import { createHub } from './src/hf.js';
import { answer } from './src/api.js';

const hub = createHub();
const json = (status, data) => Response.json(data, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export default {
  async fetch(request) {
    if (new URL(request.url).pathname !== '/api/recommend') return json(404, { error: 'Not found.' });
    if (request.method !== 'POST') return json(405, { error: 'Use POST.' });
    if (Number(request.headers.get('content-length')) > 10000) return json(413, { error: 'Request is too large.' });
    const text = await request.text();
    if (text.length > 10000) return json(413, { error: 'Request is too large.' });
    let body;
    try { body = JSON.parse(text); } catch { return json(400, { error: 'Send your answers as JSON.' }); }
    const { status, data } = await answer(body, hub);
    return json(status, data);
  },
};
