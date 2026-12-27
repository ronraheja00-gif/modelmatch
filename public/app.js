import { effort, speedText, wordsPerSecond } from './lib/speed.js';
import { PROFILES, resolveField } from './lib/profiles.js';
import { TASKS, detectTask } from './lib/tasks.js';
import { laptopMemory } from './lib/memory.js';
import { match } from './lib/match.js';
import { hub, demo } from './lib/source.js';
import { QUESTIONS } from './evals/questions.js';
import { PROMPTS } from './evals/prompts.js';
import { fieldName } from './lib/recommend.js';
import { createTerrain } from './terrain.js';
import { thinking } from './lights.js';
import { createHome } from './home.js';
import { createChecker } from './check.js';
import { saved } from './saved.js';
import { fromCheckHash, fromCompareHash, fromHash, toHash } from './lib/link.js';

const $ = (id) => document.getElementById(id);
const form = $('form');
// All text from Hugging Face goes in as text nodes, never as HTML.
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
};
const answers = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
let step = 1;
let lastSearch = 0;
let searchedText = '';
let homeScroll = 0;
const terrain = createTerrain($('terrain'));
const terrainDone = createTerrain($('terrain-done'));
terrainDone.progress(1);
const ASKED = ['field', 'goal', 'budget', 'ram', 'gpu', 'privacy', 'commercial'];

/* The brief, written as a sentence */
const BUDGET = { free: 'nothing', small: 'a little', flexible: 'what it takes' };
const COMMERCIAL = { yes: 'will', no: 'will not', unsure: 'might' };
const lowerFirst = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const selected = (id) => $(id).selectedOptions[0].text;
function hardwarePhrase(a) {
  if (!a.ram || !a.gpu) return '';
  const ram = a.ram === 'unknown' ? 'an unknown amount of memory' : `${selected('ram')} of memory`;
  const gpu = { none: 'built-in graphics', apple: 'an Apple M-series chip', unknown: 'unknown graphics' }[a.gpu] ?? `${selected('gpu').replace(',', '')} graphics`;
  return `${ram} and ${gpu}`;
}
function briefParts(a, full) {
  const parts = ['I work in ', [lowerFirst(a.field ?? '')], ' and want to ', [lowerFirst(a.goal ?? '').replace(/[.\s]+$/, '')], '.'];
  if (full) parts.push(' I can spend ', [BUDGET[a.budget]], '. My laptop has ', [hardwarePhrase(a)], '. My data ',
    [{ device: 'must stay on it', any: 'can go to a cloud computer' }[a.privacy]], '. I ', [COMMERCIAL[a.commercial]], ' use this commercially.');
  return parts;
}
function drawBrief() {
  const a = answers();
  // Each answer moves the point down. The last stretch is the search itself.
  terrain.progress((ASKED.filter((q) => a[q]).length / ASKED.length) * 0.8);
  $('brief').replaceChildren(...briefParts(a, step === 2).map((p) => {
    if (typeof p === 'string') return p;
    return p[0] ? el('span', { className: 'slot', textContent: p[0] }) : el('span', { className: 'slot blank', role: 'img', ariaLabel: 'blank' });
  }));
  const { usableRam, usableGpu } = laptopMemory(a);
  const room = $('room');
  room.hidden = step !== 2 || !a.gpu || !(usableRam || usableGpu);
  if (!room.hidden) {
    const total = Number(a.ram) || null;
    const gb = Math.round((usableRam ?? usableGpu) * 10) / 10;
    room.replaceChildren(gauge(usableRam ?? usableGpu, total ?? usableGpu),
      el('p', { textContent: `About ${gb} GB of ${usableRam ? 'main' : 'graphics'} memory is free for a model.` }));
  }
}
function gauge(load, laptop) {
  // Memory drawn as cells: filled is the model, outlined is free laptop memory, striped is what does not fit.
  const CELLS = 24;
  const max = Math.max(load, laptop);
  const toCells = (gigabytes) => Math.max(1, Math.round((gigabytes / max) * CELLS));
  // A bar that is not full must not look full.
  const loadCells = load < laptop ? Math.min(toCells(load), CELLS - 1) : toCells(load);
  const laptopCells = load > laptop ? Math.min(toCells(laptop), CELLS - 1) : CELLS;
  const g = el('div', { className: 'gauge' }, ...Array.from({ length: CELLS }, (_, i) =>
    el('i', { className: i < loadCells ? (i < laptopCells ? 'used' : 'over') : 'free' })));
  g.setAttribute('aria-hidden', 'true');
  return g;
}

