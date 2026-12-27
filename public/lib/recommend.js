import { PROBLEMS } from './problems.js';
import { classifyLicence } from './licence.js';
import { onlyOldFiles } from './files.js';
import { modelNeeds, appleOnly, estimateFit } from './hardware.js';
import { detectLanguage, detectPair, detectTask, isHinglish, languageName, taskById, CHAT, TASKS } from './tasks.js';
import { findSubjects, offTopic, alsoAbout } from './subjects.js';
import { resolveField } from './profiles.js';
import { family } from './names.js';
import { waysToRun } from './run.js';
export { family };

export const SMALL_BUDGET_GB = 24;
const GENERATOR_TAGS = new Set(CHAT);
// Chat models tuned for one narrow job, which are poor at open-ended writing.
const NARROW = /router|reward|judge|guard|embed|moderat|function|ocr|caption|doc(ling|tags)|table|chart|(^|[-_/])(vqa|gui|captioner)|grounding|robot|[-_]vla[-_]/i;
// Models that check, score or steer rather than say what a picture holds.
const GUARDS = /guard|reward|judge|moderat|nsfw|robot|[-_]vla([-_]|$)|[-_]gui([-_]|$)/i;
const ID = /^[\w.-]+(\/[\w.-]+)?$/;

// These work with sounds, pictures or numbers, so the language someone types in says nothing about the model they need.
const WORDLESS = new Set(['audio-clean', 'sound-classify', 'speakers', 'video-create', 'forecast', 'table-predict', 'make-3d', 'image-search', 'background', 'image-edit', 'image-create', 'image-detect', 'image-classify', 'image-outline', 'image-depth']);
function languageNeeded(goal, task) {
  const language = detectLanguage(goal);
  // Someone who types Hinglish may want English writing, but the voices they record are most likely Hindi.
  if (!language && task === 'speech-to-text' && isHinglish(goal)) return { name: languageName('hi'), code: 'hi', named: false };
  return language && (language.named || !WORDLESS.has(task)) ? language : null;
}

export function readBrief(answers) {
  const detected = detectTask(answers.goal);
  const taskInfo = taskById(answers.task) ?? detected.task;
  return { ...answers, taskInfo, sure: Boolean(taskById(answers.task)) || detected.sure, language: languageNeeded(answers.goal, taskInfo.id), profile: resolveField(answers.field),
    subjects: findSubjects(answers.goal, taskInfo.id), pair: taskInfo.id === 'translation' ? detectPair(answers.goal) : null,
    // Speech in another language that should come out as English text.
    toEnglish: taskInfo.id === 'speech-to-text' && Boolean(detectLanguage(answers.goal)?.named) && /\b(to|into) english\b|translat|(अंग्रेज़?ी|इंग्रजी|इंग्लिश) में|इंग्रजीत/i.test(answers.goal) };
}

export function isUsable(m) {
  const tags = m.tags ?? [];
  if (!ID.test(m.id ?? '') || m.private || m.disabled) return false;
  if (tags.some((t) => /^(lora|adapter|peft)$/i.test(t) || t.startsWith('base_model:adapter:')) || m.library_name === 'peft') return false;
  if (tags.some((t) => /^(not-for-all-audiences|uncensored|no-refusals|abliterated|nsfw)$/i.test(t)) || /uncensored|abliterated|heretic|nsfw/i.test(m.id)) return false;
  // Parts of a larger model, which do nothing useful alone.
  // Add-ons that steer another model.
  if (/controlnet|ip-adapter|t2i-adapter/i.test(m.id)) return false;
  if (/companion|decoder|vavae|[-_]vae|vae$|vocoder|bigvgan|codec|mmproj|text-encoder|forced-?aligner|acestep-5hz-lm/i.test(m.id.split('/').pop())) return false;
  return !/tokenizer|tiny-random|internal-testing|(^|[/_-])(dummy|test-model)/i.test(m.id);
}

const wordTest = (word) => ({ word, re: new RegExp(`(^|[^a-z])${word.replace(/[^\p{L}\p{N}]/gu, '')}([^a-z]|$)`, 'iu') });

