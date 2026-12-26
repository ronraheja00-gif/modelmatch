// Checks the real Hugging Face API. Needs internet access. Run with: npm run check:live
import { createHub } from '../src/hf.js';
import { recommend } from '../src/recommend.js';

const hub = createHub();
let failed = false;
for (const [field, goal] of [['Retail', 'Sort customer reviews by sentiment'], ['Retail', 'Forecast weekly sales'], ['Education', 'Draft lesson plans and quizzes'],
  ['Education', 'Transcribe recorded lectures'], ['Law', 'Summarise contracts'], ['Law', 'Search case files by meaning'], ['Marine biology', 'Classify photos of fish'], ['Farming', 'Answer questions in Hindi']]) {
  const answers = { field, goal, budget: 'free', ram: '16', gpu: 'none', privacy: 'device', commercial: 'yes' };
  try {
    const { models, partial } = await hub.search(answers);
    const r = recommend(answers, models);
    console.log(`\n${field}: ${goal} (${r.considered} considered${partial ? ', partial' : ''}, removed ${JSON.stringify(r.removed)})`);
    for (const p of r.picks) console.log(`  ${p.id} | ${p.licence.name} | ${p.fit.label} | ${p.fit.needGB ?? 'unknown'} GB | ${p.facts.downloads ?? 'unknown'} downloads`);
    if (!r.picks.length) failed = true;
  } catch (e) { failed = true; console.log(`\n${field}: ${goal}: FAILED, ${e.message}`); }
}
process.exitCode = failed ? 1 : 0;
