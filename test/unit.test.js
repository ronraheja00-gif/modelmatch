import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { SORTING } from '../public/evals/sorting.js';
import { PHOTOS } from '../public/evals/photos.js';
import { FORECAST, closeEnough, missedBy } from '../public/evals/forecast.js';
import { NAMES, allFound, read as readNames, write as writeNames } from '../public/evals/names.js';
import { TRANSLATION } from '../public/evals/translation.js';
import { READING, SPEECH, recordingOf } from '../public/evals/speech.js';
import { PICTURES } from '../public/evals/pictures.js';
import { SEARCH } from '../public/evals/search.js';
import { PROMPTS } from '../public/evals/prompts.js';
import { detectTask, detectLanguage, detectPair, TASKS } from '../public/lib/tasks.js';
import { PROFILES, resolveField } from '../public/lib/profiles.js';
import { findSubjects } from '../public/lib/subjects.js';
import { classifyLicence } from '../public/lib/licence.js';
import { effort, speedText } from '../public/lib/speed.js';
import { modelNeeds, estimateFit, laptopMemory } from '../public/lib/hardware.js';
import { chooseFile, ggufFiles, weightsGB } from '../public/lib/files.js';
import { match, read } from '../public/lib/match.js';
import { waysToRun } from '../public/lib/run.js';
import { buildQueries } from '../public/lib/hf.js';
import { PROBLEMS } from '../public/lib/problems.js';
import { parseName, parseNames } from '../public/lib/names.js';
import { fromHash, toHash, fromCheckHash, toCheckHash, fromCompareHash, toCompareHash } from '../public/lib/link.js';
import { translates, recommend, inspect, family, isUsable, testField, readBrief } from '../public/lib/recommend.js';

const answers = (o = {}) => ({ field: 'Retail', goal: 'Write product descriptions', budget: 'flexible', ram: '16', gpu: 'none', privacy: 'any', commercial: 'yes', ...o });
const model = (o = {}) => ({ id: 'example/chat-1b', pipeline_tag: 'text-generation', tags: ['conversational', 'license:apache-2.0'], downloads: 1000,
  safetensors: { parameters: { BF16: 1e9 }, total: 1e9 }, ...o });
const sized = (id, n, o = {}) => model({ id, safetensors: { parameters: { BF16: n }, total: n }, ...o });

test('goals map to the expected tasks', () => {
  for (const [goal, id] of Object.entries({
    'Sort customer reviews by sentiment': 'classify', 'Write product descriptions': 'write', 'Forecast weekly sales': 'forecast',
    'Draft lesson plans and quizzes': 'write', 'Transcribe recorded lectures': 'speech-to-text', 'Summarise long readings': 'summarise',
    'Search case files by meaning': 'search', 'Summarise contracts': 'summarise', 'Redact personal details from documents': 'extract',
    'Translate notices into Hindi': 'translation', 'Create images for posters': 'image-create', 'Classify photos of leaves': 'image-classify',
    'Turn speech into text': 'speech-to-text', 'Turn a podcast into text': 'speech-to-text', 'Turn text into speech': 'text-to-speech', 'Write a voice over script': 'write', 'Record a voice over': 'text-to-speech',
    'Answer questions about a picture': 'image-read', 'Turn photos into text': 'image-read', 'Make images from text': 'image-create', 'Blur faces in photos': 'image-detect', 'Find anomalies in sensor data': 'table-predict', 'Fix bugs': 'write',
    'Count products on shelves': 'image-detect', 'Read handwritten forms': 'image-read', 'Answer customer questions': 'write',
  })) assert.equal(detectTask(goal).task.id, id, goal);
});
test('an unclear goal is flagged, not guessed silently', () => assert.equal(detectTask('blah').sure, false));
test('every profile example is understood', () => {
  for (const p of PROFILES) for (const e of p.examples) assert.ok(detectTask(e).sure, e);
  assert.equal(new Set(TASKS.map((t) => t.id)).size, TASKS.length);
});
test('fields: profiles, aliases and anything else', () => {
  assert.equal(resolveField('Online shop').id, 'retail');
  assert.equal(resolveField('High school teacher').id, 'education');
  assert.equal(resolveField('Legal aid').id, 'law');
  assert.deepEqual(resolveField('Marine biology'), { id: 'other', label: 'Marine biology', examples: [], terms: ['marine', 'biology'], caution: resolveField('x').caution });
  assert.match(resolveField('Nursing').caution, /diagnosis/);
  assert.equal(resolveField('Lawn care').id, 'other');
});
test('language detection', () => {
  assert.equal(detectLanguage('Chat in Marathi').code, 'mr');
  assert.equal(detectLanguage('constructor'), null);
});

test('licences', () => {
  const s = (license, license_name) => classifyLicence({ cardData: { license, license_name } }).status;
  assert.equal(s('apache-2.0'), 'yes');
  assert.equal(s('cc-by-nc-4.0'), 'no');
  assert.equal(s('llama3.1'), 'conditional');
  assert.equal(s('creativeml-openrail-m'), 'conditional');
  assert.equal(s('gpl-3.0'), 'conditional');
  assert.equal(s('other', 'acme-terms'), 'unknown');
  assert.equal(s('other', 'acme-non-commercial'), 'no');
  assert.equal(s(['mit', 'cc-by-nc-4.0']), 'no');
  assert.equal(s('something-new'), 'unknown');
  assert.equal(classifyLicence({}).status, 'unknown');
  assert.equal(classifyLicence({ tags: ['license:mit'] }).status, 'yes');
});

test('model memory uses reported metadata only', () => {
  const n = modelNeeds(sized('a/b', 7e9), true);
  assert.ok(Math.abs(n.publishedGB - 16.8) < 0.01 && Math.abs(n.compactGB - 4.2) < 0.01);
  assert.deepEqual(modelNeeds({ id: 'a/some-7B' }, true), { params: null, publishedGB: null, compactGB: null });
  assert.equal(modelNeeds(sized('a/b', 1e9), false).compactGB, null);
  const q = modelNeeds(sized('a/b-AWQ', 1e9), true);
  assert.equal(q.params, null); assert.equal(q.compactGB, null);
  const g = modelNeeds({ id: 'a/b-GGUF', tags: ['gguf'], gguf: { total: 7e9 } }, true);
  assert.equal(g.publishedGB, null); assert.equal(g.params, 7e9);
  assert.equal(modelNeeds({ safetensors: { parameters: { MYSTERY: 5 }, total: 5 } }, false).publishedGB, null);
});
test('laptop estimate', () => {
  const fit = (n, ram, gpu) => estimateFit(modelNeeds(sized('a/b', n), true), { ram, gpu }).status;
  assert.equal(laptopMemory({ ram: '16', gpu: 'none' }).usableRam, 12);
  assert.equal(fit(5e8, '8', 'none'), 'yes');
  assert.equal(fit(7e9, '16', 'none'), 'slow');
  assert.equal(fit(7e9, '16', 'nvidia-8'), 'compact');
  assert.equal(fit(7e9, '32', 'apple'), 'yes');
  assert.equal(fit(70e9, '16', 'none'), 'no');
  assert.equal(fit(1e9, 'unknown', 'unknown'), 'unknown');
  assert.equal(fit(1e9, 'unknown', 'nvidia-8'), 'yes');
  assert.equal(fit(70e9, 'unknown', 'nvidia-8'), 'unknown');
  const unknown = estimateFit(modelNeeds({}, true), { ram: '16', gpu: 'none' });
  assert.equal(unknown.status, 'unknown'); assert.equal(unknown.needGB, null);
});