// Words too general to show that a model suits a goal.
const GENERAL = new Set(['about', 'answer', 'aloud', 'audio', 'sound', 'speech', 'voice', 'customer', 'create', 'describe', 'document', 'draft', 'extract', 'generate', 'image', 'language', 'large', 'model',
  'photo', 'picture', 'question', 'search', 'short', 'small', 'student', 'their', 'these', 'those', 'using', 'weekly', 'daily', 'write', 'classify', 'find', 'from', 'into', 'long', 'make', 'sort', 'text', 'that', 'this', 'with', 'work']);
export const goalWords = (goal) => [...new Set((goal.toLowerCase().match(/\p{L}{4,}/gu) ?? []).map((w) => w.replace(/([^s])s$/, '$1')))].filter((w) => !GENERAL.has(w));

// Our own tests cover written answers, search by meaning, sorting text, finding names, and translation between English and Hindi or Marathi.
const TRANSLATION_TESTS = ['hindi to english', 'english to hindi', 'marathi to english', 'english to marathi'];
const WRITING_TASKS = new Set(['write', 'summarise']);
const TESTED_FIELDS = ['law', 'education', 'retail', 'healthcare', 'finance', 'software'];
/**
 * Which of our tests to use: Hindi for goals in or about Hindi, then the person's own field, or "general" for all fields together.
 * Null for tasks we do not test.
 */
export function testField(brief, tests = []) {
  const ready = (f) => !tests.length || tests.some((t) => t.fields[f]);
  const language = brief.language?.code;
  if (brief.taskInfo.id === 'search') {
    // A test in another language says little, so there is none for the rest.
    const field = language ? { hi: 'hindi search', mr: 'marathi search' }[language] : 'search';
    return field && ready(field) ? field : null;
  }
  // Our pictures are bills, signs, charts and forms, with questions in English. They say nothing about plants, X-rays or handwriting.
  if (brief.taskInfo.id === 'image-read') return !language && brief.subjects.every((s) => ['invoices', 'reading text in images'].includes(s.name)) && ready('pictures') ? 'pictures' : null;
  if (brief.taskInfo.id === 'text-to-speech') {
    const field = language ? { hi: 'hindi reading', mr: 'marathi reading' }[language] : 'reading';
    return field && ready(field) ? field : null;
  }
  if (brief.taskInfo.id === 'speech-to-text') {
    const field = language ? { hi: 'hindi speech', mr: 'marathi speech' }[language] : 'speech';
    return field && ready(field) ? field : null;
  }
  if (brief.taskInfo.id === 'translation') {
    const field = brief.pair ? `${languageName(brief.pair.from)} to ${languageName(brief.pair.to)}`.toLowerCase() : '';
    return TRANSLATION_TESTS.includes(field) && ready(field) ? field : null;
  }
  if (brief.taskInfo.id === 'classify') {
    // Our texts are shop reviews and customer messages. They say little about finance, spam and other subjects.
    const names = brief.subjects.map((s) => s.name).join();
    const field = language || brief.profile.id === 'finance' ? null : { sentiment: 'sentiment', '': 'sorting' }[names];
    return field && ready(field) ? field : null;
  }
  if (brief.taskInfo.id === 'extract') {
    // Our sentences hold people, places and organisations. They say little about medicines, genes or other subjects.
    const field = language ? { hi: 'hindi names', mr: 'marathi names' }[language] : 'names';
    return field && !brief.subjects.length && ready(field) ? field : null;
  }
  // Our series are sales, calls and visitors. Share prices do not follow such patterns.
  if (brief.taskInfo.id === 'forecast') return !brief.subjects.length && ready('forecast') ? 'forecast' : null;
  // Our photos show everyday things. They say little about crops, x-rays or other subjects.
  if (brief.taskInfo.id === 'image-classify') return !brief.subjects.length && ready('photos') ? 'photos' : null;
  if (!WRITING_TASKS.has(brief.taskInfo.id)) return null;
  const own = { hi: 'hindi', mr: 'marathi' }[brief.language?.code];
  if (own && ready(own)) return own;
  return TESTED_FIELDS.includes(brief.profile.id) && ready(brief.profile.id) ? brief.profile.id : 'general';
}
/** A test's name inside a sentence, such as "our Hindi questions". */
export const fieldName = (field) => (field === 'general' ? 'test' : field === 'pictures' ? 'picture' : field === 'photos' ? 'photo sorting' : field.replace(/hindi|marathi|english/g, (w) => w[0].toUpperCase() + w.slice(1)));
/** Our own test of a model for one field, or null. */
export function findTest(id, field, tests) {
  const author = (x) => x.split('/')[0].toLowerCase();
  tests = tests.filter((r) => (field === 'general' ? r.fields.law : r.fields[field]));
  // The same author often publishes a model and its compressed files separately.
  const t = tests.find((r) => r.repo === id) ?? tests.find((r) => r.base === id) ?? tests.find((r) => author(r.repo) === author(id) && family(r.repo) === family(id));
  const answers = field === 'general' ? t && Object.entries(t.fields).filter(([f]) => f !== 'hindi' && f !== 'marathi').flatMap(([, a]) => a) : t?.fields[field];
  // Search tests also record the place of the right passage.
  const first = answers?.[0]?.place ? answers.filter((a) => a.place === 1).length : null;
  return answers ? { repo: t.repo, file: t.file, date: t.date, speed: t.speed ?? null, long: t.long?.[field] ?? null, answers, first, right: answers.filter((a) => a.correct).length, total: answers.length } : null;
}

