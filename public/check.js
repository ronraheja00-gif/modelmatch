// "Check a model": one model by name, plus the short list saved on this device.
import { toCheckHash } from './lib/link.js';
import { inspect, isUsable } from './lib/recommend.js';
import { read } from './lib/match.js';
import { parseName } from './lib/names.js';
import { saved } from './saved.js';

const $ = (id) => document.getElementById(id);
const ID = /^[\w.-]+\/[\w.-]+$/;

const MOST = 3;

export function createChecker({ hub, tests, el, drawModel, drawSheet, copyFrom }) {
  let last = 0;
  let lastCompare = 0;
  // The test someone was looking at when they picked a model from the score table.
  let field = null;
  for (const id of ['ram', 'gpu']) {
    $(`check-${id}`).append(...[...$(id).options].filter((o) => o.value).map((o) => el('option', { value: o.value, textContent: o.textContent })));
  }
  $('check-ram').value = '16';
  const show = (...nodes) => $('check-result').replaceChildren(...nodes);
  const say = (textContent) => show(el('p', { className: 'none', textContent }));

  async function check(text) {
    const id = ++last;
    const name = parseName(text);
    $('check-error').textContent = '';
    if (!name) { $('check-error').textContent = 'Enter a model’s name or link.'; $('check-name').focus(); return; }
    say('Looking on Hugging Face');
    try {
      let model = null;
      if (ID.test(name)) model = await hub.details(name).catch((e) => { if ([401, 403, 404].includes(e.status)) return null; throw e; });
      if (id !== last) return;
      if (!model) {
        const word = name.split('/').pop();
        const found = (await hub.find(word)).filter(isUsable);
        if (id !== last) return;
        const exact = found.filter((m) => m.id.split('/')[1].toLowerCase() === word.toLowerCase());
        if (exact.length === 1 && !name.includes('/')) return check(exact[0].id);
        if (!found.length) return say(`No public model on Hugging Face matches “${name}”. Check the spelling, or paste a link to its page.`);
        return show(el('p', { textContent: 'Which one do you mean?' }), el('ul', { className: 'matches' }, ...found.slice(0, 6).map((m) => el('li', {}, pick(m.id)))));
      }
      const details = await read(model, hub, await tests());
      if (id !== last) return;
      const data = inspect({ ...model, details }, { ram: $('check-ram').value, gpu: $('check-gpu').value }, await tests(), field);
      const copy = el('button', { type: 'button', className: 'light', textContent: 'Copy a link to this check' });
      copy.onclick = () => copyFrom(copy, `${location.href.split('#')[0]}${toCheckHash({ model: model.id, ram: $('check-ram').value, gpu: $('check-gpu').value })}`);
      show(drawModel(data, { reasons: [], cautions: [] }, null, data.testField), copy);
    } catch (e) {
      if (id !== last) return;
      console.warn('Check failed:', e.message);
      say('Hugging Face could not be reached. Check your connection and try again in a minute.');
    }
  }
  /** Checks a model picked elsewhere on the page and brings the answer into view. */
  function open(id, laptop = {}, test = null) {
    field = test;
    for (const k of ['ram', 'gpu']) if (laptop[k]) $(`check-${k}`).value = laptop[k];
    $('check-name').value = id;
    check(id);
    $('check-result').focus({ preventScroll: true });
    $('check').scrollIntoView();
  }
  function pick(id) {
    const b = el('button', { type: 'button', textContent: id });
    b.onclick = () => {
      $('check-name').value = id;
      check(id);
      $('check-result').focus({ preventScroll: true });
      $('check-result').scrollIntoView({ block: 'nearest' });
    };
    return b;
  }
  $('check-form').onsubmit = (e) => { e.preventDefault(); field = null; check($('check-name').value); };
  for (const id of ['check-ram', 'check-gpu']) $(id).onchange = () => { if (document.querySelector('#check-result .model')) check($('check-name').value); };

  /** The newest saved models side by side, for the laptop chosen above. */
  async function compare() {
    const id = ++lastCompare;
    const ids = saved.list().slice(-MOST);
    const box = $('compared');
    box.hidden = false;
    box.replaceChildren(el('p', { className: 'none', textContent: 'Looking on Hugging Face' }));
    const found = await Promise.all(ids.map(async (name) => {
      try {
        const model = await hub.details(name);
        return inspect({ ...model, details: await read(model, hub, await tests()) }, { ram: $('check-ram').value, gpu: $('check-gpu').value }, await tests());
      } catch (e) { console.warn('Compare failed:', name, e.message); return null; }
    }));
    if (id !== lastCompare) return;
    const good = found.filter(Boolean);
    const lost = ids.filter((_, i) => !found[i]);
    const sheet = el('div', { className: 'sheet' });
    if (good.length) drawSheet(sheet, good);
    box.replaceChildren(...(lost.length ? [el('p', { className: 'none', textContent: `Could not read ${lost.join(' and ')}. It may have been removed, or Hugging Face may be busy.` })] : []), sheet);
    box.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'nearest' });
  }
  $('compare').onclick = compare;

  const drawSaved = (ids) => {
    $('saved').hidden = !ids.length;
    $('compare').hidden = ids.length < 2;
    $('compare').textContent = ids.length > MOST ? `Compare the last ${MOST} side by side` : 'Compare side by side';
    if (ids.length < 2) { lastCompare++; $('compared').hidden = true; }
    $('saved-list').replaceChildren(...ids.map((id) => {
      const remove = el('button', { type: 'button', className: 'quiet', textContent: 'Remove', ariaLabel: `Remove ${id}` });
      remove.onclick = () => { saved.toggle(id); ($('saved-list').querySelector('button') ?? $('check-name')).focus(); };
      return el('li', {}, pick(id), remove);
    }));
  };
  saved.watch(drawSaved);
  return { open };
}
