// Saves results of the search and sorting tests for the site. Usage: node evals/collect-python.mjs search|sorting <log files>
// With several logs, a later one replaces a model's earlier results.
// Check any model marked CHECK by hand before publishing: getting nothing right may mean we ran it wrongly.
import { readFile, writeFile } from 'node:fs/promises';

const [name, ...logs] = process.argv.slice(2);
const found = new Map();
for (const log of logs) {
  const text = await readFile(log, 'utf8');
  const at = text.lastIndexOf('RESULTS [');
  if (at < 0) throw new Error(`No results in ${log}`);
  for (const r of JSON.parse(text.slice(at + 8).split('\n')[0])) found.set(r.repo, r);
}
const results = [...found.values()].sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(new URL(`../public/evals/${name}.json`, import.meta.url), `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}${a.some((x) => x.correct) ? '' : ' CHECK'}`).join(', '));