/** The models that did best in the test for this goal, best first. Weak ones are left out. */
export function testLeaders(answers, tests, limit) {
  const field = testField(readBrief(answers), tests);
  if (!field) return [];
  return tests.map((t) => ({ repo: t.repo, base: t.base, test: findTest(t.repo, field, tests) })).filter(({ test }) => test && test.right / test.total >= 0.7)
    .sort((a, b) => b.test.right / b.test.total - a.test.right / a.test.total).slice(0, limit);
}

const FIXED_LABELS = new Set(['classify', 'extract', 'image-classify', 'image-detect', 'image-outline', 'sound-classify', 'audio-clean', 'background', 'speakers', 'make-3d', 'forecast']);
// Rerankers are listed as text classifiers, but they score search results.
const RERANKER = /rerank|ms-marco/i;

const INDIC = new Set(['hi', 'mr', 'gu', 'ta', 'te', 'bn', 'kn', 'ml', 'pa', 'ur', 'ne', 'as', 'or', 'sa']);
/** Whether a model covers a translation direction: "yes", "lists" (both languages), "no" or "unknown". */
export function translates(m, { from, to }, lists) {
  const name = m.id.split('/')[1]?.toLowerCase() ?? '';
  // T5 was trained to translate from English only, whatever its listing suggests.
  if (/^t5-(small|base|large|3b|11b)$/.test(name)) return from === 'en' && ['de', 'fr', 'ro'].includes(to) ? 'yes' : 'no';
  // "indic" stands for the languages of India.
  const indic = /(?:^|[-_])(en|indic)-(en|indic)(?:[-_]|$)/.exec(name);
  if (indic && indic[1] !== indic[2]) {
    const covers = (part, code) => (part === 'en' ? code === 'en' : INDIC.has(code));
    return covers(indic[1], from) && covers(indic[2], to) ? 'yes' : 'no';
  }
  const pair = /opus-mt-(?:tc-\w+-)?([a-z]{2,3})-([a-z]{2,3})(?:-|$)/.exec(name) ?? /^translate-([a-z]{2,3})-([a-z]{2,3})$/.exec(name) ?? /(?:^|[-_])([a-z]{2})-(?:to-)?([a-z]{2})(?:[-_]|$)/.exec(name);
  if (pair && (/opus-mt|^translate-/.test(name) || (/^(en|hi|de|fr|es|it|zh|ja|ko|ru|ar|mr|ta|te|bn|gu)$/.test(pair[1]) && /^(en|hi|de|fr|es|it|zh|ja|ko|ru|ar|mr|ta|te|bn|gu)$/.test(pair[2])))) {
    const covers = (part, code) => part === code || part === 'mul';
    return covers(pair[1], from) && covers(pair[2], to) ? 'yes' : 'no';
  }
  if (lists(from) && lists(to)) return 'lists';
  return 'unknown';
}

/** For models that make video or 3D: do they start from a picture, from words, or both? Null when the listing does not say. */
function startsFrom(m) {
  const has = (from) => m.pipeline_tag?.startsWith(`${from}-to-`) || (m.tags ?? []).some((t) => t.startsWith(`${from}-to-`) && /-(video|3d)$/.test(t));
  const both = /(^|[-_.])ti2v/i.test(m.id);
  const picture = both || has('image') || /(^|[-_.])i2v/i.test(m.id);
  const words = both || has('text') || /(^|[-_.])t2v/i.test(m.id);
  return picture && words ? 'both' : picture ? 'picture' : words ? 'words' : null;
}

