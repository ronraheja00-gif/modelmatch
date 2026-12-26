// Joins results into the file the site reads. Usage: node evals/collect.mjs <files containing RESULT lines or result JSON>
// Marks are worked out again here, so a fix to the marking applies without running the models again.
import { readFile, writeFile } from 'node:fs/promises';
import { QUESTIONS, mark } from '../public/evals/questions.js';

const results = [];
for (const path of process.argv.slice(2)) {
  const text = await readFile(path, 'utf8');
  const at = text.lastIndexOf('RESULT {');
  const json = at >= 0 ? text.slice(at + 7).split('\n')[0] : text;
  let r;
  try { r = JSON.parse(json); } catch { console.log(`Skipped ${path}: no result in it`); continue; }
  for (const [field, answers] of Object.entries(r.fields)) for (const a of answers) a.correct = mark(QUESTIONS[field].find((q) => q.id === a.id), a.reply);
  results.push(r);
}
results.sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(new URL('../public/evals/results.json', import.meta.url), `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}`).join(', '));
