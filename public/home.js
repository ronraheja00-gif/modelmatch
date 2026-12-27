// The landing page. Scores and replies come from evals/results.json, never from this file.
import { effort } from './lib/speed.js';
import { PROFILES } from './lib/profiles.js';
import { modelNeeds, estimateFit, laptopMemory } from './lib/hardware.js';
import { QUESTIONS } from './evals/questions.js';
import { thinking } from './lights.js';
import { createTerrain } from './terrain.js';

const $ = (id) => document.getElementById(id);
const nameOf = (repo) => repo.split('/')[1].replace(/-GGUF$/i, '').replace(/-Instruct$/i, '');
const right = (list) => list.filter((a) => a.correct).length;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Copied from a real search on the date shown on the page. Test scores are looked up.
const EXAMPLE = [
  { repo: 'Qwen/Qwen3-4B-GGUF', fit: 'Likely, compressed', need: 3, licence: 'Apache 2.0', downloads: '1.6M' },
  { repo: 'ornith-ai/Ornith-1.5-9B-GGUF', fit: 'Slowly, compressed', need: 6.9, licence: 'MIT', downloads: '5.7M' },
  { repo: 'XHToken/Spark-X2.6-4B-GGUF', fit: 'Slowly, compressed', need: 4.3, licence: 'Apache 2.0', downloads: '1.1M' },
];
const ROOM = 12;
const SIZES = [['1 billion', 1e9], ['4 billion', 4e9], ['8 billion', 8e9], ['14 billion', 14e9], ['32 billion', 32e9], ['70 billion', 70e9]];

/** A group of buttons where one is always chosen. */
function choices(box, options, el, onPick) {
  const buttons = options.map(([label, value]) => {
    const b = el('button', { type: 'button', textContent: label });
    b.onclick = () => { buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); onPick(value); };
    return b;
  });
  box.replaceChildren(...buttons);
  return buttons;
}

export function createHome({ load, start, gauge, el, check }) {
  document.querySelectorAll('[data-start]').forEach((b) => { b.onclick = () => start(); });
  $('quick').onsubmit = (e) => { e.preventDefault(); start({ field: $('quick-field').value.trim() }); };
  $('big-lights').append(thinking('Searching models'));
  $('field-list').append(...PROFILES.map((p) => el('div', {}, el('h3', { textContent: p.label }),
    el('ul', {}, ...p.examples.map((goal) => {
      const b = el('button', { type: 'button', textContent: goal, ariaLabel: `${p.label}: ${goal}` });
      b.onclick = () => start({ field: p.label, goal });
      return el('li', {}, b);
    })))));
  choices($('memory'), [8, 16, 32, 64].map((n) => [`${n} GB`, n]), el, (ram) => {
    $('fits').replaceChildren(el('dl', {}, ...SIZES.flatMap(([label, params]) => {
      const fit = estimateFit(modelNeeds({ gguf: { total: params } }, true), { ram: String(ram), gpu: 'none' });
      return [el('dt', { textContent: `${label} parameters` }), el('dd', { className: fit.status, textContent: fit.label })];
    })));
  })[1].click();
  const terrain = createTerrain($('terrain-home'));
  new IntersectionObserver(([e]) => terrain.progress(e.intersectionRatio), { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }).observe($('terrain-home').parentElement);
  turnHead();
  // Over the robot the menu needs no backing.
  new IntersectionObserver(([e]) => document.querySelector('.bar').classList.toggle('clear', e.intersectionRatio > 0.85), { threshold: [0.85] }).observe($('top'));
  // The landing page shows written answers only.
  load('results').then((list) => showTests(list.filter((t) => t.fields.law), { gauge, el, check, load }));
}

