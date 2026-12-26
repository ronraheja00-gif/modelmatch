// Asks one translation model our sentences through a llama.cpp server. Usage: node evals/translation.mjs <repo> <revision>
import { readFile } from 'node:fs/promises';
import { TRANSLATION } from '../public/evals/translation.js';

const [repo, revision] = process.argv.slice(2);
const m = JSON.parse(await readFile(new URL('translation-models.json', import.meta.url), 'utf8')).llama.find((x) => x.repo === repo);
const fields = {};
for (const [field, questions] of Object.entries(TRANSLATION)) {
  const to = field.split(' to ')[1].replace(/^./, (c) => c.toUpperCase());
  fields[field] = [];
  for (const q of questions) {
    const content = m.prompt.replace('{to}', m.names?.[to] ?? to).replace('{text}', q.ask);
    const res = await fetch('http://127.0.0.1:8080/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content }], temperature: 0, seed: 1, max_tokens: 200, chat_template_kwargs: { enable_thinking: false } }), signal: AbortSignal.timeout(300000) });
    if (!res.ok) throw new Error(`Server replied ${res.status}: ${(await res.text()).slice(0, 300)}`);
    fields[field].push({ id: q.id, reply: (await res.json()).choices[0].message.content.trim() });
  }
}
console.log(`RESULTS ${JSON.stringify([{ repo, file: m.file, base: null, revision, date: new Date().toISOString().slice(0, 10), fields }])}`);
