// The short list of models, kept in this browser only.
const KEY = 'modelmatch-saved';
const watchers = [];

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string' && /^[\w.-]+\/[\w.-]+$/.test(x)).slice(0, 50) : [];
  } catch { return []; }
}
let ids = load();
const tell = () => watchers.forEach((w) => w(ids));

export const saved = {
  list: () => ids,
  has: (id) => ids.includes(id),
  toggle(id) {
    ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-50);
    try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* Private windows may refuse. The list then lasts until the page closes. */ }
    tell();
  },
  /** Calls back now and after every change, including changes made in another tab. */
  watch(fn) { watchers.push(fn); fn(ids); },
};
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { ids = load(); tell(); } });