test('a reported size far below the name is not trusted', () => {
  const g = (id, total) => modelNeeds({ id, tags: ['gguf'], gguf: { total } }, true).params;
  assert.equal(g('a/Video-9B-GGUF', 1.5e9), null);
  assert.equal(g('a/Chat-1.3b-gguf', 1.3e9), 1.3e9);
  assert.equal(g('a/Mix-Q4', 4e9), 4e9);
});
test('goals in Hindi and Hinglish', () => {
  for (const [goal, id] of Object.entries({ 'product description likhna hai': 'write', 'photo se bill padhna': 'image-read', 'meeting ki recording ko text me likhna': 'speech-to-text',
    'दस्तावेज़ों का सारांश': 'summarise', 'गाना बनाना है': 'music', 'logo banana hai': 'image-create', 'agle mahine ki bikri ka anuman': 'forecast', 'हिंदी से अंग्रेजी में अनुवाद': 'translation' }))
    assert.deepEqual([detectTask(goal).task.id, detectTask(goal).sure], [id, true], goal);
  assert.equal(detectLanguage('ग्राहकों के सवालों के जवाब').code, 'hi');
});
test('goals in Marathi', () => {
  for (const [goal, id] of Object.entries({ 'कागदपत्रांमध्ये शोधा': 'search', 'साडीचे वर्णन लिहा': 'write', 'बिलाचा फोटो वाचा': 'image-read', 'मुलाखतीचे रेकॉर्डिंग मजकुरात बदला': 'speech-to-text', 'दुकानाचा लोगो बनवा': 'image-create',
    'पुढच्या महिन्याच्या विक्रीचा अंदाज': 'forecast', 'पिकाचा फोटो पाहून रोग ओळखा': 'image-classify', 'अर्जातून नावे काढा': 'extract', 'धडा वाचून दाखवा': 'text-to-speech' }))
    assert.deepEqual([detectTask(goal).task.id, detectTask(goal).sure, detectLanguage(goal).code], [id, true, 'mr'], goal);
  for (const goal of ['बगीचा कैसे सजाएँ', 'नीचे दी गई सूची', 'मुझे कहानी लिखवा दो', 'यह दवा क्या है']) assert.equal(detectLanguage(goal).code, 'hi', goal);
  assert.deepEqual([detectPair('इंग्रजीतून मराठीत भाषांतर'), detectPair('मराठीतून इंग्रजीत भाषांतर करा')], [{ from: 'en', to: 'mr' }, { from: 'mr', to: 'en' }]);
});
test('fields and subjects in Hindi and Marathi', () => {
  for (const [field, id] of Object.entries({ 'शिक्षण': 'education', 'कानून': 'law', 'किराना दुकान': 'retail', 'आरोग्य': 'healthcare', Shiksha: 'education', flaw: 'other', digital: 'other' })) assert.equal(resolveField(field).id, id, field);
  assert.deepEqual(resolveField('शेती').terms, resolveField('Farming').terms);
  const about = (goal) => [detectTask(goal).task.id, ...findSubjects(goal, detectTask(goal).task.id).map((s) => s.name)];
  assert.deepEqual(about('पिकाचा फोटो पाहून रोग ओळखा'), ['image-classify', 'plants']);
  assert.deepEqual(about('ग्राहकांचे अभिप्राय वेगवेगळे गट करा'), ['classify', 'sentiment']);
  assert.deepEqual(about('चेहरे पहचानना फोटो में'), ['image-detect', 'faces']);
  assert.deepEqual(about('बिल्ली की फोटो पढ़ना'), ['image-read'], 'a cat is not a bill');
});
test('a recording described in Hinglish is taken as Hindi', () => {
  const said = (goal) => recommend(answers({ goal }), [model({ pipeline_tag: 'automatic-speech-recognition' })]).picks[0].cautions.join();
  assert.match(said('mareez ki awaaz ko text me badalna'), /Hindi support is unknown/);
  assert.doesNotMatch(said('Transcribe interviews'), /Hindi/);
  assert.equal(detectTask('bill se jaankari nikalna').task.id, 'image-read');
  assert.equal(detectTask('Extract names from letters').task.id, 'extract');
});
test('typing in Hindi does not limit models that work with pictures', () => {
  const m = [model({ id: 'a/draws', pipeline_tag: 'text-to-image' })];
  assert.doesNotMatch(recommend(answers({ goal: 'दुकान का लोगो बनाना है' }), m).picks[0].cautions.join(), /Hindi support/);
  assert.match(recommend(answers({ goal: 'ग्राहकों को पत्र लिखना' }), [model()]).picks[0].cautions.join(), /Hindi support is unknown/);
});
test('more kinds of task', () => {
  for (const [goal, id] of Object.entries({ 'Detect helmets on workers': 'image-detect', 'Identify plant disease from photos': 'image-classify', 'Make short videos from text': 'video-create',
    'Generate background music': 'music', 'Remove noise from audio': 'audio-clean', 'Remove background from product photos': 'background', 'Restore old photos': 'image-edit', 'Bedtime story sunana': 'text-to-speech', 'Turn doctor notes into Marathi': 'translation', 'Convert Marathi speech to English': 'speech-to-text', 'Marathi notice typing from voice': 'speech-to-text', 'Predict gold rate': 'forecast', 'Turn a textbook page photo into a quiz': 'image-read', 'Read numbers from a machine screen': 'image-read', 'Spot fake cheques': 'image-classify', 'Remove cough from recording': 'audio-clean', 'Detect a stranger at the gate': 'image-detect', 'Dukan ke liye sasta logo': 'image-create', 'Find a logo in photos': 'image-detect', 'Split drums and guitar from a song': 'audio-clean', 'Ginti karo kitne grahak aaye camera se': 'image-detect', 'Remove patient names from notes': 'extract', 'Estimate crop yield': 'table-predict', 'Find angry callers in recordings': 'sound-classify', 'Reply to an angry customer': 'write', 'Detect pneumonia in x-rays': 'image-classify', 'Spot skin disease from photos': 'image-classify', 'Detect skin cancer early': 'image-classify', 'Predict delivery times': 'table-predict',
    'Make a lesson plan about music': 'write', 'Create captions for videos': 'speech-to-text', 'Identify birds from their calls': 'sound-classify', 'Solve maths problems': 'write',
    'Remove furniture from room photos': 'image-edit', 'Add captions to photos': 'image-read', 'Make photos brighter': 'image-edit', 'Remove noise from a recording': 'audio-clean', 'Rank resumes for a job': 'search', 'Match invoices to payments': 'search', 'Extract totals from invoices': 'image-read',
    'Read bills': 'image-read', 'Create invoices': 'write', 'Make charts from Excel': 'write', 'Design a sari': 'image-create', 'Gaane se vocals alag karna': 'audio-clean', 'Photo saaf karna': 'image-edit' }))
    assert.equal(detectTask(goal).task.id, id, goal);
});
test('translation direction', () => {
  const way = (g) => { const p = detectPair(g); return p && `${p.from}-${p.to}`; };
  assert.equal(way('Translate French articles to English'), 'fr-en');
  assert.equal(way('Translate notices into Hindi'), 'en-hi');
  assert.equal(way('Translate into English from German'), 'de-en');
  assert.equal(way('Hindi se English me anuvad'), 'hi-en');
  assert.equal(way('Translate my letters'), null);
  const mt = (id, o = {}) => model({ id, pipeline_tag: 'translation', tags: ['license:mit'], ...o });
  const r = recommend(answers({ goal: 'Translate contracts from German to English' }), [mt('google-t5/t5-small', { downloads: 9e7 }), mt('H/opus-mt-en-de', { downloads: 9e6 }), mt('H/opus-mt-de-en'), mt('x/unsure', { downloads: 9e6 })]);
  assert.deepEqual(r.picks.map((p) => p.id), ['H/opus-mt-de-en', 'x/unsure']);
  assert.equal(r.removed.language, 2);
  assert.match(r.picks[1].cautions.join(), /does not say whether it translates German to English/);
});
test('models with fixed labels must suit the subject', () => {
  const c = (id, o = {}) => model({ id, pipeline_tag: 'text-classification', tags: ['license:mit'], ...o });
  const pool = [c('a/sms-spam-detector', { downloads: 2e4 }), c('b/film-sentiment', { downloads: 9e6 }), c('c/bart-mnli', { pipeline_tag: 'zero-shot-classification', downloads: 1e6 }), c('d/reranker-large', { downloads: 9e7 })];
  const ids = (goal) => recommend(answers({ field: 'Security', goal }), pool).picks.map((p) => p.id);
  assert.deepEqual(ids('Detect spam emails'), ['a/sms-spam-detector', 'c/bart-mnli', 'b/film-sentiment']);
  assert.equal(ids('Sort support tickets by topic')[0], 'c/bart-mnli');
  assert.equal(ids('Sort reviews by sentiment')[0], 'b/film-sentiment');
});
test('only words from our own list are sent', () => {
  const sent = JSON.stringify(buildQueries(answers({ field: 'Security', goal: 'Detect helmets worn by secretname at secretplace' })));
  assert.match(sent, /helmet/);
  assert.ok(!sent.includes('secret'));
});

test('returns at most three distinct models', () => {
  const r = recommend(answers(), [model(), model(), model({ id: 'other/chat-1b-GGUF' }), sized('a/two', 1e9), sized('a/three', 1e9), sized('a/four', 1e9)]);
  assert.equal(r.picks.length, 3);
  assert.equal(new Set(r.picks.map((p) => family(p.id))).size, 3);
  assert.ok(!('score' in r.picks[0]));
});
test('commercial use removes non-commercial licences', () => {
  const nc = model({ cardData: { license: 'cc-by-nc-4.0' } });
  assert.deepEqual([recommend(answers(), [nc]).picks.length, recommend(answers(), [nc]).removed.licence], [0, 1]);
  assert.equal(recommend(answers({ commercial: 'no' }), [nc]).picks.length, 1);
});
test('unknown licence stays visible with a warning and ranks lower', () => {
  const r = recommend(answers(), [model({ id: 'a/no-licence', tags: ['conversational'], downloads: 5e6 }), model()]);
  assert.equal(r.picks[0].id, 'example/chat-1b');
  assert.equal(r.picks[1].licence.name, 'Unknown');
  assert.match(r.picks[1].cautions.join(), /confirmed the licence/);
});
test('device privacy and zero budget remove models that do not fit', () => {
  const big = sized('a/big', 70e9);
  assert.equal(recommend(answers({ privacy: 'device' }), [big]).removed.hardware, 1);
  assert.equal(recommend(answers({ budget: 'free' }), [big]).removed.hardware, 1);
  assert.equal(recommend(answers({ budget: 'small' }), [big]).removed.budget, 1);
  assert.equal(recommend(answers(), [big]).picks[0].fit.status, 'no');
});
test('field and language matches are preferred and explained', () => {
  const r = recommend(answers({ field: 'Law', goal: 'Draft letters in Hindi' }), [model(), model({ id: 'a/legal-1b', tags: ['conversational', 'license:mit', 'hi'] })]);
  assert.equal(r.picks[0].id, 'a/legal-1b');
  assert.match(r.picks[0].reasons.join(), /legal.*Hindi/);
  assert.match(r.picks[1].cautions.join(), /Hindi support is unknown/);
});
test('add-ons, test models, bad ids and other tasks are left out', () => {
  for (const o of [{ tags: ['lora'] }, { tags: ['base_model:adapter:x/y'] }, { library_name: 'peft' }, { id: 'x/tiny-random-llama' }, { id: 'x/y"onclick=' }, { private: true }])
    assert.equal(isUsable(model(o)), false, JSON.stringify(o));
  assert.equal(recommend(answers(), [model({ pipeline_tag: 'fill-mask' })]).picks.length, 0);
});
test('missing facts are null', () => {
  const p = recommend(answers(), [{ id: 'a/bare', pipeline_tag: 'text-generation' }]).picks[0];
  assert.deepEqual([p.needs.params, p.facts.downloads, p.facts.updated], [null, null, null]);
  assert.equal(p.fit.status, 'unknown');
});
test('ranking lessons from real searches', () => {
  const law = answers({ field: 'Law', goal: 'Summarise contracts' });
  const popular = model({ id: 'big/chat', downloads: 2e6 });
  // A field match with no users does not beat a widely used model.
  assert.equal(recommend(law, [popular, model({ id: 'x/legal-chat', downloads: 7 })]).picks[0].id, 'big/chat');
  // An English goal does not lead to a model listed only for another language.
  const tr = recommend(law, [popular, model({ id: 'x/legal-tr', downloads: 9e4, cardData: { license: 'mit', language: ['tr'] } })]);
  assert.equal(tr.picks[0].id, 'big/chat'); assert.match(tr.picks[1].cautions.join(), /not English/);
  assert.equal(recommend(law, [popular, model({ id: 'x/Bangla-legal', downloads: 9e6 })]).picks[0].id, 'big/chat');
  // One author does not fill the table when there are alternatives.
  const r = recommend(law, [sized('x/a', 1e9), sized('x/b', 1e9), sized('x/c', 1e9), sized('y/d', 1e9, { downloads: 10 }), sized('z/e', 1e9, { downloads: 10 })]);
  assert.equal(new Set(r.picks.map((p) => p.id.split('/')[0])).size, 3);
  assert.equal(recommend(law, [sized('x/a', 1e9), sized('x/b', 1e9)]).picks.length, 2);
  assert.equal(isUsable(model({ id: 'x/Some-Tokenizer-base' })), false);
  assert.equal(family('x/Chat-v4-GGUF'), family('x/Chat-v5-GGUF'));
});
test('every test question marks its sample answers correctly', async () => {
  const { QUESTIONS, mark } = await import('../public/evals/questions.js');
  for (const [field, list] of Object.entries(QUESTIONS)) {
    assert.equal(list.length, 12, field);
    assert.equal(new Set(list.map((q) => q.id)).size, 12);
    for (const q of list) {
      assert.equal(mark(q, q.right), true, `${field} ${q.id} right`);
      assert.equal(mark(q, `**${q.right}**`), true, `${field} ${q.id} bold`);
      assert.equal(mark(q, q.wrong), false, `${field} ${q.id} wrong`);
      assert.equal(mark(q, ''), false);
      assert.equal(mark(q, `<think>${q.right}`), false, 'an unfinished thought is not an answer');
    }
  }
});
test('our own test results change the order and are explained', () => {
  const result = (repo, right) => ({ repo, file: 'f.gguf', date: '2026-12-26', fields: { law: Array.from({ length: 12 }, (_, i) => ({ id: `q${i}`, reply: 'x', correct: i < right })) } });
  const law = answers({ field: 'Law', goal: 'Summarise contracts' });
  const models = [model({ id: 'a/strong', downloads: 5000 }), model({ id: 'b/weak', downloads: 9e6 }), model({ id: 'c/untested', downloads: 9e5 })];
  const r = recommend(law, models, [result('a/strong-GGUF', 11), result('b/weak', 2), result('z/untested', 12)]);
  assert.deepEqual(r.picks.map((p) => p.id), ['a/strong', 'c/untested', 'b/weak']);
  assert.match(r.picks[0].reasons.join(), /11 of 12 of our law questions/);
  assert.match(r.picks[2].cautions.join(), /2 of 12/);
  assert.equal(r.picks[1].test, null, 'another author’s model of the same name does not share its result');
  assert.equal(r.tested, 2);
  // Other fields use every question we asked, since they check general skills.
  const all = { ...result('a/strong', 11), fields: { law: result('', 12).fields.law, retail: result('', 6).fields.law } };
  const bees = recommend(answers({ field: 'Beekeeping' }), models, [all]);
  assert.equal(bees.testField, 'general');
  assert.match(bees.picks.find((p) => p.id === 'a/strong').reasons.join(), /18 of 24 of our test questions/);
  // Results for written answers say nothing about other tasks.
  assert.equal(recommend(answers({ field: 'Law', goal: 'Redact names' }), models, [result('a/strong', 11)]).testField, null);
});

