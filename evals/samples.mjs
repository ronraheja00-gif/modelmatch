// Records writing samples, speed and memory for one model through a llama.cpp server.
// Usage: node evals/samples.mjs <repo> <file> <revision> <process id of llama.cpp> <cpu name> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { PROMPTS } from '../public/evals/prompts.js';
import { clean } from '../public/evals/questions.js';

const [repo, file, revision, pid, cpu, out] = process.argv.slice(2);
const base = process.env.LLAMA_URL ?? 'http://127.0.0.1:8080';
const samples = [];
let tokens = 0; let ms = 0;
for (const p of PROMPTS) {
  const res = await fetch(`${base}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: p.ask }], temperature: 0, seed: 1, max_tokens: 400, chat_template_kwargs: { enable_thinking: false } }), signal: AbortSignal.timeout(600000) });
  if (!res.ok) throw new Error(`Server replied ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const { choices: [{ message, finish_reason }], timings } = await res.json();
  samples.push({ id: p.id, text: clean(message.content).slice(0, 2000), ...(finish_reason === 'length' ? { cut: true } : {}) });
  tokens += timings.predicted_n; ms += timings.predicted_ms;
}
// The most memory the program held at once, model file included.
const peakKB = Number(/VmHWM:\s+(\d+)/.exec(await readFile(`/proc/${pid}/status`, 'utf8'))?.[1]);
const result = { repo, file, revision, date: new Date().toISOString().slice(0, 10), cpu, tokensPerSecond: Math.round((tokens / ms) * 10000) / 10, peakGB: Math.round((peakKB * 1024) / 1e8) / 10, samples };
await writeFile(out, JSON.stringify(result));
console.log(`RESULT ${JSON.stringify(result)}`);
