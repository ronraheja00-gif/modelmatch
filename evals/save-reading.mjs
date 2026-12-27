// Saves the recordings printed in the logs of "Test models that read aloud". Usage: node evals/save-reading.mjs <log files>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { recordingOf } from '../public/evals/speech.js';

for (const path of process.argv.slice(2)) {
  const text = await readFile(path, 'utf8');
  const repo = text.match(/RESULTS \[\{"repo": "([\w.-]+\/[\w.-]+)"/)?.[1];
  if (!repo) { console.log(`Skipped ${path}: no results in it`); continue; }
  let n = 0;
  for (const [, name, data] of text.matchAll(/FILE (a[hm]?-[a-z]+)\.mp3 ([A-Za-z0-9+/=]+)/g)) {
    const file = new URL(`../public/${recordingOf(repo, name)}`, import.meta.url);
    // A file this small holds no sound.
    if (data.length < 2000) { console.log(`${repo} ${name}: no sound`); continue; }
    await mkdir(new URL('.', file), { recursive: true });
    await writeFile(file, Buffer.from(data, 'base64'));
    n += 1;
  }
  console.log(`${repo}: ${n} recordings`);
}