/* Suggestions */
$('profiles').append(...PROFILES.map((p) => {
  const b = el('button', { type: 'button', textContent: p.label });
  b.onclick = () => { form.field.value = p.label; onInput(); };
  return b;
}));
function drawSuggestions() {
  const field = form.field.value;
  const profile = field.trim() ? resolveField(field) : null;
  [...$('profiles').children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === profile?.label)));
  const box = $('examples');
  const list = profile?.examples ?? [];
  box.hidden = !list.length;
  if (box.dataset.for !== profile?.id) {
    box.dataset.for = profile?.id ?? '';
    box.replaceChildren(...list.map((text) => {
      const b = el('button', { type: 'button', textContent: text });
      b.onclick = () => { form.goal.value = text; $('task').value = ''; onInput(); };
      return b;
    }));
  }
}
function onInput() { clearErrors(); drawSuggestions(); drawBrief(); }
form.addEventListener('input', (e) => { if (e.target.name === 'goal') $('task').value = ''; onInput(); });

/* Moving between views. The browser's Back button works too. */
function show(view, { push = true, focus = true } = {}) {
  const onResults = view === 'results';
  const onHome = view === 'home';
  if (!$('home').hidden && !onHome) homeScroll = scrollY;
  $('home').hidden = !onHome;
  $('ask').hidden = onResults || onHome;
  $('results').hidden = !onResults;
  if (!onResults && !onHome) {
    step = view;
    $('step1').hidden = step !== 1;
    $('step2').hidden = step !== 2;
    $('ask').classList.toggle('on-step2', step === 2);
    drawBrief();
  }
  if (push) history.pushState({ view }, '');
  if (onHome) window.scrollTo({ top: homeScroll, behavior: 'instant' });
  else if (focus) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    (onResults ? $('results-title') : $(`step${step}`).querySelector('h2')).focus({ preventScroll: true });
  }
}
history.replaceState({ view: 'home' }, '');
/** Leaves the landing page, with any answers already picked there filled in. */
function start({ field, goal } = {}) {
  if (field) form.field.value = field;
  if (goal) { form.goal.value = goal; $('task').value = ''; }
  onInput();
  show(1);
}
window.addEventListener('popstate', (e) => { 
  // Links to a section of the landing page also land here. The browser scrolls to those itself.
  if (!e.state && !$('home').hidden) return;
  lastSearch++; idle(); show(e.state?.view ?? 'home', { push: false });
});
document.querySelectorAll('.home-link').forEach((b) => { b.onclick = () => { lastSearch++; idle(); homeScroll = 0; show('home'); }; });

/* Checking answers */
const REQUIRED = { 1: { field: 'Enter your field.', goal: 'Describe your goal.' },
  2: { budget: 'Choose a budget.', ram: 'Choose your laptop’s memory, or “Not sure”.', gpu: 'Choose your graphics, or “Other or not sure”.',
    privacy: 'Choose where your data can go.', commercial: 'Say whether this is for commercial use.' } };
function clearErrors() {
  document.querySelectorAll('[data-error]').forEach((n) => { n.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'));
}
function check() {
  clearErrors();
  const a = answers();
  const missing = Object.keys(REQUIRED[step]).filter((k) => !a[k]);
  if (!missing.length) return true;
  $(`step${step}`).querySelector('[data-error]').textContent = missing.map((k) => REQUIRED[step][k]).join(' ');
  const first = form.elements[missing[0]];
  for (const k of missing) if (form.elements[k] instanceof Element) form.elements[k].setAttribute('aria-invalid', 'true');
  (first instanceof Element ? first : first[0]).focus();
  return false;
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!check()) return;
  if (step === 1) show(2);
  else search();
});
$('back').onclick = () => history.back();
$('change').onclick = () => history.back();

/* Searching */
function idle() {
  terrain.busy(false); terrainDone.busy(false);
  $('find').disabled = false; $('find').textContent = 'Find models'; $('find').ariaLabel = null;
  $('searched').textContent = searchedText; $('searched').style.minHeight = '';
  $('sheet').classList.remove('busy'); $('status').textContent = '';
}
$('task').append(...TASKS.map((t) => el('option', { value: t.id, textContent: t.label })));
$('task').value = '';
$('task').onchange = () => search();

