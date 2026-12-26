// Saves results of the search and sorting tests for the site. Usage: node evals/collect-python.mjs search|sorting <log files>
// New answers are added to the ones already saved for the same version of a model. A later log wins.
// Check any model marked CHECK by hand before publishing: getting nothing right may mean we ran it wrongly.
import { readFile, writeFile } from 'node:fs/promises';

const [name, ...logs] = process.argv.slice(2);
const target = new URL(`../public/evals/${name}.json`, import.meta.url);
const found = new Map(JSON.parse(await readFile(target, 'utf8')).map((r) => [r.repo, r]));
for (const log of logs) {
  const text = await readFile(log, 'utf8');
  const at = text.lastIndexOf('RESULTS [');
  if (at < 0) throw new Error(`No results in ${log}`);
  for (const r of JSON.parse(text.slice(at + 8).split('\n')[0])) {
    const old = found.get(r.repo);
    if (old && old.revision !== r.revision) console.log(`${r.repo} has a new version. Fields kept: ${Object.keys(r.fields)}`);
    found.set(r.repo, old?.revision === r.revision ? { ...r, fields: { ...old.fields, ...r.fields } } : r);
  }
}
const results = [...found.values()].sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(target, `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}${a.some((x) => x.correct) ? '' : ' CHECK'}`).join(', '));
