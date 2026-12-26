// Marks translations, transcripts or answers about pictures and saves them for the site. Usage: node evals/collect-marked.mjs translation|speech|pictures <log files>
// SHOW=1 prints the ones marked wrong, to be read before publishing. With several logs, a later one replaces a model's earlier results.
import { readFile, writeFile } from 'node:fs/promises';
import { TRANSLATION } from '../public/evals/translation.js';
import { SPEECH } from '../public/evals/speech.js';
import { PICTURES } from '../public/evals/pictures.js';

const [name, ...logs] = process.argv.slice(2);
const QUESTIONS = { translation: TRANSLATION, speech: SPEECH, pictures: PICTURES }[name];
const found = new Map();
for (const path of logs) {
  const text = await readFile(path, 'utf8');
  const at = text.lastIndexOf('RESULTS [');
  if (at < 0) { console.log(`Skipped ${path}: no results in it`); continue; }
  for (const r of JSON.parse(text.slice(at + 8).split('\n')[0])) found.set(r.repo, r);
}
const target = new URL(`../public/evals/${name}.json`, import.meta.url);
// Speed is measured separately, by evals/time.mjs, and kept here.
const speeds = new Map(JSON.parse(await readFile(target, 'utf8')).map((r) => [r.repo, r.speed]));
const results = [...found.values()].map(({ speed, ...r }) => (speeds.get(r.repo) ? { ...r, speed: speeds.get(r.repo) } : r));
for (const r of results) {
  for (const [field, answers] of Object.entries(r.fields)) for (const a of answers) {
    const q = QUESTIONS[field].find((x) => x.id === a.id);
    const reply = a.reply.normalize('NFC');
    a.correct = (q.facts ?? [q.accept]).every((f) => f.test(reply)) && !q.reject?.test(reply);
    if (process.env.SHOW && !a.correct) console.log(`${r.repo} ${a.id}: ${a.reply}`);
  }
}
results.sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(target, `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}`).join(', '));