test('real files replace size estimates', () => {
  const f = (rfilename, gb) => ({ rfilename, size: gb * 1e9 });
  const files = ggufFiles([f('M-Q4_K_M-00001-of-00002.gguf', 3), f('M-Q4_K_M-00002-of-00002.gguf', 2), f('M-Q8_0.gguf', 9), f('M-Q2_K.gguf', 2), f('mmproj-M-F16.gguf', 1), f('README.md', 1)]);
  assert.deepEqual(files.map((x) => [x.quant, x.gb]), [['Q2_K', 2], ['Q4_K_M', 5], ['Q8_0', 9]]);
  assert.deepEqual(ggufFiles([f('m-q4_0-00001-of-00002.gguf', 3), f('m-q4_0-00002-of-00002.gguf', 2), f('m-q4_0.gguf', 5)]).map((x) => x.gb), [5, 5], 'whole and split copies are not added up');
  assert.equal(chooseFile(files, [null, 12], 1.2).quant, 'Q4_K_M');
  assert.equal(chooseFile(files, [null, 4], 1.2).quant, 'Q4_K_M', 'a 2-bit file is not offered as a fit');
  assert.equal(chooseFile([...files, ...ggufFiles([f('M-Q3_K_M.gguf', 3)])], [null, 4], 1.2).quant, 'Q3_K_M', 'a smaller file when the usual one does not fit');
  assert.equal(chooseFile(files.slice(0, 1), [null, 4], 1.2).quant, 'Q2_K', 'unless there is nothing else');
  assert.equal(chooseFile([], [12], 1.2), null);
  assert.equal(ggufFiles([f('model-UD-IQ2_M.gguf', 1)])[0].quant, 'UD-IQ2_M');
  assert.equal(ggufFiles([f('Bonsai-PQ2_0.gguf', 1)])[0].common, false);
  assert.equal(weightsGB([f('pytorch_model.bin', 0.3), f('tf_model.h5', 0.3)]), 0.3);
  assert.equal(weightsGB([f('model.safetensors', 1), f('pytorch_model.bin', 1)]), 1);
  assert.equal(weightsGB([f('something.pt', 1)]), null);
});
test('match reads files, drops what does not fit and survives failures', async () => {
  const gguf = (id, downloads) => model({ id, downloads, tags: ['conversational', 'license:mit', 'gguf'], gguf: { total: 4e9 } });
  const read = [];
  const hub = { search: async () => ({ partial: false, models: [gguf('a/one', 9e6), gguf('b/two', 9e5), gguf('c/three', 9e4), gguf('d/four', 9e3)] }), copies: async () => [],
    details: async (id) => { read.push(id); if (id === 'b/two') throw new Error('down'); return { siblings: [{ rfilename: 'x-Q4_K_M.gguf', size: id === 'a/one' ? 40e9 : 2e9 }] }; } };
  const r = await match(answers({ budget: 'free' }), hub);
  assert.deepEqual(r.picks.map((p) => p.id), ['b/two', 'c/three', 'd/four']);
  assert.equal(r.removed.hardware, 1);
  assert.equal(new Set(read).size, read.length, 'nothing is read twice');
  assert.equal(r.picks[0].file, null);
  assert.equal(r.picks[0].run, null, 'no steps when the files are unknown');
  assert.equal(r.picks[1].fit.needGB, 2.4);
});
test('a compressed copy must be the same model', async () => {
  const hub = { details: async (id) => ({ siblings: id.endsWith('GGUF') ? [{ rfilename: 'y-Q4_K_M.gguf', size: 1e9 }] : [{ rfilename: 'model.safetensors', size: 8e9 }] }), copies: async () => [{ id: 'x/Sharp-Base-GGUF' }, { id: 'y/Base-GGUF' }] };
  assert.equal((await read(model({ id: 'a/Base' }), hub)).copy.id, 'y/Base-GGUF');
  assert.equal((await read(model({ id: 'a/Base' }), { ...hub, copies: async () => [] })).copy, false);
});
test('a result counts for the original model, and its file is the one suggested', async () => {
  const law = Array.from({ length: 12 }, (_, i) => ({ id: `q${i}`, reply: '', correct: true }));
  const tests = [{ repo: 'z/Base-GGUF', base: 'a/Base', file: 'f', date: '2026-01-01', fields: { law, hindi: law.map((x) => ({ ...x, correct: false })) } }];
  const hub = { search: async () => ({ models: [model({ id: 'a/Base' }), model({ id: 'b/OCR-chat' })] }), copies: async () => [{ id: 'y/Base-GGUF' }],
    details: async (id) => ({ siblings: id.startsWith('z/') ? [{ rfilename: 'y-Q4_K_M.gguf', size: 1e9 }] : [] }) };
  const r = await match(answers(), hub, tests);
  assert.equal(r.picks[0].test.right, 12);
  assert.equal(r.picks[0].file.repo, 'z/Base-GGUF');
  assert.match(r.picks[1].cautions.join(), /narrower job/);
  const hindi = await match(answers({ goal: 'ग्राहकों के जवाब लिखना' }), hub, tests);
  assert.deepEqual([hindi.testField, hindi.picks.find((p) => p.id === 'a/Base').test.right], ['hindi', 0]);
  const cooking = await match(answers({ field: 'Cooking' }), hub, tests);
  assert.deepEqual([cooking.testField, cooking.picks[0].test.total], ['general', 12], 'Hindi is not part of the general total');
});
test('a model that comes in several parts has an unknown size', () => {
  const parts = { siblings: ['shape-Q4_K_M.gguf', 'texture-Q4_K_M.gguf'].map((rfilename) => ({ rfilename, size: 1e8 })) };
  const m = { id: 'a/shapes-GGUF', pipeline_tag: 'image-to-3d', tags: ['gguf', 'license:mit'], gguf: { total: 1e8 }, details: parts };
  assert.equal(modelNeeds(m, false, { ram: '16' }).compactGB, null);
  const sizes = { siblings: ['shape-Q4_K_M.gguf', 'shape-Q8_0.gguf'].map((rfilename) => ({ rfilename, size: 1e8 })) };
  assert.ok(modelNeeds({ ...m, details: sizes }, false, { ram: '16' }).compactGB > 0, 'sizes of one file are not parts');
});
test('repositories with only helper files are left out', () => {
  const r = recommend(answers(), ['a/Video-Companions-GGUF', 'a/umt5-text-encoder', 'a/chat'].map((id) => model({ id })));
  assert.deepEqual(r.picks.map((p) => p.id), ['a/chat']);
});
test('writing samples belong to tested models and known tasks', async () => {
  const load = async (name) => JSON.parse(await readFile(new URL(`../public/evals/${name}.json`, import.meta.url), 'utf8'));
  const [samples, results] = [await load('samples'), await load('results')];
  for (const s of samples) {
    assert.ok(results.some((r) => r.repo === s.repo && r.file === s.file), s.repo);
    assert.deepEqual(s.samples.map((x) => x.id), PROMPTS.map((p) => p.id));
    assert.ok(s.tokensPerSecond > 0);
  }
});
test('search models have their own test, in English and Hindi', () => {
  const ids = SEARCH.search.map((q) => q.id);
  const tests = [{ repo: 'a/finder', base: null, file: null, date: '2026-01-01', fields: { search: ids.map((id) => ({ id, reply: '', correct: true })), 'hindi search': ids.map((id) => ({ id, reply: '', correct: false })) } }];
  const find = (goal) => recommend(answers({ goal }), [model({ id: 'a/finder', pipeline_tag: 'sentence-similarity' })], tests);
  assert.deepEqual([find('Search old contracts').testField, find('Search old contracts').picks[0].test.right], ['search', 12]);
  assert.match(find('Search old contracts').picks[0].reasons.join(), /12 of 12 of our search questions/);
  assert.equal(find('Search Hindi documents').picks[0].test.right, 0);
  assert.equal(find('Search Marathi documents').testField, null, 'no model here has the Marathi test');
  tests[0].fields['marathi search'] = ids.map((id) => ({ id, reply: '', correct: true }));
  assert.equal(find('Search Marathi documents').testField, 'marathi search');
  assert.equal(find('Search Tamil documents').testField, null);
  const shown = find('Search Marathi documents').picks[0];
  assert.doesNotMatch(shown.cautions.join(), /support is unknown/, 'passing our test in a language shows the model knows it');
  const pair = [model({ id: 'b/lists-it', pipeline_tag: 'sentence-similarity', tags: ['license:mit', 'mr'] }), model({ id: 'a/finder', pipeline_tag: 'sentence-similarity' })];
  assert.equal(recommend(answers({ goal: 'Search Marathi documents' }), pair, tests).picks[0].id, 'a/finder', 'a strong test beats a listing');
  const placed = [{ ...tests[0], fields: { search: ids.map((id, i) => ({ id, reply: '', place: i < 5 ? 1 : 2, correct: true })) } }];
  assert.equal(recommend(answers({ goal: 'Search old contracts' }), [model({ id: 'a/finder', pipeline_tag: 'sentence-similarity' })], placed).picks[0].test.first, 5);
  assert.equal(recommend(answers({ field: 'Cooking' }), [model({ id: 'a/finder' })], tests).picks[0].test, null, 'a search test says nothing about writing');
  for (const [field, set] of Object.entries(SEARCH)) assert.equal(new Set(set.flatMap((q) => [q.right, q.miss])).size, 24, field);
});
test('the sorting tests are used only for the kind of text they hold', () => {
  const m = [model({ id: 'a/sorter', pipeline_tag: 'zero-shot-classification' })];
  const field = (goal, o) => recommend(answers({ goal, ...o }), m).testField;
  assert.equal(field('Sort support tickets by topic'), 'sorting');
  assert.equal(field('Sort reviews as positive or negative'), 'sentiment');
  assert.equal(field('Detect spam emails'), null);
  assert.equal(field('Analyse sentiment', { field: 'Finance' }), null);
  assert.equal(field('Sort Marathi reviews'), null);
  assert.equal(field('Search Tamil documents'), null);
  for (const s of Object.values(SORTING)) for (const q of s.questions) assert.ok(s.labels.includes(q.right), q.id);
});
test('a sentiment model for financial tweets is not the first choice for hotel reviews', () => {
  const ids = ['a/FinTwitBERT-sentiment', 'a/plain-sentiment'];
  const top = (field) => recommend(answers({ field, goal: 'Sort reviews as good or bad' }), ids.map((id, i) => model({ id, pipeline_tag: 'text-classification', downloads: 9000 - i }))).picks.map((p) => p.id);
  assert.equal(top('Hotel')[0], 'a/plain-sentiment');
  assert.equal(top('Finance')[0], 'a/FinTwitBERT-sentiment');
});
test('a model and its compressed copy take one place, whatever the copy is called', () => {
  const copy = model({ id: 'b/Maker_Chat-4b-GGUF', tags: ['conversational', 'license:apache-2.0', 'base_model:quantized:maker/Chat-4b'] });
  const r = recommend(answers(), [model({ id: 'maker/Chat-4b' }), copy, model({ id: 'c/other' })]);
  assert.equal(r.picks.length, 2);
});
test('an instruction-tuned model counts as a chat model without the tag', () => {
  const r = recommend(answers(), ['a/thing-it', 'a/thing-base'].map((id) => model({ id, tags: ['license:apache-2.0'] })));
  assert.deepEqual(r.picks.map((p) => /chat model/.test(p.cautions.join())), [false, true]);
});
test('a translation model for the opposite direction is left out', () => {
  const ways = (id, from, to) => translates(model({ id }), { from, to }, () => true);
  assert.equal(ways('ai4bharat/indictrans2-en-indic-dist-200M', 'hi', 'en'), 'no');
  assert.equal(ways('ai4bharat/indictrans2-indic-en-dist-200M', 'mr', 'en'), 'yes');
  assert.equal(ways('ai4bharat/indictrans2-en-indic-dist-200M', 'en', 'fr'), 'no');
  assert.equal(ways('a/translate-en-hil', 'hi', 'en'), 'no');
  assert.equal(ways('a/translate-en-hi', 'en', 'hi'), 'yes');
});
test('runners-up with an unknown size are read too', async () => {
  const sized = Array.from({ length: 4 }, (_, i) => model({ id: `a${i}/chat-${'wxyz'[i]}` }));
  const hub = { search: async () => ({ models: [...sized, model({ id: 'b/hidden', downloads: 9e6, safetensors: undefined })] }), copies: async () => [],
    details: async (id) => ({ siblings: id === 'b/hidden' ? [{ rfilename: 'model.safetensors', size: 1e9 }] : [] }) };
  assert.ok((await match(answers(), hub)).picks.some((p) => p.id === 'b/hidden'));
});
test('translation tests hold sentences whose own example passes, and match the direction asked for', () => {
  for (const [field, set] of Object.entries(TRANSLATION)) {
    assert.equal(set.length, 12, field);
    for (const q of set) assert.ok(q.facts.every((f) => f.test(q.right)) && !q.reject?.test(q.right), q.id);
  }
  const field = (goal) => recommend(answers({ goal }), [model({ pipeline_tag: 'translation' })]).testField;
  assert.deepEqual(['Translate Hindi to English', 'Translate English to Hindi', 'Translate English to Marathi', 'Translate English to Tamil', 'Translate letters'].map(field), ['hindi to english', 'english to hindi', 'english to marathi', null, null]);
});
test('a check survives the trip through a link, and a bad link is refused', () => {
  const c = { model: 'a/b-1.5_GGUF', ram: '8', gpu: 'none' };
  assert.deepEqual(fromCheckHash(toCheckHash(c)), c);
  assert.deepEqual(fromCheckHash('#model?name=a/b&ram=999'), { model: 'a/b', ram: null, gpu: null });
  for (const bad of ['', '#check', '#model?', '#model?name=<img>', '#model?name=a/b/c', '#model?name=../x/y']) assert.equal(fromCheckHash(bad), null, bad);
});
test('models packed for Apple computers are left out for other laptops', () => {
  const list = [model({ id: 'mlx-community/listen', pipeline_tag: 'automatic-speech-recognition', tags: ['mlx'] }), model({ id: 'a/hear', pipeline_tag: 'automatic-speech-recognition', tags: ['mlx', 'transformers'] })];
  const run = (gpu) => recommend(answers({ goal: 'Turn speech into text', gpu }), list);
  assert.deepEqual(run('none').picks.map((p) => p.id), ['a/hear']);
  assert.equal(run('none').removed.apple, 1);
  assert.equal(run('apple').picks.length, 2);
  assert.ok(run('unknown').picks.find((p) => p.id === 'mlx-community/listen').cautions.some((c) => /only on Apple/.test(c)));
  assert.equal(inspect(list[0], { ram: '16', gpu: 'none' }).fit.label, 'No');
});
test('a model that lists other languages is not preferred for Hindi speech', () => {
  const m = (id, language) => model({ id, pipeline_tag: 'automatic-speech-recognition', cardData: { language, license: 'mit' } });
  const { picks } = recommend(answers({ goal: 'Transcribe Hindi audio' }), [m('a/english', ['en']), m('b/unsaid'), m('c/hindi', ['hi', 'en'])]);
  assert.deepEqual(picks.map((p) => p.id), ['c/hindi', 'b/unsaid', 'a/english']);
  assert.ok(picks[2].cautions.includes('Its listing names other languages, not Hindi.'));
});
test('every speech sentence has a recording and passes its own marking', async () => {
  for (const [field, set] of Object.entries(SPEECH)) {
    assert.equal(set.length, 12, field);
    for (const q of set) {
      assert.ok(q.facts.every((f) => f.test(q.right.normalize('NFC'))), q.id);
      assert.ok((await readFile(new URL(`../public/evals/speech/${q.id}.mp3`, import.meta.url))).length > 5000, q.id);
    }
  }
  const field = (goal) => recommend(answers({ goal }), [model({ pipeline_tag: 'automatic-speech-recognition' })]).testField;
  assert.deepEqual(['Turn speech into text', 'Transcribe Hindi audio', 'Transcribe Tamil audio'].map(field), ['speech', 'hindi speech', null]);
});
test('weights kept only in the older PyTorch format are flagged, and one-way translators get steps', () => {
  const with_ = (id, names) => model({ id, pipeline_tag: 'translation', details: { type: 'marian', info: null, copy: null, siblings: names.map((rfilename) => ({ rfilename, size: 3e8 })) } });
  const { picks } = recommend(answers({ goal: 'Translate English to Hindi' }), [with_('a/translate-en-hi', ['pytorch_model.bin']), with_('b/turn-en-hi', ['model.safetensors', 'pytorch_model.bin'])]);
  assert.deepEqual(picks.map((p) => [p.id, p.cautions.some((c) => /older format/.test(c)), p.run.length]), [['b/turn-en-hi', false, 1], ['a/translate-en-hi', true, 0]]);
  assert.match(picks[0].run[0].code, /name = "b\/turn-en-hi"/);
});
test('one piece of a model is not taken for its whole size', () => {
  const f = (rfilename, gb) => ({ rfilename, size: gb * 1e9 });
  assert.equal(weightsGB([f('diffusion_pytorch_model.bin', 1.7), f('large.ckpt', 1.5)]), null);
  assert.equal(weightsGB([f('model.safetensors', 1.7), f('large.ckpt', 1.5)]), 1.7);
});
test('every picture question has a picture, a description and an answer that passes', async () => {
  assert.equal(PICTURES.pictures.length, 12);
  for (const q of PICTURES.pictures) {
    assert.ok(q.accept.test(q.right) && !q.reject?.test(q.right) && q.alt.length > 10, q.id);
    assert.ok((await readFile(new URL(`../public/evals/pictures/${q.id}.jpg`, import.meta.url))).length > 5000, q.id);
  }
  const field = (goal) => recommend(answers({ goal }), [model({ pipeline_tag: 'image-text-to-text' })]).testField;
  assert.deepEqual(['Answer questions about a picture', 'Read text from scanned bills', 'Read Hindi scans'].map(field), ['pictures', 'pictures', null]);
});
test('the part that sees pictures counts towards memory only when pictures are the goal', () => {
  const siblings = [{ rfilename: 'M-Q4_K_M.gguf', size: 5e9 }, { rfilename: 'mmproj-F16.gguf', size: 1e9 }, { rfilename: 'mmproj-F32.gguf', size: 2e9 }];
  const need = (sees) => modelNeeds(model({ id: 'a/M-GGUF', tags: ['gguf'], details: { siblings, info: null, copy: null } }), true, { ram: '16', gpu: 'none', sees }).compactGB;
  assert.equal(need(false), 6);
  assert.equal(need(true), 7);
});
test('a checked model shows the test asked for, or any it has been through', () => {
  const ids = Array.from({ length: 12 }, (_, i) => ({ id: `x${i}`, reply: '', correct: i < 7 }));
  const tests = [{ repo: 'a/en-hi', file: null, date: '2026-12-26', fields: { 'english to hindi': ids, 'hindi to english': ids } }];
  const look = (id, field) => { const r = inspect(model({ id, pipeline_tag: 'translation' }), { ram: '16', gpu: 'none' }, tests, field); return [r.testField, r.test?.right]; };
  assert.deepEqual(look('a/en-hi', 'hindi to english'), ['hindi to english', 7]);
  assert.deepEqual(look('a/en-hi'), ['english to hindi', 7]);
  assert.equal(look('b/other', 'hindi to english')[1], undefined);
});
test('a video or 3D goal that starts from a picture needs a model that can', () => {
  const make = (id, pipeline_tag, tags = []) => model({ id, pipeline_tag, tags, downloads: 90000, cardData: { license: 'apache-2.0' }, details: { siblings: [{ rfilename: 'model.safetensors', size: 1e9 }], info: null, copy: null } });
  const list = [make('a/Wan-T2V-1B', 'text-to-video'), make('b/Wan-I2V-1B', 'image-to-video'), make('c/Wan-TI2V-1B', 'image-to-video')];
  const first = (goal) => recommend({ field: 'Retail', goal, ram: '16', gpu: 'none', budget: 'flexible', privacy: 'any', commercial: 'yes' }, list).picks;
  const photo = first('Turn a product photo into a short video');
  assert.ok(!/T2V/.test(photo[0].id.replace('TI2V', '')));
  assert.match(photo.find((m) => m.id === 'a/Wan-T2V-1B').cautions.join(' '), /starting from words/);
  const words = first('Make a short video of a sunset');
  assert.match(words.find((m) => m.id === 'b/Wan-I2V-1B').cautions.join(' '), /starting from a picture/);
  assert.doesNotMatch(words.find((m) => m.id === 'c/Wan-TI2V-1B').cautions.join(' '), /starting from/);
});
test('faster versions of one video model do not fill the list', () => {
  const make = (id) => model({ id, pipeline_tag: 'text-to-video', cardData: { license: 'apache-2.0' }, details: { siblings: [{ rfilename: 'model.safetensors', size: 1e9 }], info: null, copy: null } });
  const { picks } = recommend({ field: 'Retail', goal: 'Make a short video', ram: '16', gpu: 'none', budget: 'flexible', privacy: 'any', commercial: 'yes' }, ['a/Wan2.2-5B', 'b/FastWan2.2-5B', 'c/Wan2.2-5B-Turbo', 'd/Other-1B'].map(make));
  assert.equal(picks.length, 2);
});
test('a model that did well in our test is considered even when the search misses it', async () => {
  const answers = (n) => Array.from({ length: 12 }, (_, i) => ({ id: `x${i}`, reply: '', correct: i < n }));
  const tests = [['a/heard', 12], ['b/weak', 3], ['c/gone', 12]].map(([repo, n]) => ({ repo, file: null, date: '2026-12-26', fields: { speech: answers(n) } }));
  const asked = [];
  const make = (id) => ({ ...model({ id, pipeline_tag: 'automatic-speech-recognition', cardData: { license: 'mit' } }), siblings: [{ rfilename: 'model.safetensors', size: 1e9 }] });
  const hub = { search: async () => ({ models: [make('d/popular')], partial: false }), copies: async () => [], details: async (id) => { asked.push(id); if (id === 'c/gone') throw new Error('404'); return make(id); } };
  const r = await match({ field: 'Law', goal: 'Transcribe interviews', ram: '16', gpu: 'none', budget: 'flexible', privacy: 'any', commercial: 'yes' }, hub, tests);
  assert.equal(r.picks[0].id, 'a/heard');
  assert.ok(!asked.includes('b/weak'));
  assert.equal(r.considered, 2);
});
test('measured speed is told in everyday terms', () => {
  const say = (seconds, audio) => speedText({ speed: { seconds, audio } });
  assert.equal(say(0.3, 28), 'An hour of speech in under a minute');
  assert.equal(say(14, 28), 'An hour of speech in about 30 minutes');
  assert.equal(say(56, 28), 'An hour of speech in about 2 hours');
  assert.equal(say(24.4), 'About 24 seconds a picture');
  assert.equal(say(0.8), 'About 1 second a picture');
  assert.equal(speedText({ speed: null }), null);
  assert.equal(speedText({ speed: { tokens: 14.6 } }), 'Writes about 11 English words a second');
  assert.equal(speedText({ speed: { tokens: 1 } }), 'Writes about 1 English word a second');
  assert.ok(effort({ tokens: 20 }) < effort({ tokens: 5 }), 'more words a second is faster');
});
test('models for a neighbouring subject do not come first', () => {
  const first = (goal, tag, ids) => recommend({ field: 'Work', goal, ram: '16', gpu: 'none', budget: 'flexible', privacy: 'any', commercial: 'yes' }, ids.map((id) => model({ id, pipeline_tag: tag, downloads: 90000, tags: [], cardData: { license: 'mit' } }))).picks[0].id;
  assert.equal(first('Extract drug names from notes', 'token-classification', ['a/NER-DiseaseDetect', 'b/NER-PharmaDetect']), 'b/NER-PharmaDetect');
  assert.equal(first('Detect spam emails', 'text-classification', ['a/spam-usernames-classifier', 'b/spam-detector']), 'b/spam-detector');
  assert.equal(first('Generate background music', 'text-to-audio', ['a/Best-Singer', 'b/MusicMaker']), 'b/MusicMaker');
});
test('Python steps end with an example for the task', () => {
  const step = (pipeline_tag, extra = {}, goal = {}) => waysToRun({ id: 'a/m', pipeline_tag, library_name: 'transformers', info: { auto_model: 'AutoModelForAny' }, details: { type: 'whisper', siblings: [] }, ...extra }, null, goal)[0];
  assert.match(step('automatic-speech-recognition', { id: 'openai/whisper-small' }, { language: 'Hindi' }).code, /model\("recording\.mp3", chunk_length_s=30, generate_kwargs=\{"language": "hindi"\}\)\["text"\]/);
  assert.match(step('automatic-speech-recognition', {}, { language: 'Hindi' }).code, /generate_kwargs=\{"language": "hindi", "use_cache": True\}/, 'copies may be saved with it off');
  assert.doesNotMatch(step('automatic-speech-recognition', { id: 'a/m.en' }, { language: 'Hindi' }).code, /"language"/);
  assert.doesNotMatch(step('automatic-speech-recognition', { cardData: { language: ['hi'] } }, { language: 'Hindi' }).code, /"language"/, 'a model trained on one language is not told');
  assert.match(step('automatic-speech-recognition', { cardData: { language: ['en', 'hi'] }, details: { type: 'qwen3_asr', siblings: [] } }, { language: 'Hindi', code: 'hi' }).code, /apply_transcription_request\(audio="recording\.mp3", language="Hindi"\)/);
  assert.match(step('automatic-speech-recognition').about, /ffmpeg/);
  assert.match(step('automatic-speech-recognition', { details: { type: 'wav2vec2', siblings: [] }, info: { auto_model: 'AutoModelForCTC' } }).code, /"recording\.mp3", chunk_length_s=30\)/);
  assert.match(step('automatic-speech-recognition', { details: { type: 'other', siblings: [] } }).code, /"recording\.mp3"\)/, 'only the kinds that need it');
  for (const tag of ['image-classification', 'text-to-speech', 'zero-shot-classification', 'object-detection', 'image-text-to-text']) assert.match(step(tag, { details: { type: 'vits', siblings: [] } }).code, /\nprint\(model\(|soundfile\.write/);
});
test('model families with their own library have steps', () => {
  const step = (m, goal) => waysToRun({ details: { siblings: [] }, ...m }, null, goal).map((w) => w.code).join();
  assert.match(step({ id: 'a/c', library_name: 'chronos-forecasting', pipeline_tag: 'time-series-forecasting' }), /BaseChronosPipeline\.from_pretrained\("a\/c"\)/);
  assert.match(step({ id: 'a/g', library_name: 'gliner', pipeline_tag: 'token-classification' }), /predict_entities/);
  assert.equal(step({ id: 'a/g', library_name: 'gliner', pipeline_tag: 'token-classification', tags: ['custom_code'] }), '');
  assert.match(step({ id: 'google/madlad400-3b-mt', pipeline_tag: 'translation' }, { to: 'hi' }), /<2hi> Your text/);
  assert.equal(step({ id: 'google/madlad400-3b-mt', pipeline_tag: 'translation' }, {}), '', 'the language must be known');
});
test('every tested model has a size for the score table', async () => {
  const read = async (name) => JSON.parse(await readFile(new URL(`../public/evals/${name}.json`, import.meta.url), 'utf8'));
  const sizes = await read('sizes');
  for (const kind of ['results', 'search', 'sorting', 'translation', 'speech', 'pictures']) for (const { repo } of await read(kind)) assert.ok(sizes[kind][repo] > 0, `${repo}: run node evals/sizes.mjs`);
});
test('new kinds of goal are recognised', () => {
  for (const [goal, id] of Object.entries({ 'Make 3D models': 'make-3d', 'Turn a photo into a 3D model': 'make-3d', 'Identify speakers in a recording': 'speakers', 'Find saree designs by photo': 'image-search',
    'Turn PDFs into text': 'image-read', 'Describe paintings': 'image-read', 'Track players in video': 'image-detect', 'Turn sketches into images': 'image-edit', 'Create character voices': 'text-to-speech',
    'Create an image of a voice actor': 'image-create', 'Turn photos into videos': 'video-create', 'Extract names from PDFs': 'extract', 'Read X-rays': 'image-classify', 'Count push-ups in video': 'image-detect', 'Flag angry reviews': 'classify', 'Write song lyrics': 'write', 'Make a song': 'music', 'Match resumes to jobs': 'search', 'Read number plates': 'image-read', 'Dub video in Hindi': 'text-to-speech',
    'Redesign a room photo': 'image-edit', 'Detect fraud in transactions': 'table-predict', 'Grade essays': 'write', 'Check facts in articles': 'write' })) assert.equal(detectTask(goal).task.id, id, goal);
});
test('steps to run a model', () => {
  const file = { repo: 'a/m-GGUF', name: 'm-Q4_K_M.gguf', quant: 'Q4_K_M', common: true };
  const names = (m, f) => waysToRun({ id: 'a/m', pipeline_tag: 'text-generation', ...m }, f).map((w) => w.name);
  assert.deepEqual(names({}, file), ['Ollama', 'LM Studio', 'llama.cpp']);
  assert.deepEqual(names({}, { ...file, name: 'q4/m-Q4_K_M.gguf' }), ['LM Studio']);
  assert.deepEqual(names({ pipeline_tag: 'automatic-speech-recognition' }, file), [], 'text tools do not run speech files');
  assert.deepEqual(names({}, { ...file, common: false }), []);
  const t = { library_name: 'transformers', info: { auto_model: 'AutoModelForImageClassification' }, pipeline_tag: 'image-classification' };
  assert.deepEqual(names(t), ['Python']);
  assert.deepEqual(names({ ...t, tags: ['custom_code'] }), []);
  assert.deepEqual(names({ ...t, pipeline_tag: 'translation' }), [], 'the current library has no translation pipeline');
});

