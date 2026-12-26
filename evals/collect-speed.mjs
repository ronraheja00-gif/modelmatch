// Saves measured speeds for the site. Usage: node evals/collect-speed.mjs <log files of "Time the models">
import { readFile, writeFile } from 'node:fs/promises';

const FILES = { speech: 'speech', pictures: 'pictures', writing: 'samples' };
for (const path of process.argv.slice(2)) {
  const text = await readFile(path, 'utf8');
  const at = text.lastIndexOf('SPEEDS {');
  if (at < 0) { console.log(`Skipped ${path}: no speeds in it`); continue; }
  const { kind, cpu, date, times } = JSON.parse(text.slice(at + 7).split('\n')[0]);
  const target = new URL(`../public/evals/${FILES[kind]}.json`, import.meta.url);
  const results = JSON.parse(await readFile(target, 'utf8'));
  for (const r of results) {
    const t = times.find((x) => x.repo === r.repo);
    // A speed from another run was measured on another computer, so it cannot stay beside these.
    if (kind === 'writing') { if (t) { r.tokensPerSecond = t.tokensPerSecond; r.cpu = cpu; } else { console.log(`No new speed for ${r.repo}`); delete r.tokensPerSecond; } }
    else if (t) r.speed = { ...(t.audio ? { audio: t.audio } : {}), seconds: t.seconds, cpu, date };
    else { console.log(`No speed for ${r.repo}`); delete r.speed; }
  }
  await writeFile(target, `[\n${results.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
  console.log(`${kind}: ${times.length} models on ${cpu}`);
}
