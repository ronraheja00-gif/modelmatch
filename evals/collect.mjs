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
// Which original model each file was made from, as its page states. The original then shows this result too.
for (const r of results) {
  const res = await fetch(`https://huggingface.co/api/models/${r.repo}`);
  if (!res.ok) throw new Error(`${r.repo}: Hugging Face replied ${res.status}`);
  const bases = (await res.json()).tags.filter((t) => t.startsWith('base_model:quantized:')).map((t) => t.slice(21));
  r.base = bases.length === 1 ? bases[0] : null;
}
results.sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(new URL('../public/evals/results.json', import.meta.url), `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}`).join(', '));
