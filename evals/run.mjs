// Asks one model every test question through a llama.cpp server. Usage: node evals/run.mjs <repo> <file> <revision> <out.json>
import { writeFile } from 'node:fs/promises';
import { QUESTIONS, INSTRUCTION, clean, mark } from '../public/evals/questions.js';

const [repo, file, revision, out] = process.argv.slice(2);
const base = process.env.LLAMA_URL ?? 'http://127.0.0.1:8080';
const result = { repo, file, revision, date: new Date().toISOString().slice(0, 10), fields: {} };

async function ask(content) {
  const res = await fetch(`${base}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content }], temperature: 0, seed: 1, max_tokens: 400, chat_template_kwargs: { enable_thinking: false } }),
    signal: AbortSignal.timeout(240000) });
  if (!res.ok) throw new Error(`Server replied ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()).choices[0];
}
// FIELDS limits the run to some fields, such as "marathi".
const only = (process.env.FIELDS ?? '').split(' ').filter(Boolean);
for (const [field, questions] of Object.entries(QUESTIONS)) {
  if (only.length && !only.includes(field)) continue;
  const answers = [];
  for (const q of questions) {
    const { message, finish_reason } = await ask(`${q.ask}\n\n${INSTRUCTION}`);
    const reply = clean(message.content).slice(0, 600);
    answers.push({ id: q.id, reply, correct: mark(q, message.content), ...(finish_reason === 'length' ? { cut: true } : {}) });
  }
  result.fields[field] = answers;
  console.log(`${field}: ${answers.filter((a) => a.correct).length} of ${answers.length}`);
}
await writeFile(out, JSON.stringify(result));
console.log(`RESULT ${JSON.stringify(result)}`);