function showTests(tests, { gauge, el, check, load }) {
  const marks = (answers) => {
    const box = el('span', { className: 'marks' }, ...answers.map((a) => el('i', { className: a.correct ? 'used' : 'free' })));
    box.setAttribute('aria-hidden', 'true');
    return box;
  };
  $('screen').append(...EXAMPLE.map((m) => {
    const law = tests.find((t) => t.repo === m.repo)?.fields.law;
    return el('article', {}, el('h3', { textContent: m.repo.split('/')[1] }), el('p', { className: 'author', textContent: `by ${m.repo.split('/')[0]}` }),
      el('h4', { textContent: 'Runs on your laptop?' }), el('p', { className: 'verdict', textContent: m.fit }), gauge(m.need, ROOM),
      el('p', { textContent: `Needs ${m.need} GB, you have ${ROOM} GB free` }),
      ...(law ? [el('h4', { textContent: 'Our law test' }), el('p', { className: 'verdict', textContent: `${right(law)} of ${law.length} right` }), marks(law)] : []),
      el('dl', {}, el('dt', { textContent: 'Commercial use' }), el('dd', { textContent: 'Allowed' }), el('dt', { textContent: 'Licence' }), el('dd', { textContent: m.licence }),
        el('dt', { textContent: 'Downloads last month' }), el('dd', { textContent: m.downloads })));
  }));
  // Without results there is nothing true to show, so these sections stay out.
  for (const s of [$('belt').closest('section'), $('results-table'), $('reply').closest('.row')]) s.hidden = !tests.length;
  if (!tests.length) return;

  // The second copy only makes the belt loop.
  const names = () => tests.map((t) => el('li', { textContent: nameOf(t.repo) }));
  const copy = names();
  copy.forEach((n) => n.setAttribute('aria-hidden', 'true'));
  $('belt').append(...names(), ...copy);

  // A field appears once every model has been asked its questions.
  const fields = Object.keys(QUESTIONS).filter((f) => tests.every((t) => t.fields[f]));
  const label = (id) => PROFILES.find((p) => p.id === id)?.label ?? id[0].toUpperCase() + id.slice(1);
  drawScores({ writing: { tests, fields: [['All fields', null], ...fields.map((f) => [label(f), f])] }, marks, gauge, el, check, load });

  // Questions the models disagreed on say the most. Alternate between fields.
  const split = fields.map((f) => QUESTIONS[f].map((q) => ({ f, q, n: tests.filter((t) => t.fields[f].find((a) => a.id === q.id)?.correct).length }))
    .filter(({ n }) => n > 0 && n < tests.length).sort((a, b) => Math.abs(a.n - tests.length / 2) - Math.abs(b.n - tests.length / 2)));
  const shown = [0, 1, 2].flatMap((i) => split.map((s) => s[i])).filter(Boolean);
  let at = Math.max(0, shown.findIndex((s) => s.q.id === 'conflict'));
  const draw = () => {
    const { f, q, n } = shown[at];
    const said = tests.map((t) => ({ name: nameOf(t.repo), a: t.fields[f].find((x) => x.id === q.id) }));
    const pick = [said.find((s) => s.a.correct), ...said.filter((s) => !s.a.correct).slice(0, 2)].filter(Boolean);
    $('reply').replaceChildren(el('p', { className: 'which', textContent: `${label(f)}: ${q.skill.toLowerCase()}` }), el('p', { className: 'question', textContent: q.ask }),
      el('ul', {}, ...pick.map(({ name, a }) => el('li', { className: a.correct ? 'right' : 'wrong' }, el('span', { className: 'who', textContent: name }),
        el('span', { className: 'said', textContent: a.reply || 'No answer' }), el('span', { className: 'mark', textContent: a.correct ? 'Correct' : 'Wrong' })))),
      el('p', { className: 'tally', textContent: `${n} of ${tests.length} models got this right.` }));
    for (const part of $('reply').querySelectorAll('.question, .said')) if (/[\u0900-\u097F]/.test(part.textContent)) part.lang = f === 'marathi' ? 'mr' : 'hi';
  };
  $('next-question').onclick = () => { at = (at + 1) % shown.length; draw(); };
  draw();
}

// The other tests, each in its own file, with the names to show for its parts.
const KINDS = [['Writing', 'writing'], ['Search', 'search', [['English', 'search'], ['Hindi', 'hindi search'], ['Marathi', 'marathi search']]], ['Sorting text', 'sorting', [['Customer messages', 'sorting'], ['Good or bad reviews', 'sentiment']]],
  ['Translation', 'translation', [['English to Hindi', 'english to hindi'], ['Hindi to English', 'hindi to english'], ['English to Marathi', 'english to marathi'], ['Marathi to English', 'marathi to english']]],
  ['Speech to text', 'speech', [['English', 'speech'], ['Hindi', 'hindi speech'], ['Marathi', 'marathi speech']]], ['Reading aloud', 'reading', [['English', 'reading'], ['Hindi', 'hindi reading'], ['Marathi', 'marathi reading']]], ['Pictures', 'pictures', [['All pictures', 'pictures']]], ['Sorting photos', 'photos', [['All photos', 'photos']]], ['Finding names', 'names', [['English', 'names'], ['Hindi', 'hindi names'], ['Marathi', 'marathi names']]], ['Forecasting', 'forecast', [['All series', 'forecast']]]];
const FIRST = 8;