const FIT = { yes: 24, compact: 21, slow: 12, unknown: 3, no: 0 };

function assess(m, brief) {
  const tags = m.tags ?? [];
  const licence = classifyLicence(m);
  const needs = modelNeeds(m, GENERATOR_TAGS.has(m.pipeline_tag), { ...brief, sees: brief.taskInfo.id === 'image-read' });
  const apple = appleOnly(m);
  const fit = estimateFit({ ...needs, appleOnly: apple }, brief);
  const ownTags = tags.filter((t) => !/^(region|license|base_model|arxiv|endpoints_compatible|deploy)/.test(t));
  const words = `${m.id} ${ownTags.join(' ')}`;
  const term = brief.termTests.find((t) => t.re.test(words))?.word;
  const languages = [m.cardData?.language].flat().filter((l) => typeof l === 'string').map((l) => l.toLowerCase());
  const lists = (code) => languages.includes(code) || tags.includes(code);
  const speaks = brief.language && lists(brief.language.code);
  const downloads = Number.isFinite(m.downloads) ? m.downloads : null;
  // A field match counts for less when hardly anyone uses the model.
  const trackRecord = Math.min(1, Math.log10((downloads ?? 0) + 1) / 5) ** 2;
  const goalWord = brief.goalTests.find((t) => t.word !== term && !brief.subjects.some((s) => s.goal.test(t.word)) && t.re.test(words))?.word;
  const mustBeLocal = brief.privacy === 'device' || brief.budget === 'free';
  const minNeed = Math.min(needs.publishedGB ?? Infinity, needs.compactGB ?? Infinity);

  let excluded = null;
  if (apple && !['apple', 'unknown'].includes(brief.gpu)) excluded = 'apple';
  else if (brief.pair && translates(m, brief.pair, lists) === 'no') excluded = 'language';
  else if (brief.commercial === 'yes' && licence.status === 'no') excluded = 'licence';
  else if (mustBeLocal && fit.status === 'no') excluded = 'hardware';
  else if (brief.budget === 'small' && fit.status === 'no' && minNeed > SMALL_BUDGET_GB) excluded = 'budget';

  const reasons = [];
  const cautions = [];
  const writing = WRITING_TASKS.has(brief.taskInfo.id);
  const chat = CHAT.includes(m.pipeline_tag);
  let score = m.pipeline_tag === brief.taskInfo.tags[0] || (writing && chat) ? 30 : 26;
  const subject = brief.subjects.find((s) => s.model.test(words.toLowerCase()));
  const zeroShot = m.pipeline_tag.startsWith('zero-shot') || (brief.taskInfo.id === 'extract' && /^gliner/.test(m.library_name ?? ''));
  reasons.push(writing && chat ? 'A model that writes and answers questions, which suits your goal.' : `Listed for ${m.pipeline_tag.replaceAll('-', ' ')}, which suits your goal.`);
  if ((writing && NARROW.test(m.id.split('/').pop())) || (brief.taskInfo.id === 'image-read' && GUARDS.test(m.id.split('/').pop()))) { score -= 25; cautions.push('Its name suggests it is made for a narrower job.'); }
  if (subject) {
    // Models with fixed labels are only useful if they know the subject, so it counts for more there.
    score += (FIXED_LABELS.has(brief.taskInfo.id) ? 26 : 12) * (0.4 + 0.6 * trackRecord);
    reasons.push(`Its name or tags suggest it is made for ${subject.name}.`);
    if (['classify', 'extract'].includes(brief.taskInfo.id) && alsoAbout(m.id, brief.subjects, brief.profile.terms)) { score -= 14; cautions.push('Its name suggests it was made for a narrower subject than yours.'); }
  } else if (zeroShot) {
    score += offTopic(m.id, brief.subjects, brief.profile.terms) ? 0 : 16;
    // Models of everyday photos know little about scans of the body.
    const body = brief.taskInfo.id === 'image-classify' && brief.subjects.find((x) => ['X-rays', 'skin'].includes(x.name));
    if (body) { score -= 24; cautions.push(`Nothing in its listing mentions ${body.name}. Most models that take your own labels learned from everyday photos.`); }
    reasons.push(m.pipeline_tag === 'zero-shot-object-detection' ? 'You can name the objects it should look for.' : m.pipeline_tag === 'token-classification' ? 'You can tell it what to look for, in your own words.' : 'You can give it your own labels.');
  } else if (FIXED_LABELS.has(brief.taskInfo.id)) {
    if (offTopic(m.id, brief.subjects, brief.profile.terms)) { score -= 22; cautions.push('Its name suggests it is made for a different purpose.'); }
    else if (brief.subjects.length) cautions.push(`Nothing in its listing mentions ${brief.subjects[0].name}. Check its page.`);
  }
  if (brief.taskInfo.id === 'music' && !subject && !/song/i.test(brief.goal) && /sing(er|ing)\b/i.test(words)) { score -= 20; cautions.push('It is listed for singing voices, not for music in general.'); }
  if (brief.taskInfo.id === 'speakers' && /[-_/]segmentation([-_.]|$)/i.test(m.id)) { score -= 24; cautions.push('It is one part of a speaker tool. Its makers say it cannot handle a full recording on its own.'); }
  if (['video-create', 'make-3d'].includes(brief.taskInfo.id)) {
    const wants = /\b(photo|image|picture|drawing|sketch|scan|floor ?plan|blueprint)/i.test(brief.goal) ? 'picture' : 'words';
    const from = startsFrom(m);
    if (from === wants || from === 'both') { score += 6; if (wants === 'picture') reasons.push('It can start from a picture, as your goal needs.'); }
    else if (from) { score -= 24; cautions.push(wants === 'picture' ? 'It is listed as starting from words, not from your picture.' : 'It is listed as starting from a picture, which you would need to supply.'); }
  }
  if (brief.taskInfo.id === 'image-edit' && (/super-?res|upscal|esrgan|imagesr|[-_]sr([-_.]|$)/i.test(words) || (m.details?.siblings ?? []).filter((f) => /(^|[/_-])[1-8]x[-_]|_x[234][_.]|esrgan/i.test(f.rfilename)).length > 4) && (/colou?r/i.test(brief.goal) || !/upscal|enhanc|sharp|resol|clear|restor|improv|blur|quality|old|bigger|larger/i.test(brief.goal))) { score -= 20; cautions.push('Its name, tags or files suggest it is for making pictures sharper or larger, not for changing what is in them.'); }
  if (brief.taskInfo.id === 'image-edit' && /refiner|tatami|marigold|normal[-_]?map|pbr/i.test(m.id)) { score -= 24; cautions.push('Its name suggests it is made for a narrower job.'); }
  if (brief.taskInfo.id === 'image-read' && /grandstaff|sheet[-_]?music/i.test(m.id) && !/music|notation|score/i.test(brief.goal)) { score -= 40; cautions.push('Its name suggests that it reads sheet music.'); }
  if (/pneumonia|chest|lung|covid|tubercul/i.test(brief.goal) && /fracture|bone|knee|dental/i.test(m.id)) { score -= 24; cautions.push('Its name suggests it looks for a different problem.'); }
  if (brief.toEnglish) {
    // Whisper's own page says that every size but turbo translates speech into English.
    if (/^(openai\/whisper|systran\/faster-whisper)-(tiny|base|small|medium|large)(-v[23])?$/i.test(m.id)) { score += 14; reasons.push('It can write speech in another language down in English.'); }
    else { score -= 14; cautions.push(/turbo/i.test(m.id) ? 'It was not trained to translate. It writes down the language it hears.' : 'We cannot confirm that it translates. It may write down the language it hears.'); }
  }
  if (brief.taskInfo.id === 'music' && /\bsongs?\b|गाना|गाणे/i.test(brief.goal) && /sound-?effect|\bsfx/i.test(m.id)) { score -= 24; cautions.push('Its name suggests that it makes sound effects, not songs.'); }
  if (brief.taskInfo.id === 'music' && /tts|speech|voice/i.test(m.id.split('/').pop())) { score -= 24; cautions.push('Its name suggests that it reads text aloud, not that it makes music.'); }
  if (PROBLEMS[m.id]) { score -= 40; cautions.push(PROBLEMS[m.id]); }
  // A test of the compressed copy we suggest counts, since that is the file people would run.
  const test = brief.tests ? findTest(m.id, brief.testField, brief.tests) ?? (needs.file ? findTest(needs.file.repo, brief.testField, brief.tests) : null) : null;
  if (brief.pair) {
    // A good score in our own test shows the direction works, whatever the listing says.
    const proven = test && test.right / test.total >= 0.7;
    const fits = proven ? 'proven' : translates(m, brief.pair, lists);
    const way = `${languageName(brief.pair.from)} to ${languageName(brief.pair.to)}`;
    if (fits === 'proven') score += 32;
    if (fits === 'yes') { score += /-mul-/.test(m.id) ? 24 : 32; reasons.push(`Its name says it translates ${way}.`); }
    if (fits === 'lists') { score += 10; reasons.push(`Lists both ${languageName(brief.pair.from)} and ${languageName(brief.pair.to)}.`); }
    if (fits === 'unknown') cautions.push(`Its listing does not say whether it translates ${way}.`);
  }
  if (term) { score += 14 * trackRecord; reasons.push(`Its name or tags mention “${term}”, which is close to your field.`); }
  if (goalWord) { score += 8 * trackRecord; reasons.push(`Its name or tags mention “${goalWord}”, a word from your goal.`); }
  if (brief.pair) {
    // Direction is handled above.
  } else if (brief.language) {
    // Our own test in that language is better proof than the listing, which often leaves languages out.
    const shown = test && brief.testField.startsWith(brief.language.name.toLowerCase()) && test.right / test.total >= 0.7;
    if (speaks) { score += 18; reasons.push(`Lists ${brief.language.name} as a supported language.`); }
    else if (shown) score += 18;
    else if (languages.length && !['multilingual', 'mul'].some(lists)) { score -= 14; cautions.push(`Its listing names other languages, not ${brief.language.name}.`); }
    else cautions.push(`${brief.language.name} support is unknown. The listing does not mention it.`);
  } else if (!lists('en') && !lists('multilingual') && (languages.length || detectLanguage(m.id))) {
    // The goal is in English, so a model listed only for other languages is probably a poor fit.
    score -= 25; cautions.push('It appears to be for another language, not English.');
  }

  score += FIT[fit.status];
  if (fit.status === 'yes' || fit.status === 'compact') reasons.push(brief.privacy === 'device' ? 'Small enough to keep your data on this laptop.' : 'Small enough to run on your laptop.');
  if (fit.status === 'slow') reasons.push('Should run on your laptop, though slowly.');
  if (apple) { score -= brief.gpu === 'apple' ? 0 : 12; cautions.push('It runs only on Apple computers.'); }
  else if (fit.status === 'no') cautions.push('You would need a stronger computer or a rented one.');
  if (fit.status === 'unknown') cautions.push(brief.privacy === 'device' ? 'We cannot confirm it will run on your device, which your privacy choice requires.' : 'We cannot confirm it will run on your laptop.');

  if (brief.commercial !== 'no') {
    score += { yes: 15, conditional: 8, unknown: -10, no: -10 }[licence.status];
    if (licence.status === 'yes') reasons.push('Its licence allows commercial use.');
    if (licence.status === 'conditional') cautions.push('Read the licence conditions before commercial use.');
    if (licence.status === 'unknown') cautions.push('Do not use it commercially until you have confirmed the licence.');
    if (licence.status === 'no') cautions.push('You cannot use it commercially under this licence.');
  } else if (licence.status === 'unknown') score -= 5;

  if (test) {
    // Half marks is neutral. A strong result can outweigh popularity, a weak one counts against the model.
    score += (test.right / test.total - 0.5) * 40 + (test.first ? (test.first / test.total) * 6 : 0);
    const line = brief.taskInfo.id === 'translation' ? `Kept the facts in ${test.right} of our ${test.total} ${fieldName(brief.testField)} sentences.`
      : brief.taskInfo.id === 'extract' ? `Found the right names, and nothing else, in ${test.right} of our ${test.total}${brief.language ? ` ${brief.language.name}` : ''} sentences.`
      : brief.taskInfo.id === 'forecast' ? `Came close to what happened next in ${test.right} of our ${test.total} number series.`
      : brief.taskInfo.id === 'image-classify' ? `Put ${test.right} of our ${test.total} photos in the right group.`
      : brief.taskInfo.id === 'image-read' ? `Answered ${test.right} of ${test.total} questions about our pictures correctly.`
      : brief.taskInfo.id === 'text-to-speech' ? `Read ${test.right} of our ${test.total}${brief.language ? ` ${brief.language.name}` : ''} sentences clearly enough for a listening model to get the facts.`
      : brief.taskInfo.id === 'speech-to-text' ? `Kept the facts in ${test.right} of our ${test.total} ${fieldName(brief.testField)} recordings.`
      : `Answered ${test.right} of ${test.total} of our ${fieldName(brief.testField)} questions correctly.`;
    if (test.right / test.total >= 0.7) reasons.push(line); else cautions.push(line);
    // Most recordings are long, so losing much of one matters as much as mishearing a sentence.
    if (test.long && test.right - test.long.right > 2) {
      score -= ((test.right - test.long.right) / test.total) * 40;
      cautions.push(`Lost much of a longer recording: kept the facts in only ${test.long.right} of the same ${test.long.total} sentences when they were joined into one.`);
    }
  }

  if (writing && chat) {
    // Some makers leave the chat tag off, but "it" and "instruct" in a name mean it was tuned to follow instructions.
    if (tags.includes('conversational') || /[-_](it|instruct|chat)([-_.]|$)/i.test(m.id)) score += 8;
    else cautions.push('It is not marked as a chat model, so it may not follow instructions.');
    // Larger models tend to handle open-ended writing better, so prefer them only among those that fit.
    if (needs.params && fit.status !== 'no') {
      const size = Math.log2(needs.params / 5e8);
      // Below about half a billion parameters, written answers fall apart quickly.
      score += size < 0 ? Math.max(-16, size * 7) : Math.min(8, size * 2);
    }
  }
  if (downloads) score += Math.min(16, Math.log10(downloads + 1) * 2.5);
  if (downloads !== null && downloads < 500) cautions.push('Few people have downloaded it, so test it carefully.');
  if (downloads >= 100000) reasons.push('Widely used.');
  if (needs.noCopy && !fit.needGB) cautions.push('We found no ready-made compressed copy.');
  if (needs.others?.length) cautions.push(`It also needs ${needs.others.length} other files of about ${Math.round(needs.others.reduce((sum, p) => sum + p.gb, 0) * 10) / 10} GB together, to read your words and to make the final result. The memory shown includes them.`);
  else if (needs.others) cautions.push('This may be only the main part. Others, to read your words and to make the final result, are often separate files, so expect it to need more memory than shown.');
  if (needs.file && !needs.file.common) cautions.push('Its files use an unusual format. Follow the author’s instructions to run it.');
  if (fit.compact && needs.file && needs.file.repo !== m.id) cautions.push(`The compressed copy is by ${needs.file.repo.split('/')[0]}, not the model’s author.`);
  if (m.details && !needs.file && onlyOldFiles(m.details.siblings)) { score -= 6; cautions.push('Its files are in an older format that the newest PyTorch may refuse to open.'); }
  if (m.gated) { score -= 4; cautions.push('You must sign in and accept terms on Hugging Face before downloading.'); }
  if (tags.includes('custom_code')) { score -= 6; cautions.push('It runs code supplied by the author. Review that code first.'); }

  const rounded = (n) => (n === null ? null : Math.round(n * 10) / 10 || 0.1);
  return { excluded, score, id: m.id, url: `https://huggingface.co/${m.id}`, licence, fit, reasons, cautions, test, about: subject?.name ?? null,
    needs: { params: needs.params, publishedGB: rounded(needs.publishedGB), compactGB: rounded(needs.compactGB) },
    // Null until the model's file list has been read.
    file: needs.file ?? null, run: m.details ? waysToRun({ ...m, info: m.details.info }, needs.file, { sees: brief.taskInfo.id === 'image-read', language: brief.language?.name, code: brief.language?.code, to: brief.pair?.to, toEnglish: brief.toEnglish }) : null, gated: Boolean(m.gated),
    facts: { downloads, updated: typeof m.lastModified === 'string' ? m.lastModified.slice(0, 10) : null, languages: languages.slice(0, 6), moreLanguages: Math.max(0, languages.length - 6) } };
}

