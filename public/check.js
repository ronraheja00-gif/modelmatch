// "Check a model": one model by name, plus the short list saved on this device.
import { inspect, isUsable } from './lib/recommend.js';
import { read } from './lib/match.js';
import { parseName } from './lib/names.js';
import { saved } from './saved.js';

const $ = (id) => document.getElementById(id);
const ID = /^[\w.-]+\/[\w.-]+$/;

export function createChecker({ hub, tests, el, drawModel }) {
  let last = 0;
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
      const details = await read(model, hub, await tests);
      if (id !== last) return;
      const data = inspect({ ...model, details }, { ram: $('check-ram').value, gpu: $('check-gpu').value }, await tests);
      show(drawModel(data, { reasons: [], cautions: [] }, null, data.testField));
    } catch (e) {
      if (id !== last) return;
      console.warn('Check failed:', e.message);
      say('Hugging Face could not be reached. Check your connection and try again in a minute.');
    }
  }
  /** Checks a model picked elsewhere on the page and brings the answer into view. */
  function open(id) {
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
  $('check-form').onsubmit = (e) => { e.preventDefault(); check($('check-name').value); };
  for (const id of ['check-ram', 'check-gpu']) $(id).onchange = () => { if (document.querySelector('#check-result .model')) check($('check-name').value); };

  const drawSaved = (ids) => {
    $('saved').hidden = !ids.length;
    $('saved-list').replaceChildren(...ids.map((id) => {
      const remove = el('button', { type: 'button', className: 'quiet', textContent: 'Remove', ariaLabel: `Remove ${id}` });
      remove.onclick = () => { saved.toggle(id); ($('saved-list').querySelector('button') ?? $('check-name')).focus(); };
      return el('li', {}, pick(id), remove);
    }));
  };
  saved.watch(drawSaved);
  return { open };
}
