import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';
import { validate } from '../src/api.js';
import worker from '../worker.js';
import { createHub, buildQueries } from '../src/hf.js';
import { demoHub } from '../fixtures/demo.js';

const answers = { field: 'Law', goal: 'Summarise the Smith merger contract', budget: 'flexible', ram: '16', gpu: 'none', privacy: 'any', commercial: 'yes' };
const reply = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });

async function withApp(options, run) {
  const app = createApp(options);
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  const { port } = app.address();
  try { await run(`http://127.0.0.1:${port}`, port); } finally { app.closeAllConnections(); await new Promise((r) => app.close(r)); }
}
const post = (base, body) => fetch(`${base}/api/recommend`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });

test('searches send field terms but never the goal text', async () => {
  const urls = [];
  await createHub({ fetchImpl: async (u) => { urls.push(u); return reply([]); } }).search(answers);
  assert.ok(urls.length >= 3);
  assert.ok(urls.some((u) => u.includes('search=legal')));
  assert.ok(!urls.join().match(/smith|merger/i));
  assert.ok(urls.every((u) => u.startsWith('https://huggingface.co/api/models?') && u.includes('expand%5B%5D=safetensors')));
});
test('a named language adds a filter', () => assert.ok(buildQueries({ ...answers, goal: 'Draft letters in Hindi' }).some((q) => q.filter === 'hi')));
test('replies are cached, then refreshed', async () => {
  let calls = 0; let time = 0;
  const hub = createHub({ now: () => time, fetchImpl: async () => { calls++; return reply([]); } });
  await hub.search(answers); const first = calls;
  await hub.search(answers); assert.equal(calls, first);
  time = 11 * 60 * 1000; await hub.search(answers); assert.equal(calls, first * 2);
});
test('some failed searches are reported; all failed is an error', async () => {
  let n = 0;
  const some = await createHub({ fetchImpl: async () => (n++ ? reply({}, 429) : reply([])) }).search(answers);
  assert.equal(some.partial, true);
  await assert.rejects(createHub({ fetchImpl: async () => reply({}, 500) }).search(answers), /500/);
});
test('validation', () => {
  assert.ok(validate(answers).answers);
  assert.match(validate({ ...answers, goal: ' ' }).error, /goal/);
  assert.match(validate({ ...answers, field: 'x'.repeat(81) }).error, /80/);
  assert.match(validate({ ...answers, ram: '7' }).error, /ram/);
  assert.match(validate({ ...answers, task: 'nope' }).error, /task/);
  assert.ok(validate(null).error);
});
test('the API returns picks, and demo data says so', () => withApp({ hub: demoHub, demo: true }, async (base) => {
  const data = await (await post(base, answers)).json();
  assert.equal(data.picks.length, 3);
  assert.equal(data.demo, true);
  assert.ok(data.removed.licence > 0);
}));
test('a Hugging Face failure is shown, never replaced by sample data', () => withApp({ hub: { search: async () => { throw new Error('down'); } } }, async (base) => {
  const res = await post(base, answers);
  assert.equal(res.status, 502);
  const data = await res.json();
  assert.match(data.error, /could not be reached/); assert.equal(data.picks, undefined);
}));
test('bad requests', () => withApp({ hub: demoHub }, async (base) => {
  assert.equal((await post(base, '{')).status, 400);
  assert.equal((await post(base, 'x'.repeat(20000))).status, 413);
  assert.equal((await fetch(`${base}/api/recommend`)).status, 405);
}));
test('files outside public are not served', () => withApp({ hub: demoHub }, async (base, port) => {
  const status = (path) => new Promise((ok, no) => http.get({ port, host: '127.0.0.1', path }, (r) => { r.resume(); ok(r.statusCode); }).on('error', no));
  assert.equal(await status('/../server.js'), 404);
  assert.equal(await status('/..%2fserver.js'), 404);
  assert.equal(await status('/%'), 400);
  assert.equal(await status('/lib/tasks.js'), 200);
}));
test('the Cloudflare Worker rejects bad requests the same way', async () => {
  const call = async (path, init) => (await worker.fetch(new Request(`https://x.test${path}`, init))).status;
  assert.equal(await call('/other'), 404);
  assert.equal(await call('/api/recommend'), 405);
  assert.equal(await call('/api/recommend', { method: 'POST', body: '{' }), 400);
  assert.equal(await call('/api/recommend', { method: 'POST', body: JSON.stringify({ ...answers, ram: '7' }) }), 400);
  assert.equal(await call('/api/recommend', { method: 'POST', body: 'x'.repeat(20000) }), 413);
});