function prepare(answers, tests) {
  const brief = readBrief(answers);
  brief.testField = testField(brief, tests);
  brief.tests = brief.testField ? tests : null;
  // Built once per search, not per model: it keeps slow phones quick.
  brief.termTests = brief.profile.terms.map(wordTest);
  brief.goalTests = goalWords(brief.goal).map(wordTest);
  return brief;
}

/** Facts about one model for one laptop, with no goal to judge it against. `field` is the test to show, if it has been through it. */
export function inspect(m, hardware, tests = [], field = null) {
  const task = (CHAT.includes(m.pipeline_tag) ? taskById('write') : TASKS.find((t) => t.tags.includes(m.pipeline_tag))) ?? null;
  const brief = prepare({ field: '', goal: '', task: task?.id, budget: 'flexible', privacy: 'any', commercial: 'unsure', ...hardware }, tests);
  const shown = [field, brief.testField].find((f) => f && findTest(m.id, f, tests));
  // Otherwise any test it has been through is better than none.
  brief.testField = shown ?? Object.keys(tests.find((t) => t.repo === m.id || t.base === m.id)?.fields ?? {}).find((f) => findTest(m.id, f, tests)) ?? brief.testField;
  brief.tests = brief.testField ? tests : null;
  const { score, excluded, reasons, ...facts } = assess({ ...m, pipeline_tag: m.pipeline_tag ?? '' }, brief);
  // Reasons compare a model with a goal, and there is none here.
  return { ...facts, reasons: [], made: task?.label ?? m.pipeline_tag?.replaceAll('-', ' ') ?? null, testField: brief.testField };
}