// Results of our own tests. Without them the comparison still works, so a failure is not an error.
const resultFiles = new Map();
function loadResults(name) {
  if (!resultFiles.has(name)) {
    resultFiles.set(name, fetch(`evals/${name}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .catch((e) => { console.warn(`Results missing (${name}):`, e.message); resultFiles.delete(name); return []; }));
  }
  return resultFiles.get(name);
}
const loadTests = async () => (await Promise.all(['results', 'search', 'sorting', 'translation', 'speech', 'reading', 'pictures', 'names', 'forecast', 'photos'].map(loadResults))).flat();

async function search() {
  const id = ++lastSearch;
  const fromResults = !$('results').hidden;
  const errorBox = fromResults ? $('results-error') : $('step2').querySelector('[data-error]');
  errorBox.textContent = '';
  $('find').disabled = true; $('find').ariaLabel = 'Searching models';
  if (fromResults) {
    // Hold the height so the page below does not jump.
    $('searched').style.minHeight = `${$('searched').offsetHeight}px`;
    $('searched').replaceChildren(thinking('Searching Hugging Face', 'spiral'));
  } else $('find').replaceChildren(thinking('Searching models'));
  $('sheet').classList.add('busy');
  terrain.busy(true); terrainDone.busy(true);
  $('status').textContent = 'Searching Hugging Face';
  try {
    const query = { ...answers(), task: $('task').value || undefined };
    const data = { ...(await match(query, hub, loadTests())), demo };
    if (id !== lastSearch) return;
    drawResults(data);
    if (!fromResults) show('results');
  } catch (e) {
    if (id !== lastSearch) return;
    console.warn('Search failed:', e.message);
    errorBox.textContent = 'Hugging Face could not be reached, so there are no results to show. Your answers are still here. Check your connection and try again in a minute.';
    if (fromResults) { $('sheet').replaceChildren(); $('shared').textContent = ''; searchedText = ''; $('before').hidden = true; $('others').hidden = true; $('keep').hidden = true; $('empty').hidden = true; $('results-title').textContent = 'Search failed'; $('removed').textContent = ''; $('reading-note').textContent = ''; }
  }
  idle();
}

/* Results */
const COUNT = ['No models matched', 'One model to consider', 'Two models to compare', 'Three models to compare'];
const unknown = () => el('span', { className: 'unknown-value', textContent: 'Unknown' });
const gb = (n) => (n === null ? null : `About ${n} GB`);
const compactNumber = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const dateText = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : null);
function languageText({ languages, moreLanguages }) {
  if (!languages.length) return null;
  const names = new Intl.DisplayNames(['en'], { type: 'language' });
  const list = languages.map((l) => { try { return names.of(l); } catch { return l; } }).join(', ');
  return moreLanguages ? `${list} and ${moreLanguages} more` : list;
}
const facts = (rows) => el('dl', {}, ...rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', {}, v ?? unknown())]));
const block = (title, ...children) => el('section', {}, el('h3', { textContent: title }), ...children);
const list = (items) => el('ul', {}, ...items.map((t) => el('li', { textContent: t })));

const COMMERCIAL_USE = { yes: 'Allowed', conditional: 'With conditions', no: 'Not allowed', unknown: null };

/** What sets each model apart from the others shown. Ties and unknown values earn nothing. */
function standouts(picks) {
  const out = picks.map(() => []);
  const award = (label, value, better) => {
    const values = picks.map(value);
    if (values.some((v) => v === null)) return;
    const best = values.reduce((a, b) => (better(b, a) ? b : a));
    if (values.filter((v) => v === best).length === 1) out[values.indexOf(best)].push(label);
  };
  if (picks.length > 1) {
    // Being listed for the very thing asked about says more than any number below.
    if (picks.some((m) => !m.about)) picks.forEach((m, i) => { if (m.about) out[i].push(`Being listed for ${m.about}`); });
    award('Best score in our test', (m) => (m.test ? m.test.right : -1), (a, b) => a > b);
    award('Fastest in our test', (m) => effort(m.test?.speed), (a, b) => a < b);
    award('Most downloaded', (m) => m.facts.downloads, (a, b) => a > b);
    award('Needs least memory', (m) => m.fit.needGB, (a, b) => a < b);
    award('Largest model', (m) => m.needs.params, (a, b) => a > b);
    award('Updated most recently', (m) => m.facts.updated, (a, b) => a > b);
  }
  return out;
}
const inAll = (picks, key) => (picks.length > 1 ? picks[0][key].filter((x) => picks.every((m) => m[key].includes(x))) : []);

// Columns open together on wide screens so details stay comparable. On phones each opens alone.
const wide = matchMedia('(min-width: 900px)');
function setOpen(models, open) {
  for (const m of models) {
    m.classList.toggle('open', open);
    const b = m.querySelector('.toggle');
    b.setAttribute('aria-expanded', String(open));
    b.textContent = open ? 'Hide details' : 'Show details';
  }
}
const allModels = () => [...$('sheet').children];
wide.addEventListener('change', () => { if (wide.matches) setOpen(allModels(), allModels().some((m) => m.classList.contains('open'))); });

// One player for all recordings, so two never sound at once.
const player = new Audio();
player.preload = 'none';
let playing = null;
function hush() {
  player.pause();
  if (playing) playing.textContent = 'Play recording';
  playing = null;
}
player.onended = hush;
$('answers').addEventListener('close', hush);
function recording(src) {
  const b = el('button', { type: 'button', className: 'quiet see', textContent: 'Play recording' });
  b.onclick = async () => {
    const stop = playing === b;
    hush();
    if (stop) return;
    playing = b;
    b.textContent = 'Stop';
    player.src = src;
    try { await player.play(); } catch (e) { if (e.name !== 'AbortError' && playing === b) { hush(); b.textContent = 'Could not play. Try again'; } }
  };
  return b;
}
async function showAnswers(name, test, field) {
  // Questions are only needed here, so they load on the first look.
  const [{ SEARCH }, { SORTING }, { TRANSLATION }, { SPEECH, READING, recordingOf }, { PICTURES }, { NAMES }, { FORECAST }, { PHOTOS }] = await Promise.all([import('./evals/search.js'), import('./evals/sorting.js'), import('./evals/translation.js'), import('./evals/speech.js'), import('./evals/pictures.js'), import('./evals/names.js'), import('./evals/forecast.js'), import('./evals/photos.js')]);
  const questions = new Map([...Object.values(QUESTIONS), ...Object.values(SEARCH), ...Object.values(SORTING).map((s) => s.questions), ...Object.values(TRANSLATION), ...Object.values(SPEECH), ...Object.values(PICTURES), ...Object.values(NAMES), ...Object.values(FORECAST), ...Object.values(PHOTOS), ...(READING[field] ?? [])].flat().map((q) => [q.id, q]));
  $('answers-title').textContent = `${name}: ${test.right} of ${test.total} correct`;
  const ran = `We ran ${test.repo} on ${dateText(test.date)}.`;
  $('answers-about').textContent = field.endsWith('search') ? `${ran} For each question it put 24 passages in order. It is correct when the right one is among the first three. Half of the passages are near misses that share words with a question. This is a small test, so try it on your own documents too.`
    : PICTURES[field] ? `${ran} It looked at each picture and answered one question about it. We drew the pictures, and they are clean and simple, so real photos and scans are harder.`
    : READING[field] ? `${ran} It read each sentence aloud, and you can play what it said. Another model, whisper-large-v3, wrote down what it heard. A line is correct when the facts are there: times, amounts, names, yes or no. This checks that the words are clear, not that the voice sounds pleasant, so listen to a few. The listener can also mishear.`
    : SPEECH[field] ? `${ran} It listened to these recordings and wrote down what it heard. A line is correct when it keeps the facts: times, amounts, names, yes or no. Small spelling slips are allowed, but Hindi and Marathi must be in Devanagari letters. A computer voice reads them clearly, four of them over noise, so real recordings are harder.`
    : PHOTOS[field] ? `${ran} It put each photo in one of five groups, which it was told in words. The photos are clear and show one thing each, so your own photos may be harder.`
    : FORECAST[field] ? `${ran} It read the start of each series and said what comes next. A line is correct when the numbers are off by no more than 10% of a usual value, on average. We made the series, and each follows a clear pattern, so real sales are harder.`
    : NAMES[field] ? `${ran} It had to find the people, places and organisations in each sentence. A line is correct only when every name is found under the right heading, and nothing else is. The sentences are short and made up, so try it on your own documents too.`
    : TRANSLATION[field] ? `${ran} A translation is correct when it keeps the facts of the sentence: who, when, how many, yes or no. Wording and style are not judged, so read a few yourself.`
    : SORTING[field] ? `${ran} It sorted each text into one of these groups: ${SORTING[field].labels.join(', ')}. This is a small test, so try it on your own texts too.`
    : `We ran ${test.file} from ${test.repo} on ${dateText(test.date)} and asked it these ${field === 'general' ? 'questions from several fields' : `${fieldName(field)} questions`} once each. Its replies are shown as written, without formatting. This is a small test of basic skills, not proof that it is safe for professional work.`;
  if (test.long) $('answers-about').textContent += ` We also joined all of them into one recording of ${test.long.seconds} seconds. There it kept the facts in ${test.long.right} of ${test.long.total} sentences.`;
  if (test.speed) $('answers-about').textContent += ` ${speedText(test)}, measured ${test.speed.tokens ? 'on one writing task' : test.speed.audio ? `on ${Math.round(test.speed.audio)} seconds of speech` : 'on five of these pictures'} on a cloud computer with four processor cores and no graphics card. Every model was timed on the same one, so the speeds can be compared, but your laptop will differ.`;
  $('answers-list').replaceChildren(...test.answers.map((a) => {
    const q = questions.get(a.id);
    const item = el('li', { className: a.correct ? 'right' : 'wrong' },
      el('h3', { textContent: q.skill }), el('p', { className: 'question', textContent: q.ask }), SPEECH[field] ? el('p', {}, recording(`evals/speech/${q.id}.mp3`)) : READING[field] && a.reply ? el('p', {}, recording(recordingOf(test.repo, q.id))) : null,
      PICTURES[field] ? el('img', { src: `evals/pictures/${q.id}.jpg`, alt: q.alt, width: 800, height: 600, loading: 'lazy' }) : PHOTOS[field] ? el('img', { src: `evals/photos/${q.id}.jpg`, alt: q.alt, width: q.size[0], height: q.size[1], loading: 'lazy' }) : null,
      facts(a.place ? [[a.correct ? 'Correct' : 'Wrong', `Right passage came ${a.place === 1 ? 'first' : `number ${a.place}`}`], ...(a.place > 1 ? [['Came first', a.reply]] : []), ['Right passage', q.right]]
        : [[READING[field] ? (a.correct ? 'Heard correctly' : 'Heard wrongly') : a.correct ? 'Correct' : 'Wrong', a.reply || (READING[field] ? 'It said nothing' : 'No answer')], ...(a.correct || SPEECH[field] || READING[field] ? [] : [[TRANSLATION[field] ? 'For example' : 'Expected', q.right]])]));
    // Tells screen readers which voice to use.
    for (const part of item.querySelectorAll('.question, dd')) if (/[\u0900-\u097F]/.test(part.textContent)) part.lang = field.includes('marathi') ? 'mr' : 'hi';
    return item;
  }));
  openDialog('answers');
}
/** Something to copy, with its button. */
function codeBox(text, ariaLabel) {
  const copy = el('button', { type: 'button', className: 'light', textContent: 'Copy', ariaLabel });
  const code = el('pre', { tabIndex: 0 }, el('code', { textContent: text }));
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(code); copy.textContent = 'Selected'; }
    setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
  };
  return el('div', { className: 'code' }, code, copy);
}
/** Opens the dialog with the ways to run one model. Null while its file list is unknown. */
function howTo(name, m) {
  if (!m.run) return null;
  const b = el('button', { type: 'button', className: 'quiet see', textContent: 'How to run it', ariaLabel: `How to run ${name}` });
  b.onclick = () => {
    const { file } = m;
    $('run-title').textContent = `Run ${name}`;
    $('run-about').textContent = [
      file ? `${file.repo === m.id ? '' : `This uses a compressed copy by ${file.repo.split('/')[0]}. `}The ${file.quant ?? 'compressed'} file is ${file.gb} GB to download.` : '',
      m.gated ? 'First sign in on Hugging Face and accept the model’s terms.' : '',
      m.run.length ? `${m.run.length > 1 ? 'Pick one of these. ' : ''}These steps follow Hugging Face’s guides. We have not tried them on a laptop like yours.` : 'We have no reliable steps for this kind of model. Its page on Hugging Face explains how to run it.'].filter(Boolean).join(' ');
    $('run-list').replaceChildren(...m.run.map((w) => el('li', {}, el('h3', { textContent: w.name }),
      w.install ? el('p', {}, el('a', { href: w.install, target: '_blank', rel: 'noopener noreferrer', textContent: `Get ${w.name}` })) : null,
      ...(w.setup ? [el('p', { textContent: 'Install what it needs, in a terminal.' }), codeBox(w.setup, 'Copy the install line')] : []),
      el('p', { textContent: w.about }), codeBox(w.code, `Copy for ${w.name}`))));
    $('run-page').href = m.url;
    openDialog('run');
  };
  return b;
}
function openDialog(id) {
  $(id).showModal();
  $(id).scrollTop = 0;
  $(`${id}-title`).focus({ preventScroll: true });
}
for (const d of document.querySelectorAll('dialog')) {
  d.querySelector('.dialog-head button').onclick = () => d.close();
  // A click on the dark area outside the dialog closes it.
  d.onclick = (e) => { if (e.target === d) d.close(); };
}

function showSamples(name, s) {
  $('samples-title').textContent = `Writing by ${name}`;
  $('samples-about').textContent = `We gave ${s.file} these tasks on ${dateText(s.date)}. Its replies are shown as written, without formatting or marks, so you can judge them yourself. It wrote about ${wordsPerSecond(s.tokensPerSecond)} English words a second on a cloud computer with four processor cores and no graphics card. Your laptop will differ.`;
  $('samples-list').replaceChildren(...s.samples.map((x) => {
    const p = PROMPTS.find((q) => q.id === x.id);
    const lang = x.id.startsWith('hindi') ? 'hi' : 'en';
    return el('li', {}, el('h3', { textContent: p.title }), el('p', { className: 'question', lang, textContent: p.ask }), el('p', { className: 'sample', lang, textContent: `${x.text || 'No answer'}${x.cut ? ' … (stopped at our length limit)' : ''}` }));
  }));
  openDialog('samples');
}

const testName = (field) => (field === 'general' ? 'Our English tests' : `Our ${fieldName(field)} test`);
function drawTest(name, test, field) {
  const title = testName(field);
  if (!test) return block(title, el('p', { className: 'none', textContent: 'Not tested yet' }));
  const marks = el('div', { className: test.total > 12 ? 'marks tall' : 'marks' }, ...test.answers.map((a) => el('i', { className: a.correct ? 'used' : 'free' })));
  [...marks.children].forEach((n, i) => n.style.setProperty('--i', String(i % 12)));
  marks.setAttribute('aria-hidden', 'true');
  const see = el('button', { type: 'button', className: 'quiet see', textContent: field.endsWith('reading') ? 'Hear it read' : 'See its answers', ariaLabel: field.endsWith('reading') ? `Hear ${name} read` : `See the answers from ${name}` });
  see.onclick = () => showAnswers(name, test, field).catch((e) => { console.warn('Answers failed:', e.message); see.textContent = 'Could not load. Try again'; });
  const links = el('div', { className: 'tested' }, see);
  loadResults('samples').then((all) => {
    const s = all.find((x) => x.repo === test.repo);
    if (!s) return;
    const read = el('button', { type: 'button', className: 'quiet see', textContent: 'Read its writing', ariaLabel: `Read writing by ${name}` });
    read.onclick = () => showSamples(name, s);
    links.append(read);
  });
  return block(title, el('p', { className: 'verdict', textContent: `${test.right} of ${test.total} right` }), marks,
    test.first === null ? null : el('p', { className: 'first', textContent: `${test.first} in first place` }),
    test.speed ? el('p', { className: 'first', textContent: speedText(test) }) : null, links);
}

function saveButton(id, name) {
  const b = el('button', { type: 'button', className: 'quiet toggle-save' });
  const draw = () => { const on = saved.has(id); b.textContent = on ? 'Saved' : 'Save'; b.ariaLabel = on ? `Remove ${name} from saved models` : `Save ${name} on this device`; };
  b.onclick = () => { saved.toggle(id); draw(); };
  draw();
  return b;
}
function drawOthers(others, field) {
  $('others').hidden = !others.length;
  $('others').open = false;
  $('others').querySelector('summary').textContent = others.length === 1 ? 'Show one more option' : `Show ${others.length} more options`;
  $('others-list').replaceChildren(...others.map((m) => el('li', {},
    el('a', { className: 'open-link', href: m.url, target: '_blank', rel: 'noopener noreferrer', textContent: m.id.split('/').pop(), ariaLabel: `Open ${m.id} on Hugging Face (new tab)` }),
    el('span', { textContent: `by ${m.id.split('/')[0]}` }),
    el('span', { textContent: `Runs on your laptop? ${m.fit.label}${m.fit.needGB ? `, about ${m.fit.needGB} GB` : ''}` }),
    el('span', { textContent: `Licence: ${m.licence.name}` }),
    field ? el('span', { textContent: m.test ? `${testName(field)}: ${m.test.right} of ${m.test.total}` : 'Not tested yet' }) : null)));
}

/* Keeping a comparison */
let shownData = null;
const flash = (b, text) => { b.dataset.label ??= b.textContent; b.textContent = text; clearTimeout(b.timer); b.timer = setTimeout(() => { b.textContent = b.dataset.label; }, 2500); };
async function copyFrom(button, text) {
  try { await navigator.clipboard.writeText(text); flash(button, 'Copied'); } catch { flash(button, 'Your browser blocked copying'); }
}
function asText(data) {
  const lines = [$('results-brief').textContent, ''];
  data.picks.forEach((m, i) => lines.push(`${i + 1}. ${m.id}`, `   Runs on your laptop? ${m.fit.label}${m.fit.needGB ? `, needs about ${m.fit.needGB} GB` : ''}`,
    `   Commercial use: ${COMMERCIAL_USE[m.licence.status] ?? 'Unknown'} (licence: ${m.licence.name})`,
    ...(data.testField ? [`   ${testName(data.testField)}: ${m.test ? `${m.test.right} of ${m.test.total} right` : 'Not tested yet'}`] : []),
    ...(m.test?.speed ? [`   ${speedText(m.test)} on our test computer`] : []),
    ...m.cautions.map((c) => `   Watch out: ${c}`), `   ${m.url}`, ''));
  lines.push([...$('cautions').children].map((li) => `Before you use any of these: ${li.textContent}`).join('\n'), '', `From ModelMatch on ${dateText(new Date().toISOString().slice(0, 10))}. Estimates, not tests on your laptop. Not legal advice.`);
  return lines.join('\n');
}
$('copy-link').onclick = () => copyFrom($('copy-link'), `${location.href.split('#')[0]}${toHash(answers(), $('task').value)}`);
$('copy-text').onclick = () => copyFrom($('copy-text'), asText(shownData));
$('print').onclick = () => window.print();

function drawModel(m, shared, best, field) {
  const [author, name] = m.id.includes('/') ? m.id.split('/') : [null, m.id];
  const { fit, needs, licence } = m;
  const room = !fit.needGB ? 'Size not reported' : fit.availableGB ? `Needs ${fit.needGB} GB${fit.compact && !m.file ? ' at 4-bit' : ''}, you have ${fit.availableGB} GB free` : `Needs about ${fit.needGB} GB`;
  const cautions = m.cautions.filter((c) => !shared.cautions.includes(c));
  const reasons = m.reasons.filter((r) => !shared.reasons.includes(r));
  const more = (title, ...children) => { const b = block(title, ...children); b.classList.add('more'); return b; };
  const toggle = el('button', { type: 'button', className: 'toggle quiet' });
  const article = el('article', { className: `model ${fit.status}` },
    el('header', {}, el('h2', { textContent: name }), author ? el('p', { className: 'author', textContent: `by ${author}` }) : null),
    block('Runs on your laptop?', el('p', { className: 'verdict', textContent: fit.label }),
      fit.needGB && fit.availableGB ? gauge(fit.needGB, fit.availableGB) : null, el('p', { textContent: room }), howTo(name, m)),
    field ? drawTest(name, m.test, field) : null,
    facts([['Commercial use', COMMERCIAL_USE[licence.status]], ['Licence', licence.name === 'Unknown' ? null : licence.name],
      ['Downloads last month', m.facts.downloads === null ? null : compactNumber(m.facts.downloads)]]),
    !best ? block('Made for', el('p', { className: m.made ? 'strong' : 'none', textContent: m.made ?? 'Not stated in its listing' })) : block('Stands out for', best.length ? el('p', { className: 'strong lines', textContent: best.join('\n') }) : el('p', { className: 'none', textContent: 'Nothing over the others' })),
    block('Watch out for', cautions.length ? list(cautions) : el('p', { className: 'none', textContent: 'Nothing specific to this model' })),
    el('footer', {}, el('a', { className: 'open-link', href: m.url, target: '_blank', rel: 'noopener noreferrer', textContent: 'Open on Hugging Face', ariaLabel: `Open ${name} on Hugging Face (new tab)` }), saveButton(m.id, name), toggle),
    more('Laptop estimate', el('p', { textContent: fit.detail })),
    more('Memory needed', facts([['As published', gb(needs.publishedGB)], ...(needs.compactGB ? [[m.file ? `Compressed${m.file.quant ? ` (${m.file.quant})` : ''}` : 'Compressed to 4-bit', gb(needs.compactGB)]] : []),
      ...(m.file ? [['File to download', `${m.file.gb} GB`]] : []),
      ['Size', needs.params ? `${compactNumber(needs.params)} parameters` : null]])),
    more('Licence terms', el('p', { textContent: licence.summary })),
    more('Listing', reasons.length ? list(reasons) : null, facts([['Updated', dateText(m.facts.updated)], ['Languages', languageText(m.facts)]])));
  toggle.onclick = () => setOpen(wide.matches ? [...article.parentElement.children] : [article], !article.classList.contains('open'));
  setOpen([article], false);
  return article;
}
/** Models chosen by hand, side by side. With no goal there is no "all three suit you", so every caution is shown. */
function drawSheet(sheet, picks) {
  // The same questions for everyone, or no test row at all.
  const [field] = picks.every((m) => m.testField === picks[0].testField) ? [picks[0].testField] : [null];
  const best = standouts(picks);
  sheet.style.setProperty('--count', String(picks.length));
  sheet.style.setProperty('--rows', String(field ? 7 : 6));
  sheet.replaceChildren(...picks.map((m, i) => drawModel(m, { reasons: [], cautions: [] }, best[i], field)));
}
function drawResults(data) {
  const n = data.picks.length;
  $('results-title').textContent = COUNT[n];
  $('results-brief').textContent = briefParts(answers(), true).map((p) => (typeof p === 'string' ? p : p[0])).join('');
  $('demo').hidden = !data.demo;
  $('partial').hidden = !data.partial;
  $('results-error').textContent = '';
  const chosen = $('task').value && $('task').value !== detectTask(form.goal.value).task.id;
  $('task').value = data.task.id;
  $('reading-note').textContent = chosen ? 'You chose this task.' : data.task.sure ? 'Read from your goal. Change it if it’s wrong.' : 'We could not tell from your goal, so this is a guess. Please check it.';
  $('sheet').style.setProperty('--count', String(Math.max(n, 1)));
  $('sheet').style.setProperty('--rows', String(data.testField ? 7 : 6));
  searchedText = `Searched ${data.considered} ${data.considered === 1 ? 'model' : 'models'} on Hugging Face. ${data.testField ? `We have tested ${data.tested || 'none'} of them${data.testField === 'general' ? ', on questions from several fields' : ` on ${fieldName(data.testField)} ${{ translation: 'sentences', 'speech-to-text': 'recordings' }[data.task.id] ?? 'questions'}`}.` : 'We have not run our own tests for this task yet.'}`;
  const shared = { reasons: inAll(data.picks, 'reasons'), cautions: inAll(data.picks, 'cautions') };
  const best = standouts(data.picks);
  $('shared').replaceChildren(...(shared.reasons.length ? [el('span', { className: 'strong', textContent: `${n === 3 ? 'All three' : 'Both'}: ` }), shared.reasons.join(' ')] : []));
  $('sheet').replaceChildren(...data.picks.map((m, i) => drawModel(m, shared, best[i], data.testField)));
  shownData = data;
  $('keep').hidden = !n;
  drawOthers(data.others, data.testField);
  $('before').hidden = !n;
  $('cautions').replaceChildren(...[data.caution, data.task.note, ...shared.cautions].map((t) => el('li', { textContent: t })));
  const r = data.removed;
  const removed = [[r.apple, 'that run only on Apple computers'], [r.language, 'that translate other languages or the wrong way'], [r.licence, 'with a non-commercial licence'], [r.hardware, 'too large for your laptop'], [r.budget, 'too large for one rented graphics card']].filter(([c]) => c);
  $('removed').textContent = removed.length ? `Left out ${removed.map(([c, t]) => `${c} ${t}`).join(', ')}.` : '';
  $('empty').hidden = n > 0;
  if (!n) {
    const tips = ['Pick a different task above.'];
    if (r.hardware) tips.push('Allow a small budget and a cloud computer, if your data permits it.');
    if (r.budget) tips.push('Choose a flexible budget.');
    if (r.licence) tips.push('Look again without commercial use, if that is true for you.');
    $('empty').replaceChildren(el('p', { textContent: 'Nothing met all of your limits. You could:' }), list(tips));
  }
}
onInput();
const checker = createChecker({ hub, tests: loadTests, el, drawModel, drawSheet, copyFrom });
createHome({ load: loadResults, start, gauge, el, check: checker.open });

// A link to a search fills in the answers and runs it. The address is then cleaned, so the goal does not linger there.
function openLink() {
  const checked = fromCheckHash(location.hash);
  if (checked) {
    history.replaceState({ view: 'home' }, '', location.pathname + location.search);
    if ($('home').hidden) show('home');
    // The score table above is drawn first, or it would push the answer out of view.
    loadResults('results').then(() => requestAnimationFrame(() => checker.open(checked.model, checked)));
    return;
  }
  const several = fromCompareHash(location.hash);
  if (several) {
    history.replaceState({ view: 'home' }, '', location.pathname + location.search);
    if ($('home').hidden) show('home');
    loadResults('results').then(() => requestAnimationFrame(() => checker.openAll(several)));
    return;
  }
  const shared = fromHash(location.hash, TASKS.map((t) => t.id));
  if (!shared) return;
  history.replaceState({ view: 'home' }, '', location.pathname + location.search);
  for (const [k, v] of Object.entries(shared)) if (k !== 'task') form.elements[k].value = v;
  onInput();
  $('task').value = shared.task ?? '';
  show(1); show(2);
  search();
}
window.addEventListener('hashchange', openLink);
openLink();
