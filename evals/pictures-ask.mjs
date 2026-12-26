// Shows our pictures to one model through a llama.cpp server. Usage: node evals/pictures-ask.mjs <repo> <revision>
import { readFile } from 'node:fs/promises';
import { PICTURES } from '../public/evals/pictures.js';

const [repo, revision] = process.argv.slice(2);
const m = JSON.parse(await readFile(new URL('picture-models.json', import.meta.url), 'utf8')).find((x) => x.repo === repo);
const fields = {};
const times = [];
for (const [field, questions] of Object.entries(PICTURES)) {
  fields[field] = [];
  for (const q of questions) {
    const picture = await readFile(new URL(`../public/evals/pictures/${q.id}.jpg`, import.meta.url), 'base64');
    const start = performance.now();
    const res = await fetch('http://127.0.0.1:8080/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(600000),
      body: JSON.stringify({ temperature: 0, seed: 1, max_tokens: 200, chat_template_kwargs: { enable_thinking: false },
        messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${picture}` } }, { type: 'text', text: q.ask }] }] }) });
    if (!res.ok) throw new Error(`Server replied ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const reply = (await res.json()).choices[0].message.content.trim();
    times.push((performance.now() - start) / 1000);
    console.log(q.id, reply, `${times.at(-1).toFixed(1)}s`);
    fields[field].push({ id: q.id, reply });
  }
}
// The middle time, so one slow start does not count.
const speed = { seconds: Math.round(times.sort((a, b) => a - b)[times.length >> 1] * 10) / 10, cpu: /model name\s*: (.+)/.exec(await readFile('/proc/cpuinfo', 'utf8'))?.[1] ?? null };
console.log(`RESULTS ${JSON.stringify([{ repo, speed, file: m.file, base: m.base ?? null, revision, date: new Date().toISOString().slice(0, 10), fields }])}`);
