// Times models one after another on the same computer, because GitHub's computers differ too much to compare across them.
// Usage: node evals/time.mjs speech|pictures|writing, on a computer with Docker (or, for speech, Python with the packages in time-models.yml).
// Prints one line that evals/collect-speed.mjs saves for the site.
import { execFileSync } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import { PICTURES } from '../public/evals/pictures.js';
import { PROMPTS } from '../public/evals/prompts.js';

const kind = process.argv[2];
const list = { speech: 'speech-models', pictures: 'picture-models', writing: 'models' }[kind];
const only = process.env.ONLY?.split(' ').filter(Boolean) ?? [];
const models = JSON.parse(await readFile(new URL(`${list}.json`, import.meta.url), 'utf8')).filter((m) => !only.length || only.includes(m.repo));
const cpu = /model name\s*: (.+)/.exec(await readFile('/proc/cpuinfo', 'utf8'))?.[1] ?? null;
const run = (cmd, args, options = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], timeout: 900000, maxBuffer: 1e8, ...options }).toString();
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
const times = [];

function timeSpeech({ repo }) {
  const out = run('python', ['evals/speech.py', 'questions.json', 'evals/speech-models.json', 'public/evals/speech', repo], { env: { ...process.env, TIME_ONLY: '1' } });
  return JSON.parse(out.slice(out.lastIndexOf('TIME ') + 5));
}
async function ask(content, max_tokens) {
  const res = await fetch('http://127.0.0.1:8080/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(600000),
    body: JSON.stringify({ temperature: 0, seed: 1, max_tokens, chat_template_kwargs: { enable_thinking: false }, messages: [{ role: 'user', content }] }) });
  if (!res.ok) throw new Error(`Server replied ${res.status}`);
  return res.json();
}
async function timeFile({ repo, file, eyes }) {
  for (const [name, path] of [['model', file], ['eyes', eyes]]) if (path) run('curl', ['-fsSL', '--retry', '3', '--create-dirs', '-o', `/tmp/timed/${name}.gguf`, `https://huggingface.co/${repo}/resolve/main/${path}`]);
  run('docker', ['run', '-d', '--name', 'timed', '-p', '127.0.0.1:8080:8080', '-v', '/tmp/timed:/m:ro', 'ghcr.io/ggml-org/llama.cpp:server', '-m', '/m/model.gguf', ...(eyes ? ['--mmproj', '/m/eyes.gguf'] : []),
    '-c', '4096', '-np', '1', '-t', '4', '--jinja', '--reasoning-budget', '0', '--host', '0.0.0.0', '--port', '8080']);
  for (let i = 0; i < 120; i++) { if ((await fetch('http://127.0.0.1:8080/health').catch(() => null))?.ok) break; await new Promise((r) => setTimeout(r, 1000)); }
  if (kind === 'writing') {
    await ask('Say hello.', 5);
    return { repo, tokensPerSecond: Math.round((await ask(PROMPTS[0].ask, 120)).timings.predicted_per_second * 10) / 10 };
  }
  const seconds = [];
  // Each of these uses a different picture, so nothing is remembered from the one before.
  for (const id of ['p-sign', 'p-bill', 'p-lowest', 'p-table', 'p-form', 'p-faded']) {
    const q = PICTURES.pictures.find((x) => x.id === id);
    const url = `data:image/jpeg;base64,${await readFile(new URL(`../public/evals/pictures/${id}.jpg`, import.meta.url), 'base64')}`;
    const start = performance.now();
    await ask([{ type: 'image_url', image_url: { url } }, { type: 'text', text: q.ask }], 200);
    seconds.push((performance.now() - start) / 1000);
  }
  // The first one also warms the model up.
  return { repo, seconds: Math.round(middle(seconds.slice(1)) * 10) / 10 };
}
for (const m of models) {
  try {
    times.push(await (kind === 'speech' ? timeSpeech(m) : timeFile(m)));
    console.log(JSON.stringify(times.at(-1)));
  } catch (e) { console.log(`Failed ${m.repo}: ${e.message.slice(0, 300)}`); }
  if (kind === 'speech') await rm(`${process.env.HOME}/.cache/huggingface/hub`, { recursive: true, force: true });
  else { try { run('docker', ['rm', '-f', 'timed']); } catch { /* It never started. */ } await rm('/tmp/timed', { recursive: true, force: true }); }
}
// Only a full run can be published, because speeds from two computers cannot be compared.
console.log(`${only.length || process.env.DTYPE ? 'TRIAL' : 'SPEEDS'} ${JSON.stringify({ kind, cpu, date: new Date().toISOString().slice(0, 10), times })}`);