test('links to a search', () => {
  const a = answers({ goal: 'Draft & send: 50% off #1 हिंदी' });
  assert.deepEqual(fromHash(toHash(a, 'write'), ['write']), { ...a, task: 'write' });
  assert.equal(fromHash(toHash(a), ['write']).task, undefined);
  assert.equal(fromHash(toHash({ ...a, budget: 'lots' }), []), null);
  assert.equal(fromHash('#how', []), null);
  assert.equal(fromHash(toHash({ ...a, goal: 'x'.repeat(999) }), []).goal.length, 300);
});
test('one model on its own', () => {
  const d = inspect(model({ id: 'a/m', pipeline_tag: 'text-generation' }), { ram: '16', gpu: 'none' });
  assert.equal(d.made, 'Write, chat or answer questions');
  assert.deepEqual(d.reasons, []);
  assert.equal(inspect({ id: 'a/b' }, { ram: '8', gpu: 'none' }).made, null, 'a bare listing gives unknowns, not errors');
  assert.equal(inspect({ id: 'a/b' }, { ram: '8', gpu: 'none' }).fit.status, 'unknown');
});
test('names and links people paste', () => {
  for (const [text, id] of [['https://huggingface.co/Qwen/Qwen3-4B-GGUF/tree/main?x=1', 'Qwen/Qwen3-4B-GGUF'], [' hf.co/a/b:Q4_K_M ', 'a/b'], ['a/b#files', 'a/b'], ['Qwen3 4B', 'Qwen3 4B'], ['   ', '']]) assert.equal(parseName(text), id);
});
test('every script the page needs is loaded up front', async () => {
  const at = (f) => new URL(`../public/${f}`, import.meta.url);
  const page = await readFile(at('index.html'), 'utf8');
  const listed = new Set([...page.matchAll(/modulepreload" href="([^"]+)"/g)].map((m) => m[1]));
  const used = new Set();
  const visit = async (file) => {
    for (const [, path] of (await readFile(at(file), 'utf8')).matchAll(/from '(\.[^']+)'/g)) {
      const next = new URL(path, at(file)).pathname.split('/public/').pop();
      if (!used.has(next)) { used.add(next); await visit(next); }
    }
  };
  await visit('app.js');
  assert.deepEqual([...listed].sort(), [...used].sort());
});
test('several models typed together, and a comparison as a link', () => {
  for (const text of ['a/b vs c/d', 'a/b, c/d', 'https://huggingface.co/a/b or c/d', 'a/b,c/d , a/b', 'a/b या c/d']) assert.deepEqual(parseNames(text), ['a/b', 'c/d'], text);
  assert.deepEqual(parseNames('mistral-and-friends/orca'), ['mistral-and-friends/orca'], 'words inside a name do not split it');
  assert.deepEqual(parseNames(' , '), []);
  const c = { models: ['a/b', 'c/d'], ram: '8', gpu: 'none' };
  assert.deepEqual(fromCompareHash(toCompareHash(c)), c);
  for (const bad of ['', '#compare?', '#compare?names=a/b', '#compare?names=a/b,a/b', '#compare?names=a/b,<img>', '#compare?names=a/b,c/d,e/f,g/h', '#model?name=a/b']) assert.equal(fromCompareHash(bad), null, bad);
});
test('a model that loses a long recording is marked down and says so', () => {
  const m = [model({ id: 'a/loses', pipeline_tag: 'automatic-speech-recognition' }), model({ id: 'a/keeps', pipeline_tag: 'automatic-speech-recognition', downloads: 1 })];
  const heard = Array.from({ length: 12 }, () => ({ correct: true }));
  const tests = ['loses', 'keeps'].map((n) => ({ repo: `a/${n}`, date: '2026-01-01', fields: { speech: heard }, long: { speech: { seconds: 50, reply: '', right: n === 'loses' ? 2 : 11, total: 12 } } }));
  const { picks } = recommend(answers({ goal: 'Transcribe interviews' }), m, tests);
  assert.equal(picks[0].id, 'a/keeps');
  assert.match(picks[1].cautions.join(), /only 2 of the same 12 sentences/);
  assert.doesNotMatch(picks[0].cautions.join(), /longer recording/, 'one lost sentence is not worth a warning');
});
test('16-bit speech models get a tip for computers without a graphics card', () => {
  const about = (parameters) => waysToRun({ id: 'a/whisper', library_name: 'transformers', pipeline_tag: 'automatic-speech-recognition', info: { auto_model: 'X' }, safetensors: { parameters }, details: { type: 'whisper', siblings: [] } }, null, {})[0].about;
  assert.match(about({ F16: 8e8 }), /float32.*twice the memory/);
  assert.doesNotMatch(about({ F32: 8e8 }), /float32/);
});
test('steps that failed on real models are not shown', () => {
  const steps = (m) => waysToRun({ info: { auto_model: 'AutoModelForSequenceClassification' }, details: { siblings: [], ...m.details }, id: 'a/m', library_name: 'transformers', ...m }, null, {});
  assert.deepEqual(steps({ pipeline_tag: 'text-to-speech', details: { type: 'speecht5', siblings: [] } }), [], 'needs a voice that pipeline() does not give');
  assert.match(steps({ pipeline_tag: 'zero-shot-classification', library_name: 'sentence-transformers' })[0].code, /pipeline\("zero-shot-classification"/, 'not embeddings, which mean nothing here');
  assert.match(steps({ pipeline_tag: 'text-ranking', library_name: 'sentence-transformers' })[0].code, /CrossEncoder/);
  assert.match(steps({ pipeline_tag: 'image-text-to-text', details: { type: 'got_ocr2', siblings: [] } })[0].code, /stop_strings/);
});
test('TimesFM steps are shown only for the version they work with', () => {
  const ways = (id) => waysToRun({ id, library_name: 'timesfm', pipeline_tag: 'time-series-forecasting', details: { siblings: [] } }, null, {}).length;
  assert.deepEqual([ways('google/timesfm-2.5-200m-pytorch'), ways('google/timesfm-1.0-200m')], [1, 0]);
});
test('GLiNER-X has no steps, because it needs more than these lines', () => {
  const ways = (id) => waysToRun({ id, library_name: 'gliner', pipeline_tag: 'token-classification', details: { siblings: [] } }, null, {}).length;
  assert.deepEqual([ways('a/gliner-x-base'), ways('a/gliner_medium')], [0, 1]);
});
test('steps for sounds, similar photos and handwriting follow the kind of model', () => {
  // Real ones keep this file, which says how to prepare a picture or a sound.
  const steps = (type, pipeline_tag, id = 'a/m', files = ['preprocessor_config.json']) => waysToRun({ id, library_name: 'transformers', pipeline_tag, info: { auto_model: 'AutoModel' }, details: { type, siblings: files.map((rfilename) => ({ rfilename })) } }, null, {});
  assert.match(steps('clap', 'audio-classification')[0].code, /zero-shot-audio-classification.*\n.*candidate_labels/);
  assert.match(steps('dinov2', 'image-feature-extraction')[0].code, /cosine_similarity/);
  assert.match(steps('vision-encoder-decoder', 'image-to-text', 'microsoft/trocr-base')[0].code, /TrOCRProcessor/);
  assert.deepEqual(steps('vision-encoder-decoder', 'image-to-text', 'a/donut'), []);
  assert.deepEqual(steps('vision-encoder-decoder', 'image-to-text', 'b/trocr-base', ['model.safetensors']), []);
  assert.deepEqual(steps('deberta-v2', 'text-classification'), [], 'no last layer that names the groups');
});
test('a fault we saw ourselves is said and counts against the model', () => {
  const [id] = Object.keys(PROBLEMS);
  const { picks } = recommend(answers({ goal: 'Detect emotion in calls' }), [model({ id, pipeline_tag: 'audio-classification', downloads: 9e6 }), model({ id: 'a/emotion', pipeline_tag: 'audio-classification', downloads: 10 })]);
  assert.equal(picks[0].id, 'a/emotion');
  assert.ok(picks[1].cautions.includes(PROBLEMS[id]));
});
test('finding things in text, sounds and pictures is not mistaken for writing', () => {
  for (const [goal, id] of Object.entries({ 'Find disease names in text': 'extract', 'Find chemical names in papers': 'extract', 'Identify the language of a text': 'classify', 'Tell if text was written by AI': 'classify',
    'Bird sound recognition': 'sound-classify', 'Recognise the genre of a song': 'sound-classify', 'Recognise number plates': 'image-read', 'Identify crop pests': 'image-classify',
    'Turn blog posts into podcasts': 'text-to-speech', 'Turn podcasts into text': 'speech-to-text', 'Virtual staging of rooms': 'image-edit', 'Write a song about birds': 'write', 'Find dates for the school trip': 'write', 'Translate a letter from German to English': 'translation' })) assert.equal(detectTask(goal).task.id, id, goal);
});
test('everyday goals about pictures and sounds', () => {
  for (const [goal, id] of Object.entries({ 'Turn product photos into descriptions': 'image-read', 'Turn screenshots into code': 'image-read', 'Turn prescriptions into text': 'image-read', 'Tell ripe fruit from unripe fruit': 'image-classify',
    'Recognise people at the door': 'image-detect', 'Remove background music from interviews': 'audio-clean', 'Remove the background from photos': 'background', 'Detect gunshots': 'sound-classify', 'Make a cartoon character': 'image-create',
    'Make product photos look professional': 'image-edit', 'Turn photos into videos': 'video-create', 'Create character voices': 'text-to-speech', 'Create product photos': 'image-create', 'Generate background music': 'music', 'Turn recipes into a table': 'write',
    'Extract text from images': 'image-read', 'Extract names from PDFs': 'extract', 'Extract keywords from articles': 'extract', 'Write alt text for images': 'image-read', 'Turn lecture videos into notes': 'speech-to-text', 'Summarise YouTube videos': 'speech-to-text',
    'Translate subtitles from English to Hindi': 'translation', 'Detect deepfakes': 'image-classify', 'Detect cracks in walls': 'image-classify', 'Detect spelling mistakes': 'write', 'Sort waste into types': 'image-classify', 'Colour black and white photos': 'image-edit',
    'Clean up a recording': 'audio-clean', 'Organise my photo library': 'image-search', 'Group similar documents': 'search', 'Count calories in a meal photo': 'image-read', 'Cut out people from photos': 'background', 'Turn an article into a video': 'video-create' }))
    assert.equal(detectTask(goal).task.id, id, goal);
});
test('more goals in Hindi, Marathi and Hinglish', () => {
  for (const [goal, id] of Object.entries({ 'बिक्री का अनुमान लगाना': 'forecast', 'गाना बनाना': 'music', 'पुरानी फोटो ठीक करना': 'image-edit', 'फोटो का बैकग्राउंड हटाना': 'background', 'आवाज़ से शोर हटाना': 'audio-clean', 'फसल की बीमारी पहचानना': 'image-classify',
    'फोटोची पार्श्वभूमी काढा': 'background', 'लोकांची संख्या मोजा फोटोतून': 'image-detect', 'हिशोब करा': 'write', 'photo se text nikalna': 'image-read', 'reviews ko achhe bure me baantna': 'classify', 'saree ka design banana': 'image-create', 'fasal ki bimari pehchanna': 'image-classify' }))
    assert.deepEqual([detectTask(goal).task.id, detectTask(goal).sure], [id, true], goal);
});
test('outlining parts of an image and judging distance', () => {
  const task = (goal) => { const d = detectTask(goal); return d.sure ? d.task.id : null; };
  for (const goal of ['Outline organs in scans', 'Measure field areas from satellite images', 'Segment objects in photos', 'Outline roads in drone photos', 'Trace leaves in photos', 'Medical image segmentation']) assert.equal(task(goal), 'image-outline', goal);
  for (const goal of ['Measure depth in a photo', 'Measure distance from a camera', 'Create a depth map', 'Tell how far cars are in a photo', 'photo se doori pata karna', 'फोटो में दूरी नापना']) assert.equal(task(goal), 'image-depth', goal);
  for (const goal of ['Write an outline for an essay', 'Segment customers by spending', 'Study distance learning', 'Extract text from images', 'Write an in depth report', 'Remove the background from photos', 'Track players in video'])
    assert.ok(!['image-outline', 'image-depth'].includes(task(goal)), goal);
  const steps = (m) => waysToRun({ id: 'a/m', library_name: 'transformers', info: { auto_model: 'AutoModelForX' }, details: { siblings: [] }, ...m }, null, {})[0].code;
  assert.match(steps({ pipeline_tag: 'mask-generation' }), /import numpy\nfrom PIL import Image\n.*\n\n.*mask-generation.*\n.*\["masks"\]/);
  assert.match(steps({ pipeline_tag: 'image-segmentation', info: { auto_model: 'AutoModelForMaskGeneration', pipeline_tag: 'mask-generation' } }), /pipeline\("mask-generation"/);
  const files = (...names) => ({ siblings: names.map((rfilename) => ({ rfilename })) });
  assert.equal(waysToRun({ id: 'a/m', library_name: 'transformers', info: { auto_model: 'AutoModelForX' }, pipeline_tag: 'image-segmentation', details: files('config.json') }, null, {}).length, 0, 'no file that says how to prepare a picture');
  assert.match(steps({ pipeline_tag: 'image-segmentation', details: files('config.json', 'preprocessor_config.json') }), /part\["mask"\]/);
  assert.match(steps({ pipeline_tag: 'depth-estimation' }), /\["depth"\]\.save/);
  assert.match(steps({ pipeline_tag: 'image-segmentation', details: { type: 'clipseg', siblings: [] } }), /CLIPSegProcessor/);
});
test('a model of unknown size is read when it could take a place, however far down the list', async () => {
  const seg = (id, o = {}) => model({ id, pipeline_tag: 'mask-generation', tags: ['license:apache-2.0'], downloads: 5000, ...o });
  // Eight sized models push the unsized one past the six runners-up that people see.
  const list = [...Array.from({ length: 9 }, (_, i) => seg(`author${i}/shape${i}`, { downloads: 900000 - i })), seg('lab/medsam-base', { safetensors: undefined })];
  const hub = { search: async () => ({ models: list, partial: false }), copies: async () => [],
    details: async (id) => ({ id, siblings: [{ rfilename: id.startsWith('lab/') ? 'pytorch_model.bin' : 'model.safetensors', size: 4e8 }] }) };
  const r = await match(answers({ field: 'Healthcare', goal: 'Outline organs in scans' }), hub);
  assert.equal(r.task.id, 'image-outline');
  assert.equal(r.picks[0].id, 'lab/medsam-base');
  assert.deepEqual(r.picks.map((p) => p.about), ['medical scans', null, null]);
});
test('names count as found only when all are there, under the right heading, and nothing else is', () => {
  const q = (id) => Object.values(NAMES).flat().find((x) => x.id === id);
  for (const x of Object.values(NAMES).flat()) assert.ok(allFound(x, readNames(x.right)), `${x.id}: its own answer passes`);
  for (const [field, list] of Object.entries(NAMES)) assert.equal(list.length, 12, field);
  for (const x of NAMES.names) for (const n of Object.values(x.names).flat()) assert.ok(x.ask.includes(n), n);
  assert.ok(allFound(q('n-court'), { person: ['Justice Meera Iyer'], organisation: ['the Bombay High Court.'] }), 'titles and full stops do not matter');
  assert.ok(allFound(q('nm-simple'), { person: ['आशा कुलकर्णी यांनी'], place: ['पुण्यातील'], organisation: ['इन्फोसिसमध्ये'] }), 'endings do not matter in Marathi');
  assert.ok(allFound(q('n-hospital'), { person: ['Ramesh Patil'], place: ['Green Valley Hospital', 'Nashik'] }), 'a hospital is a place too');
  assert.ok(!allFound(q('n-hospital'), { person: ['Ramesh Patil'], place: ['Green Valley Hospital  Nashik'] }), 'two names run together');
  assert.ok(allFound(q('n-none'), {}));
  assert.ok(!allFound(q('n-none'), { person: ['Monday'] }));
  assert.ok(!allFound(q('n-sons'), { person: ['Mehta'], organisation: ['Mehta and Sons'] }), 'an extra name');
  assert.ok(!allFound(q('n-two'), { person: ['Rahul Menon and Sara Thomas'], place: ['Chennai'] }));
  assert.ok(!allFound(q('n-florence'), { person: ['Carter'], place: ['Leeds', 'Florence'] }));
  assert.deepEqual(readNames(writeNames({ person: ['Rao, A'], place: [], organisation: ['B'] })), { person: ['Rao  A'], organisation: ['B'] });
});
test('the names test is used only for people, places and organisations', () => {
  const field = (goal) => testField(readBrief(answers({ goal })));
  assert.equal(field('Find names in contracts'), 'names');
  assert.equal(field('Extract company names from news'), 'names');
  assert.equal(field('दस्तावेज़ से नाम निकालना'), 'hindi names');
  assert.equal(field('कागदपत्रांतून नावे शोधा'), 'marathi names');
  assert.equal(field('Extract drug names from notes'), null);
  assert.equal(detectTask('Find a name for my baby').task.id === 'extract' && detectTask('Find a name for my baby').sure, false);
});
test('tools that tell speakers apart are found under speech recognition, and copies take one place', () => {
  const voice = (id, o = {}) => model({ id, pipeline_tag: 'automatic-speech-recognition', library_name: 'pyannote-audio', tags: ['speaker-diarization', 'license:mit'], ...o });
  const a = answers({ goal: 'Tell speakers apart in a meeting' });
  assert.ok(buildQueries(a).some((q) => q.pipeline_tag === 'automatic-speech-recognition' && q.filter === 'speaker-diarization'));
  const r = recommend(a, [voice('lab/speaker-diarization-3.1', { downloads: 5e6 }), voice('x/pyannote-speaker-diarization-31'), voice('b/whisper', { tags: ['license:mit'], downloads: 9e6 }),
    voice('seg/segmentation-3.0', { pipeline_tag: 'voice-activity-detection', downloads: 4e6 }), voice('y/pyannote-segmentation-30', { pipeline_tag: 'voice-activity-detection' })]);
  assert.deepEqual(r.picks.map((p) => p.id), ['lab/speaker-diarization-3.1', 'seg/segmentation-3.0']);
  assert.match(r.picks[1].cautions.join(), /one part of a speaker tool/);
  const [way] = waysToRun({ ...voice('lab/speaker-diarization-3.1'), gated: 'auto', details: { siblings: [] }, info: null }, null, {});
  assert.match(way.about, /hf auth login/);
});
test('a goal about pictures that no rule covers is guessed to need a model that sees', () => {
  assert.deepEqual([detectTask('Something with my photos').task.id, detectTask('Something with my photos').sure], ['image-read', false]);
  for (const [goal, id] of Object.entries({ "Read a doctor's prescription": 'image-read', 'Translate menus from a photo': 'image-read', 'Translate a letter into Hindi': 'translation', 'Announce the aarti timings in Marathi': 'text-to-speech', 'Write an announcement in Hindi': 'write', 'Find books by describing the story': 'search', 'Predict rainfall from past data': 'forecast', 'Predict which customers will leave': 'table-predict', 'Remove people from the background of a photo': 'image-edit', 'Remove the background from a photo': 'background', 'Show how a room looks with new paint': 'image-edit', 'Count cars in a video': 'image-detect', 'Check whether two headlines are about the same event': 'search', 'Bill ki photo se saman ki list banana': 'image-read', 'Solve maths problems from a photo': 'image-read', 'Change my voice to another voice': 'audio-clean', 'Find unusual spending in my transactions': 'table-predict', 'Speak the guide text in Hindi': 'text-to-speech', 'Practise speaking English': 'write', 'Make a photo bigger without blur': 'image-edit', 'Tell dog breeds from photos': 'image-classify', 'Find products that look alike': 'image-search', 'Detect pneumonia in x-rays': 'image-classify', 'Photo se poster banana': 'image-create' })) assert.equal(detectTask(goal).task.id, id, goal);
  assert.deepEqual([detectTask('Something else').task.id, detectTask('Something else').sure], ['write', false]);
  for (const [goal, id] of Object.entries({ 'Analyse a cricket match video': 'image-read', 'Assess car damage from photos': 'image-classify', 'Read old Sanskrit manuscripts': 'image-read', 'Name chemical compounds in papers': 'extract', 'Turn dictated orders into text': 'speech-to-text', 'voice note ko text banana': 'speech-to-text', 'text ko awaaz me badalna': 'text-to-speech', 'bikri ka andaza lagana': 'forecast', 'CCTV me gaadi ginna': 'image-detect', 'Turn a selfie into a cartoon': 'image-edit', 'Suggest a price for used cars': 'table-predict', 'Turn meeting notes into a summary': 'summarise', 'Hindi voice for my reel': 'text-to-speech', 'Turn recordings into meeting notes': 'speech-to-text', 'Write a price list for my shop': 'write', 'Write listings from house photos': 'image-read', 'Read addresses from envelopes': 'image-read', 'Remove hum from old tapes': 'audio-clean', 'Hear sick chickens by sound': 'sound-classify', 'Make images from text': 'image-create', 'Make a character talk': 'video-create', 'Tell fake notes from real ones by photo': 'image-classify', 'Turn a photo into a cartoon': 'image-edit', 'Make a cartoon character': 'image-create', "Show a dress on a person's photo": 'image-edit' })) assert.equal(detectTask(goal).task.id, id, goal);
});
test('models that look for anything you name come before ones with a fixed list from another subject', () => {
  const ner = (id, o) => model({ id, pipeline_tag: 'token-classification', library_name: 'transformers', ...o });
  const r = recommend(answers({ field: 'Chemistry', goal: 'Name chemical compounds in papers' }), [ner('a/bert-ner', { downloads: 9e5 }), ner('b/gliner-medium', { library_name: 'gliner' }), ner('c/chemical-ner', { downloads: 2e5 })]);
  assert.deepEqual(r.picks.map((p) => p.id), ['c/chemical-ner', 'b/gliner-medium', 'a/bert-ner']);
  assert.ok(r.picks[1].reasons.includes('You can tell it what to look for, in your own words.'));
  assert.deepEqual(readBrief(answers({ goal: 'Tell fake notes from real ones by photo' })).subjects, []);
  assert.equal(readBrief(answers({ goal: 'Check if a photo is fake' })).subjects[0].name, 'fake pictures');
});
test('forecast series can be continued, and repeating the last number is not enough to do well', () => {
  const list = FORECAST.forecast;
  assert.equal(list.length, 12);
  for (const q of list) {
    assert.ok(closeEnough(q, q.next), q.id);
    assert.ok(!closeEnough(q, q.next.map((n) => n * 1.5 + 30)), q.id);
    assert.equal(missedBy(q, [NaN]), Infinity);
  }
  assert.ok(list.filter((q) => closeEnough(q, q.next.map(() => q.past.at(-1)))).length <= 5);
});
test('photos to sort have five groups, one right, not always in the same place', async () => {
  const list = PHOTOS.photos;
  assert.equal(list.length, 12);
  for (const q of list) {
    assert.equal(new Set(q.labels).size, 5, q.id);
    assert.ok(q.labels.includes(q.right), q.id);
    await access(new URL(`../public/evals/photos/${q.id}.jpg`, import.meta.url));
  }
  for (let place = 0; place < 5; place += 1) assert.ok(list.filter((q) => q.labels[place] === q.right).length <= 3);
  const field = (goal) => testField(readBrief(answers({ goal })), [{ repo: 'a/b', fields: { photos: [] } }]);
  assert.deepEqual(['Sort photos into my own groups', 'Detect plant disease from leaf photos', 'Detect pneumonia in x-rays', 'Sort customer emails'].map(field), ['photos', null, null, null]);
});
test('a model of share prices is not suggested first for ordinary sales', () => {
  const f = (id, downloads) => model({ id, downloads, pipeline_tag: 'time-series-forecasting', tags: ['license:mit'] });
  const list = [f('a/Kronos-small', 9e6), f('b/chronos-2', 1e5), f('c/timesfm', 1e4)];
  const first = (goal) => recommend(answers({ goal }), list).picks[0].id;
  assert.equal(first('Forecast weekly sales'), 'b/chronos-2');
  assert.equal(first('Forecast stock prices'), 'a/Kronos-small');
  assert.equal(testField(readBrief(answers({ goal: 'Forecast stock demand' }))), 'forecast');
  assert.equal(testField(readBrief(answers({ goal: 'Forecast share prices' }))), null);
});
test('models that read aloud: every published answer has its recording, and only our three languages are tested', async () => {
  const field = (goal) => testField(readBrief(answers({ goal })));
  assert.deepEqual(['Read lessons aloud', 'Read lessons aloud in Hindi', 'Read text aloud in Marathi', 'Read text aloud in Tamil'].map(field), ['reading', 'hindi reading', 'marathi reading', null]);
  assert.ok(Object.values(READING).flat().every((q) => !/^Hear/.test(q.skill)));
  for (const r of JSON.parse(await readFile(new URL('../public/evals/reading.json', import.meta.url), 'utf8'))) for (const a of Object.values(r.fields).flat()) {
    // Once a model made no sound at all. The site says so and shows no player.
    if (r.repo === 'Zyphra/ZONOS3-Mini' && a.id === 'am-amount') { assert.equal(a.reply, ''); continue; }
    assert.ok((await readFile(new URL(`../public/${recordingOf(r.repo, a.id)}`, import.meta.url))).length > 2000, `${r.repo} ${a.id}`);
  }
});
test('steps for models that read aloud use the language asked for', () => {
  const way = (id, library_name, code) => waysToRun({ id, library_name, pipeline_tag: 'text-to-speech', details: { siblings: [] } }, null, { code })[0]?.code ?? '';
  assert.match(way('hexgrad/Kokoro-82M', undefined), /lang_code="a"[^]*af_heart/);
  assert.match(way('hexgrad/Kokoro-82M', undefined, 'hi'), /lang_code="h"[^]*hf_alpha/);
  assert.match(way('ResembleAI/chatterbox', 'chatterbox', 'hi'), /language_id="hi"/);
  assert.equal(way('someone/chatterbox-copy', 'chatterbox'), '');
});
test('faster-whisper models get steps, with the language when it is known', () => {
  const way = (id, files, code) => waysToRun({ id, library_name: 'ctranslate2', pipeline_tag: 'automatic-speech-recognition', details: { siblings: files.map((rfilename) => ({ rfilename })) } }, null, { code })[0];
  assert.match(way('Systran/faster-whisper-small', ['model.bin'], 'hi').code, /language="hi"/);
  assert.match(way('Systran/faster-whisper-small', ['model.bin']).setup, /av<19/);
  assert.equal(way('someone/other', ['model.bin']), undefined);
});
test('sizes of models kept in several parts or in one .pth file are read', () => {
  const size = (files) => Math.round(weightsGB(Object.entries(files).map(([rfilename, gb]) => ({ rfilename, size: gb * 1e9 }))) * 10) / 10;
  assert.equal(size({ 'kokoro-v1_0.pth': 0.3, 'voices/a.pt': 0.1 }), 0.3);
  assert.equal(size({ 'a.pth': 1, 'b.pth': 1 }), 0);
  assert.equal(size({ 'model_index.json': 1e-6, 'flux.safetensors': 8, 'transformer/diffusion_pytorch_model.safetensors': 8, 'text_encoder/model-00001-of-00002.safetensors': 5, 'text_encoder/model-00002-of-00002.safetensors': 3, 'vae/diffusion_pytorch_model.safetensors': 0.2, 'vae/diffusion_pytorch_model.fp16.safetensors': 0.1 }), 16.2);
  assert.equal(size({ 'a/diffusion_models/x.safetensors': 20, 'a/loras/y.safetensors': 1 }), 20);
  assert.equal(size({ 'diffusion_models/x.safetensors': 8, 'diffusion_models/x_int8.safetensors': 4, 'text_encoders/t.safetensors': 8, 'text_encoders/t_fp4.safetensors': 3, 'vae/v.safetensors': 0.5 }), 7.5);
  assert.equal(size({ 'diffusion_models/x_1b.safetensors': 3, 'diffusion_models/x_14b.safetensors': 28 }), 0);
  assert.equal(size({ 'flux-fp8.safetensors': 4 }), 4);
  assert.equal(size({ 'open_clip_model.safetensors': 1.5, 'open_clip_pytorch_model.bin': 1.5 }), 1.5);
  assert.equal(size({ 'one.safetensors': 4, 'two.safetensors': 4 }), 0);
  assert.equal(size({ 'onnx/vector_estimator.onnx': 0.3, 'onnx/vocoder.onnx': 0.1 }), 0.4);
  assert.equal(size({ 't3_cfg.safetensors': 2, 't3_23lang.safetensors': 2, 's3gen.safetensors': 1, 's3gen.pt': 1, 've.safetensors': 0.1 }), 3.1);
});
test('compressed models that draw count the other files they need, and say so', () => {
  const draw = (id, tag = 'text-to-image') => model({ id, pipeline_tag: tag, tags: ['gguf', 'license:apache-2.0'], details: { siblings: [{ rfilename: 'x-Q4_K_M.gguf', size: 2.5e9 }], info: null, type: null, copy: null } });
  const pick = (m, goal = 'Create images') => recommend(answers({ goal }), [m]).picks[0];
  const flux = pick(draw('leejet/FLUX.2-klein-4B-GGUF'));
  assert.ok(flux.needs.compactGB > 6 && flux.needs.compactGB < 7, String(flux.needs.compactGB));
  assert.match(flux.cautions.join(), /2 other files of about 2.8 GB/);
  assert.match(flux.run.find((w) => w.name === 'stable-diffusion.cpp').code, /--llm Qwen3-4B-Q4_K_M.gguf --vae \S+ --cfg-scale 1 --steps 4/);
  const lone = (id, siblings) => pick(model({ id, pipeline_tag: 'text-to-image', details: { siblings, info: null, type: null, copy: null } }));
  assert.equal(lone('b/FLUX.2-klein-4b-fp8', [{ rfilename: 'flux.safetensors', size: 4e9 }]).needs.publishedGB, 8.2);
  const whole = lone('b/FLUX.2-klein-4B', [{ rfilename: 'model_index.json', size: 1 }, { rfilename: 'transformer/a.safetensors', size: 8e9 }, { rfilename: 'text_encoder/a.safetensors', size: 8e9 }]);
  assert.equal(whole.needs.publishedGB, 19.2);
  assert.doesNotMatch(whole.cautions.join(), /other files|main part/);
  const other = pick(draw('a/Mystery-Image-GGUF'));
  assert.equal(other.needs.compactGB, 3);
  assert.match(other.cautions.join(), /may be only the main part/);
  assert.equal(other.run.length, 0);
  assert.ok(pick(draw('a/MiniMax-Music3-GGUF', 'text-to-audio'), 'Make music').needs.compactGB > 14);
  assert.doesNotMatch(pick(model({ id: 'a/musicgen', pipeline_tag: 'text-to-audio', details: { siblings: [{ rfilename: 'model.safetensors', size: 2e9 }], info: null, type: null, copy: null } }), 'Make music').cautions.join(), /main part/);
  assert.doesNotMatch(pick(model({ id: 'a/write-GGUF', tags: ['gguf', 'license:mit'] }), 'Write emails').cautions.join(), /main part|other files/);
});
test('goals about changing a voice look for models that change voices', () => {
  const sound = (id, downloads) => model({ id, downloads, pipeline_tag: 'audio-to-audio' });
  const list = [sound('a/noise-remover', 9e5), sound('b/freevc24-vctk', 500), sound('c/speecht5_vc', 700)];
  const r = recommend(answers({ goal: 'Change my voice to another voice' }), list);
  assert.deepEqual(r.picks.map((p) => p.id), ['c/speecht5_vc', 'b/freevc24-vctk', 'a/noise-remover']);
  assert.equal(recommend(answers({ goal: 'Remove noise from recordings' }), list).picks[0].id, 'a/noise-remover');
});
test('for x-rays, a model made for them comes before a popular model of everyday photos', () => {
  const list = [model({ id: 'a/clip-big', downloads: 5e6, pipeline_tag: 'zero-shot-image-classification' }), model({ id: 'c/bone-fracture-xray', downloads: 600, pipeline_tag: 'image-classification' }), model({ id: 'b/vit-xray-pneumonia', downloads: 500, pipeline_tag: 'image-classification' })];
  assert.equal(recommend(answers({ field: 'Hospital', goal: 'Detect pneumonia in x-rays' }), list).picks[0].id, 'b/vit-xray-pneumonia');
  assert.equal(recommend(answers({ goal: 'Sort my photos into groups' }), list).picks[0].id, 'a/clip-big');
});
test('speech in another language written in English needs a model that translates', () => {
  const ear = (id, downloads) => model({ id, downloads, library_name: 'transformers', pipeline_tag: 'automatic-speech-recognition', tags: ['license:mit'], details: { type: 'whisper', siblings: [{ rfilename: 'model.safetensors', size: 1e9 }, { rfilename: 'preprocessor_config.json' }], info: { auto_model: 'AutoModelForSpeechSeq2Seq' }, copy: null } });
  const list = [ear('openai/whisper-large-v3-turbo', 5e6), ear('openai/whisper-small', 4e6)];
  const r = recommend(answers({ goal: 'Convert Marathi speech to English text' }), list);
  assert.equal(r.picks[0].id, 'openai/whisper-small');
  assert.match(r.picks[0].run[0].code, /"language": "marathi", "task": "translate"/);
  assert.match(r.picks[1].cautions.join(), /not trained to translate/);
  assert.doesNotMatch(r.picks[1].run[0].code, /translate/);
  const same = recommend(answers({ goal: 'Convert Marathi speech to text' }), list);
  assert.ok(same.picks.every((p) => !/translate/.test(p.run[0].code + p.cautions)));
});
test('everyday goals in Hindi, Marathi and Hinglish find their task', () => {
  for (const [goal, id] of [
    ['डॉक्टर की पर्ची पढ़ना', 'image-read'],
    ['मेन्यू की फोटो का अनुवाद', 'image-read'],
    ['चिट्ठी का अनुवाद', 'translation'],
    ['गाने से आवाज़ अलग करना', 'audio-clean'],
    ['आवाज़ को टेक्स्ट में बदलना', 'speech-to-text'],
    ['ग्राहकों की गिनती कैमरे से', 'image-detect'],
    ['सोने का भाव बताना', 'forecast'],
    ['आवाज़ बदलना', 'audio-clean'],
    ['कहानी सुनाना', 'text-to-speech'],
    ['कहानी लिखना', 'write'],
    ['फोटो से लोगों को हटाना', 'image-edit'],
    ['एक्स-रे में निमोनिया पहचानना', 'image-classify'],
    ['नकली नोट पहचानना', 'image-classify'],
    ['डॉक्टरांची चिठ्ठी वाचणे', 'image-read'],
    ['फोटोतील माणसे काढणे', 'image-edit'],
    ['फोटोंचे गट करणे', 'image-classify'],
    ['व्हिडिओला सबटायटल देणे', 'speech-to-text'],
    ['मिलते जुलते कपड़े फोटो से ढूंढना', 'image-search'],
    ['बोलकर टाइप करना', 'speech-to-text'],
    ['photo bada karna bina blur', 'image-edit'],
    ['sone ka bhav batana', 'forecast'],
    ['meter ki reading photo se', 'image-read'],
    ['nakli note pehchanna', 'image-classify'],
    ['photo se log hatana', 'image-edit'],
    ['awaaz badalna', 'audio-clean'],
    ['text ko awaaz me badalna', 'text-to-speech'],
    ['customer ki shikayat alag karna', 'classify'],
  ]) assert.equal(detectTask(goal).task.id, id, goal);
});
test('add-ons that steer another model are not suggested', () => {
  const r = recommend(answers({ goal: 'Make a poster' }), ['a/controlnet-union-sdxl', 'a/IP-Adapter-Plus', 'a/draws-pictures'].map((id) => model({ id, pipeline_tag: 'text-to-image' })));
  assert.deepEqual(r.picks.map((p) => p.id), ['a/draws-pictures']);
});
test('a film script is not code', () => {
  const about = (goal) => readBrief(answers({ goal })).subjects.map((s) => s.name);
  assert.deepEqual(about('Write a film script'), []);
  assert.deepEqual(about('Write a script for a play'), []);
  assert.deepEqual(about('Write a Python script'), ['code']);
  assert.deepEqual(about('Write a shell script'), ['code']);
  assert.ok(about('Detect pneumonia in x-rays').includes('X-rays'));
});
test('a copy made for Transformers shares the test of its original, and upscalers are not for recolouring', () => {
  assert.equal(family('Zyphra/ZONOS3-Mini-hf'), family('Zyphra/ZONOS3-Mini'));
  const many = model({ id: 'a/onnx-image-models', pipeline_tag: 'image-to-image', details: { siblings: [1, 2, 3, 4, 5].map((n) => ({ rfilename: `4x-Sharp${n}.onnx`, size: 6e7 })), info: null, type: null, copy: null } });
  const said = (goal) => recommend(answers({ goal }), [many]).picks[0].cautions.join();
  assert.match(said('Colourise old black and white photos'), /sharper or larger/);
  assert.doesNotMatch(said('Make old photos sharper'), /sharper or larger/);
});
