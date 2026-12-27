// Marks translations, transcripts, answers about pictures, names found or forecasts and saves them for the site. Usage: node evals/collect-marked.mjs translation|speech|reading|pictures|names|forecast|photos <log files>
// SHOW=1 prints the ones marked wrong, to be read before publishing. New answers are added to the ones already saved, and every answer is marked again. A later log wins.
import { readFile, writeFile } from 'node:fs/promises';
import { TRANSLATION } from '../public/evals/translation.js';
import { READING, SPEECH } from '../public/evals/speech.js';
import { PICTURES } from '../public/evals/pictures.js';
import { PHOTOS } from '../public/evals/photos.js';
import { FORECAST, closeEnough } from '../public/evals/forecast.js';
import { NAMES, allFound, read, write } from '../public/evals/names.js';

const [name, ...logs] = process.argv.slice(2);
const QUESTIONS = { translation: TRANSLATION, speech: SPEECH, reading: READING, pictures: PICTURES, names: NAMES, forecast: FORECAST, photos: PHOTOS }[name];
const target = new URL(`../public/evals/${name}.json`, import.meta.url);
const found = new Map(JSON.parse(await readFile(target, 'utf8')).map((r) => [r.repo, r]));
for (const path of logs) {
  const text = await readFile(path, 'utf8');
  const at = text.lastIndexOf('RESULTS [');
  if (at < 0) { console.log(`Skipped ${path}: no results in it`); continue; }
  for (const { speed, ...r } of JSON.parse(text.slice(at + 8).split('\n')[0])) {
    const old = found.get(r.repo);
    // Answers from another version of the model cannot stay beside new ones. Speed is measured separately, by evals/time.mjs, and kept.
    const fields = old?.revision === r.revision ? { ...old.fields, ...r.fields } : r.fields;
    if (old && old.revision !== r.revision) console.log(`${r.repo} has a new version. Fields kept: ${Object.keys(fields)}`);
    const long = old?.revision === r.revision ? { ...old.long, ...r.long } : r.long;
    // A run of only the joined recording adds to the answers already saved.
    if (!r.fields) { if (old?.revision === r.revision) old.long = long; else console.log(`Skipped ${r.repo}: its other answers are missing or from another version`); continue; }
    found.set(r.repo, { ...r, fields, ...(long ? { long } : {}), ...(old?.speed ? { speed: old.speed } : {}) });
  }
}
const results = [...found.values()];
for (const r of results) {
  for (const [field, answers] of Object.entries(r.fields)) for (const a of answers) {
    const q = QUESTIONS[field].find((x) => x.id === a.id);
    if (a.found) { a.reply = write(a.found); delete a.found; }
    const reply = a.reply.normalize('NFC');
    a.correct = q.labels ? reply === q.right : q.next ? closeEnough(q, reply.split(', ').map(Number)) : q.names ? allFound(q, read(reply)) : (q.facts ?? [q.accept]).every((f) => f.test(reply)) && !q.reject?.test(reply);
    if (process.env.SHOW && !a.correct) console.log(`${r.repo} ${a.id}: ${a.reply}`);
  }
}
// The joined recording: how many sentences kept their facts somewhere in the text.
for (const r of results) for (const [field, l] of Object.entries(r.long ?? {})) {
  const lost = QUESTIONS[field].filter((q) => !q.facts.every((f) => f.test(l.reply.normalize('NFC'))));
  Object.assign(l, { right: QUESTIONS[field].length - lost.length, total: QUESTIONS[field].length });
  console.log(`${r.repo} ${field}, joined: ${l.right}/${l.total}${process.env.SHOW && lost.length ? ` lost ${lost.map((q) => q.id)} in: ${l.reply}` : ''}`);
}
results.sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(target, `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}`).join(', '));
