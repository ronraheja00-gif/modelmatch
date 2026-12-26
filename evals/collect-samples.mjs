// Joins writing samples into the file the site reads. Usage: node evals/collect-samples.mjs <log files with RESULT lines>
import { readFile, writeFile } from 'node:fs/promises';

const results = [];
for (const path of process.argv.slice(2)) {
  const text = await readFile(path, 'utf8');
  const at = text.lastIndexOf('RESULT {');
  if (at < 0) { console.log(`Skipped ${path}: no result in it`); continue; }
  results.push(JSON.parse(text.slice(at + 7).split('\n')[0]));
}
results.sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(new URL('../public/evals/samples.json', import.meta.url), `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(`${r.repo}: ${r.tokensPerSecond} tokens a second, ${r.peakGB} GB, ${r.cpu}`);
