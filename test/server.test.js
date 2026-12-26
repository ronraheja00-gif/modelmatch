import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createApp } from '../server.js';
import { createHub, buildQueries } from '../public/lib/hf.js';

const answers = { field: 'Law', goal: 'Summarise the Smith merger contract', budget: 'flexible', ram: '16', gpu: 'none', privacy: 'any', commercial: 'yes' };
const reply = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });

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
test('the page uses relative paths, so it works in a folder on GitHub Pages', async () => {
  const read = (f) => readFile(new URL(`../public/${f}`, import.meta.url), 'utf8');
  assert.doesNotMatch(await read('index.html'), /(src|href)="\//);
  assert.doesNotMatch(await read('style.css'), /url\(\//);
});
test('the local server serves only public files, and swaps in demo models on request', async () => {
  for (const demo of [false, true]) {
    const app = createApp({ demo });
    await new Promise((r) => app.listen(0, '127.0.0.1', r));
    const get = (path) => new Promise((ok, no) => http.get({ port: app.address().port, host: '127.0.0.1', path }, (r) => {
      let body = ''; r.on('data', (c) => { body += c; }); r.on('end', () => ok({ status: r.statusCode, body }));
    }).on('error', no));
    assert.equal((await get('/')).status, 200);
    assert.equal((await get('/evals/results.json')).status, 200);
    assert.equal((await get('/../server.js')).status, 404);
    assert.equal((await get('/..%2fserver.js')).status, 404);
    assert.equal((await get('/%')).status, 400);
    assert.equal((await get('/lib/source.js')).body.includes('demo = true'), demo);
    app.closeAllConnections(); await new Promise((r) => app.close(r));
  }
});
