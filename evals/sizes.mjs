// Saves how much memory each tested model needs, worked out from its real files. Usage: node evals/sizes.mjs
// Run it after adding results for a new model. Models whose files do not say are left out.
import { readFile, writeFile } from 'node:fs/promises';
import { eyesGB, weightsGB } from '../public/lib/files.js';

const KINDS = ['results', 'search', 'sorting', 'translation', 'speech', 'reading', 'pictures', 'names', 'forecast', 'photos'];
const seen = new Map();
const details = (repo) => {
  if (!seen.has(repo)) seen.set(repo, fetch(`https://huggingface.co/api/models/${repo}?blobs=true`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${repo}: ${r.status}`)))));
  return seen.get(repo);
};
const sizes = {};
for (const kind of KINDS) {
  const tests = JSON.parse(await readFile(new URL(`../public/evals/${kind}.json`, import.meta.url), 'utf8'));
  sizes[kind] = Object.fromEntries((await Promise.all(tests.map(async ({ repo, file }) => {
    const m = await details(repo);
    const gb = file ? (m.siblings.find((s) => s.rfilename === file).size / 1e9) * 1.2 + (kind === 'pictures' ? eyesGB(m.siblings) : 0)
      : weightsGB(m.siblings) * 1.2;
    if (!gb) console.log(`${repo}: size not reported`);
    return gb && [repo, Math.max(0.1, Math.round(gb * 10) / 10)];
  }))).filter(Boolean));
}
await writeFile(new URL('../public/evals/sizes.json', import.meta.url), `${JSON.stringify(sizes, null, 1)}\n`);