const suits = (m, { tags, also }) => tags.includes(m.pipeline_tag) || Boolean(also && m.pipeline_tag === also.tag && m.tags?.includes(also.filter));

export function recommend(answers, models, tests = []) {
  const brief = prepare(answers, tests);
  const removed = { apple: 0, licence: 0, hardware: 0, budget: 0, language: 0 };
  const unique = [...new Map(models.map((m) => [m.id, m])).values()]
    .filter((m) => isUsable(m) && suits(m, brief.taskInfo) && !(brief.taskInfo.id === 'classify' && RERANKER.test(`${m.id} ${(m.tags ?? []).join(' ')}`)));
  const ranked = [];
  for (const m of unique) {
    const a = assess(m, brief);
    if (a.excluded) removed[a.excluded]++;
    else ranked.push(a);
  }
  ranked.sort((a, b) => b.score - a.score || (b.facts.downloads ?? 0) - (a.facts.downloads ?? 0) || a.id.localeCompare(b.id));
  // The original of a compressed copy, as its page states. A model and its copy should not both take a place.
  const original = (id) => { const from = (unique.find((m) => m.id === id).tags ?? []).filter((t) => t.startsWith('base_model:quantized:')); return from.length === 1 ? from[0].slice(21) : id; };
  // Picture and video models are often republished as faster versions of the same one.
  const kin = (id) => (['video-create', 'image-create', 'image-edit'].includes(brief.taskInfo.id) ? family(id).replace(/fast|turbo|lightning|distill(ed)?|fullattn|diffusers/g, '').replace(/^[-_.]+|[-_.]+$/g, '').replace(/[-_.]{2,}/g, '-') : brief.taskInfo.id === 'speakers' ? family(id).replace(/pyannote|[^a-z\d]/g, '') : family(id));
  const same = (a, b) => kin(a.id) === kin(b.id) || original(a.id) === original(b.id);
  // First pass: one model per author, for a real choice. Second pass: fill any gaps.
  const chosen = [];
  for (const onePerAuthor of [true, false]) {
    for (const a of ranked) {
      if (chosen.length === 3) break;
      if (chosen.some((c) => same(c, a) || (onePerAuthor && c.id.split('/')[0] === a.id.split('/')[0]))) continue;
      chosen.push(a);
    }
  }
  const picks = ranked.filter((a) => chosen.includes(a)).map(({ score, excluded, ...pick }) => pick);
  const others = [];
  for (const a of ranked) {
    if (others.length === 6) break;
    if ([...chosen, ...others].some((c) => same(c, a))) continue;
    others.push(a);
  }
  // Models of unknown size that would take a place if their files turned out to be small enough.
  const last = Math.min(...chosen.map((a) => a.score));
  const unsized = ranked.filter((a) => a.fit.status === 'unknown' && !chosen.includes(a) && a.score - FIT.unknown + FIT.yes > last).map((a) => a.id);
  const tested = brief.tests ? unique.filter((m) => findTest(m.id, brief.testField, tests)).length : null;
  return { picks, unsized, others: others.map(({ id, url, fit, licence, facts, test }) => ({ id, url, fit, licence, facts, test })), considered: unique.length, tested, testField: brief.testField, removed, task: { id: brief.taskInfo.id, label: brief.taskInfo.label, sure: brief.sure, note: brief.taskInfo.note }, caution: brief.profile.caution };
}
