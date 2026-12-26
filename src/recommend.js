import { classifyLicence } from './licence.js';
import { modelNeeds, estimateFit } from './hardware.js';
import { detectLanguage, detectTask, taskById } from '../public/lib/tasks.js';
import { resolveField } from '../public/lib/profiles.js';

export const SMALL_BUDGET_GB = 24;
const GENERATOR_TAGS = new Set(['text-generation', 'image-text-to-text']);
const ID = /^[\w.-]+(\/[\w.-]+)?$/;

export function readBrief(answers) {
  const detected = detectTask(answers.goal);
  return { ...answers, taskInfo: taskById(answers.task) ?? detected.task, sure: Boolean(taskById(answers.task)) || detected.sure,
    language: detectLanguage(answers.goal), profile: resolveField(answers.field) };
}

export function isUsable(m) {
  const tags = m.tags ?? [];
  if (!ID.test(m.id ?? '') || m.private || m.disabled) return false;
  if (tags.some((t) => /^(lora|adapter|peft)$/i.test(t) || t.startsWith('base_model:adapter:')) || m.library_name === 'peft') return false;
  if (tags.includes('not-for-all-audiences') || /uncensored|abliterated|heretic|nsfw/i.test(m.id)) return false;
  return !/tiny-random|internal-testing|(^|[/_-])(dummy|test-model)/i.test(m.id);
}

/** The same model repackaged in several formats should take one place, not three. */
export const family = (id) => id.split('/').pop().toLowerCase()
  .replace(/[-_.](gguf|gptq|awq|bnb|mlx|fp8|fp16|int[48]|[2-8]-?bit|q\d\w*|quantized|onnx|dynamic|unsloth)(?=[-_.]|$)/g, '');

const wordMatch = (text, term) => new RegExp(`(^|[^a-z])${term.replace(/[^\p{L}\p{N}]/gu, '')}([^a-z]|$)`, 'iu').test(text);

function assess(m, brief) {
  const tags = m.tags ?? [];
  const licence = classifyLicence(m);
  const needs = modelNeeds(m, GENERATOR_TAGS.has(m.pipeline_tag));
  const fit = estimateFit(needs, brief);
  const ownTags = tags.filter((t) => !/^(region|license|base_model|arxiv|endpoints_compatible|deploy)/.test(t));
  const term = brief.profile.terms.find((t) => wordMatch(`${m.id} ${ownTags.join(' ')}`, t));
  const languages = [m.cardData?.language].flat().filter((l) => typeof l === 'string').map((l) => l.toLowerCase());
  const speaks = brief.language && (languages.includes(brief.language.code) || tags.includes(brief.language.code));
  const mustBeLocal = brief.privacy === 'device' || brief.budget === 'free';
  const minNeed = Math.min(needs.publishedGB ?? Infinity, needs.compactGB ?? Infinity);

  let excluded = null;
  if (brief.commercial === 'yes' && licence.status === 'no') excluded = 'licence';
  else if (mustBeLocal && fit.status === 'no') excluded = 'hardware';
  else if (brief.budget === 'small' && fit.status === 'no' && minNeed > SMALL_BUDGET_GB) excluded = 'budget';

  const reasons = [];
  const cautions = [];
  let score = m.pipeline_tag === brief.taskInfo.tags[0] ? 30 : 26;
  reasons.push(`Listed on Hugging Face for ${m.pipeline_tag.replaceAll('-', ' ')}, which matches your goal.`);
  if (term) { score += 18; reasons.push(`Its name or tags mention “${term}”, which is close to your field.`); }
  if (brief.language) {
    if (speaks) { score += 18; reasons.push(`Lists ${brief.language.name} as a supported language.`); }
    else cautions.push(`${brief.language.name} support is unknown. The listing does not mention it.`);
  }

  score += { yes: 25, compact: 20, slow: 12, unknown: 3, no: 0 }[fit.status];
  if (fit.status === 'yes' || fit.status === 'compact') reasons.push(brief.privacy === 'device' ? 'Small enough to keep your data on this laptop.' : 'Small enough to run on your laptop.');
  if (fit.status === 'slow') reasons.push('Should run on your laptop, though slowly.');
  if (fit.status === 'no') cautions.push('You would need a stronger computer or a rented one.');
  if (fit.status === 'unknown') cautions.push(brief.privacy === 'device' ? 'We cannot confirm it will run on your device, which your privacy choice requires.' : 'We cannot confirm it will run on your laptop.');

  if (brief.commercial !== 'no') {
    score += { yes: 15, conditional: 8, unknown: -10, no: -10 }[licence.status];
    if (licence.status === 'yes') reasons.push('Its licence allows commercial use.');
    if (licence.status === 'conditional') cautions.push('Read the licence conditions before commercial use.');
    if (licence.status === 'unknown') cautions.push('Do not use it commercially until you have confirmed the licence.');
    if (licence.status === 'no') cautions.push('You cannot use it commercially under this licence.');
  } else if (licence.status === 'unknown') score -= 5;

  if (m.pipeline_tag === 'text-generation') {
    if (tags.includes('conversational')) score += 8;
    else cautions.push('It is not marked as a chat model, so it may not follow instructions.');
    // Larger models tend to handle open-ended writing better, so prefer them only among those that fit.
    if (needs.params && fit.status !== 'no') score += Math.max(0, Math.min(8, Math.log2(needs.params / 5e8) * 2));
  }
  const downloads = Number.isFinite(m.downloads) ? m.downloads : null;
  if (downloads) score += Math.min(12, Math.log10(downloads + 1) * 2);
  if (downloads >= 100000) reasons.push('Widely used, so guides and help should be easier to find.');
  if (m.gated) { score -= 4; cautions.push('You must sign in and accept terms on Hugging Face before downloading.'); }
  if (tags.includes('custom_code')) { score -= 6; cautions.push('It runs code supplied by the author. Review that code first.'); }
  cautions.push(brief.taskInfo.note);

  const rounded = (n) => (n === null ? null : Math.round(n * 10) / 10 || 0.1);
  return { excluded, score, id: m.id, url: `https://huggingface.co/${m.id}`, licence, fit, reasons, cautions,
    needs: { params: needs.params, publishedGB: rounded(needs.publishedGB), compactGB: rounded(needs.compactGB) },
    facts: { downloads, updated: typeof m.lastModified === 'string' ? m.lastModified.slice(0, 10) : null, languages: languages.slice(0, 6), moreLanguages: Math.max(0, languages.length - 6) } };
}

export function recommend(answers, models) {
  const brief = readBrief(answers);
  const removed = { licence: 0, hardware: 0, budget: 0 };
  const unique = [...new Map(models.map((m) => [m.id, m])).values()]
    .filter((m) => isUsable(m) && brief.taskInfo.tags.includes(m.pipeline_tag));
  const ranked = [];
  for (const m of unique) {
    const a = assess(m, brief);
    if (a.excluded) removed[a.excluded]++;
    else ranked.push(a);
  }
  ranked.sort((a, b) => b.score - a.score || (b.facts.downloads ?? 0) - (a.facts.downloads ?? 0) || a.id.localeCompare(b.id));
  const seen = new Set();
  const picks = [];
  for (const { score, excluded, ...pick } of ranked) {
    if (seen.has(family(pick.id))) continue;
    seen.add(family(pick.id));
    picks.push(pick);
    if (picks.length === 3) break;
  }
  return { picks, considered: unique.length, removed, task: { id: brief.taskInfo.id, label: brief.taskInfo.label, sure: brief.sure }, caution: brief.profile.caution };
}
