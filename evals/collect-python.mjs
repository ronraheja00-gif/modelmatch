// Saves results of the search and sorting tests for the site. Usage: node evals/collect-python.mjs search|sorting <log file>
// Check any model marked CHECK by hand before publishing: getting nothing right may mean we ran it wrongly.
import { readFile, writeFile } from 'node:fs/promises';

const [name, log] = process.argv.slice(2);
const text = await readFile(log, 'utf8');
const at = text.lastIndexOf('RESULTS [');
if (at < 0) throw new Error('No results in this log');
const results = JSON.parse(text.slice(at + 8).split('\n')[0]).sort((a, b) => a.repo.localeCompare(b.repo));
await writeFile(new URL(`../public/evals/${name}.json`, import.meta.url), `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
for (const r of results) console.log(r.repo, Object.entries(r.fields).map(([f, a]) => `${f} ${a.filter((x) => x.correct).length}/${a.length}${a.some((x) => x.correct) ? '' : ' CHECK'}`).join(', '));