/** The score table. Tests other than writing are loaded when someone picks them. */
function drawScores({ writing, marks, gauge, el, check, load }) {
  let all = false;
  let asked = 0;
  let kind = null;
  let redraw = () => {};
  $('score-ram').onchange = () => { all = false; redraw(); };
  const draw = async (tests, fields, field) => {
    redraw = () => draw(tests, fields, field);
    const mine = asked;
    const ram = $('score-ram').value;
    const needs = ram ? (await load('sizes'))[kind === 'writing' ? 'results' : kind] ?? {} : {};
    if (mine !== asked || ram !== $('score-ram').value) return;
    const fits = ({ repo }) => !ram || needs[repo] <= laptopMemory({ ram, gpu: 'none' }).usableRam;
    const answersOf = (t) => (field ? t.fields[field] : fields.flatMap(([, f]) => (f ? t.fields[f] : [])));
    const rows = tests.filter((t) => (!field || t.fields[field]) && fits(t)).map((t) => ({ repo: t.repo, answers: answersOf(t), long: t.long?.[field], work: effort(t.speed) ?? Infinity }))
      // Equal scores: the one that keeps up with a long recording first, then the faster one.
      .sort((a, b) => right(b.answers) - right(a.answers) || (b.long?.right ?? 0) - (a.long?.right ?? 0) || (a.work === b.work ? 0 : a.work - b.work) || a.repo.localeCompare(b.repo));
    // Two makers can use one name, so then the maker is shown too.
    const makerOf = (repo) => (rows.filter((r) => nameOf(r.repo) === nameOf(repo)).length > 1 ? `by ${repo.split('/')[0]}` : '');
    $('score-list').replaceChildren(...rows.slice(0, all ? rows.length : FIRST).map(({ repo, answers, long }) => {
      const name = el('button', { type: 'button', className: 'who', textContent: nameOf(repo), ariaLabel: `Check ${nameOf(repo)} ${makerOf(repo)}`.trim() });
      name.onclick = () => check(repo, ram ? { ram, gpu: 'none' } : {}, field);
      const bar = field ? marks(answers) : gauge(right(answers), answers.length);
      const named = el('div', { className: 'named' }, name, makerOf(repo) ? el('span', { className: 'need', textContent: makerOf(repo) }) : null, long ? el('span', { className: 'need', textContent: `${long.right} of ${long.total} in one long recording` }) : null, ram ? el('span', { className: 'need', textContent: `Needs about ${needs[repo]} GB of memory` }) : null);
      return el('li', {}, named, bar, el('span', { className: 'score', textContent: `${right(answers)} of ${answers.length}` }));
    }));
    if (!rows.length) $('score-list').replaceChildren(el('li', { className: 'none', textContent: 'None of the models in this test fit that laptop.' }));
    $('score-all').hidden = all || rows.length <= FIRST;
    $('score-all').textContent = `Show all ${rows.length} models`;
    $('score-all').onclick = () => { all = true; draw(tests, fields, field); $('score-list').children[FIRST].querySelector('button').focus(); };
  };
  choices($('score-kinds'), KINDS.map(([label, ...kind]) => [label, kind]), el, async ([file, parts]) => {
    const mine = ++asked;
    all = false;
    kind = file;
    const tests = file === 'writing' ? writing.tests : await load(file);
    // Another kind may have been picked while this one loaded.
    if (mine !== asked) return;
    const fields = parts ?? writing.fields;
    $('score-fields').hidden = fields.length < 2 || !tests.length;
    if (!tests.length) { $('score-all').hidden = true; $('score-list').replaceChildren(el('li', { className: 'none', textContent: 'These scores could not be loaded. Check your connection and pick the test again.' })); return; }
    choices($('score-fields'), fields, el, (field) => draw(tests, fields, field))[0].click();
  })[0].click();
}

/** Keeps the glow on the eyes as the head turns. The numbers match the camera in art/render.py. */
function moveEyes(degrees) {
  const angle = (degrees * Math.PI) / 180;
  [...$('eyes').children].forEach((eye, i) => { eye.style.left = `${50 + ((i ? 0.374 : -0.374) * Math.cos(angle) + 1.09 * Math.sin(angle)) * 26.5}%`; });
}

/** The robot looks towards the pointer. Thirteen pictures, one for each angle, are loaded only where that can happen. */
function turnHead() {
  const FRAMES = 13; const FRONT = 6;
  if (still.matches || navigator.connection?.saveData || !matchMedia('(hover: hover) and (min-width: 860px)').matches) return;
  const canvas = $('robot-turn');
  const ctx = canvas.getContext('2d');
  const pictures = Array.from({ length: FRAMES }, (_, i) => Object.assign(new Image(), { src: `robot/${i}.webp` }));
  let at = FRONT; let target = FRONT; let drawn = -1; let frame = 0; let last = 0;
  const step = (time) => {
    const dt = Math.min(0.05, (time - (last || time)) / 1000); last = time;
    at += (target - at) * (1 - Math.exp(-dt * 5));
    const i = Math.round(at);
    if (i !== drawn) { ctx.drawImage(pictures[i], 0, 0, canvas.width, canvas.height); drawn = i; moveEyes((i - FRONT) * 2.5); }
    frame = Math.abs(target - at) > 0.05 ? requestAnimationFrame(step) : 0;
    if (!frame) last = 0;
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(step); };
  Promise.all(pictures.map((p) => p.decode())).then(() => {
    canvas.classList.add('ready');
    wake();
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || $('home').hidden || scrollY > innerHeight) return;
      target = (e.clientX / innerWidth) * (FRAMES - 1);
      wake();
    }, { passive: true });
  }).catch(() => {}); // The still picture stays.
}
