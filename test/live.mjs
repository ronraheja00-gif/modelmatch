// Checks the real Hugging Face API. Needs internet access. Run with: npm run check:live
import { createHub } from '../public/lib/hf.js';
import { recommend } from '../public/lib/recommend.js';

const hub = createHub();
let failed = false;
const CASES = [['Retail', 'Sort customer reviews by sentiment'], ['Retail', 'Forecast weekly sales'], ['Education', 'Draft lesson plans and quizzes'],
  ['Education', 'Transcribe recorded lectures'], ['Law', 'Summarise contracts'], ['Law', 'Search case files by meaning'], ['Marine biology', 'Classify photos of fish'], ['Farming', 'Answer questions in Hindi']];

async function check([field, goal]) {
  const lines = [];
  const answers = { field, goal, budget: 'free', ram: '16', gpu: 'none', privacy: 'device', commercial: 'yes' };
  try {
    const { models, partial } = await hub.search(answers);
    const r = recommend(answers, models);
    lines.push(`\n${field}: ${goal} (${r.considered} considered${partial ? ', partial' : ''}, removed ${JSON.stringify(r.removed)})`);
    for (const p of r.picks) lines.push(`  ${p.id} | ${p.licence.name} | ${p.fit.label} | ${p.fit.needGB ?? 'unknown'} GB | ${p.facts.downloads ?? 'unknown'} downloads`);
    if (!r.picks.length) failed = true;
  } catch (e) { failed = true; lines.push(`\n${field}: ${goal}: FAILED, ${e.message}`); }
  return lines.join('\n');
}
// Three at a time: quick, without flooding Hugging Face.
for (let i = 0; i < CASES.length; i += 3) console.log((await Promise.all(CASES.slice(i, i + 3).map(check))).join('\n'));
process.exitCode = failed ? 1 : 0;
