// Marks translations and saves them for the site. Usage: node evals/collect-translation.mjs <log files>
import { readFile, writeFile } from 'node:fs/promises';
import { TRANSLATION } from '../public/evals/translation.js';

const results = [];
for (const path of process.argv.slice(2)) {
  const text = await readFile(path, 'utf8');
  const at = text.lastIndexOf('RESULTS [');
  if (at < 0) { console.log(`Skipped ${path}: no results in it`); continue; }
  results.push(...JSON.parse(text.slice(at + 8).split('\n')[0]));
}
for (const r of results) {
  for (const [field, answers] of Object.entries(r.fields)) for (const a of answers) {
    const q = TRANSLATION[field].find((x) => x.id === a.id);
    const reply = a.reply.normalize('NFC');
    a.correct = q.facts.every((f) => f.test(reply)) && !q.reject?.test(reply);
    if (process.env.SHOW && !a.correct) console.log(`${r.repo} ${a.id}: ${a.reply}`);
  }
}
results.sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(new URL('../public/evals/translation.json', import.meta.url), `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}`).join(', '));
