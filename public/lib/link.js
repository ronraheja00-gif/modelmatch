// A search as a link. The answers sit after the "#", a part of the address that browsers never send to a server.
const CHOICES = { budget: ['free', 'small', 'flexible'], ram: ['8', '16', '24', '32', '64', 'unknown'],
  gpu: ['none', 'apple', 'nvidia-4', 'nvidia-6', 'nvidia-8', 'nvidia-12', 'nvidia-16', 'nvidia-24', 'unknown'],
  privacy: ['device', 'any'], commercial: ['yes', 'no', 'unsure'] };
const TEXT = { field: 80, goal: 300 };

export function toHash(answers, task) {
  const p = new URLSearchParams();
  for (const k of [...Object.keys(TEXT), ...Object.keys(CHOICES)]) p.set(k, answers[k]);
  if (task) p.set('task', task);
  return `#search?${p}`;
}

/** The answers in a link, or null if it is not a complete and valid search. */
export function fromHash(hash, tasks) {
  if (!hash.startsWith('#search?')) return null;
  const p = new URLSearchParams(hash.slice(8));
  const out = {};
  for (const [k, max] of Object.entries(TEXT)) {
    out[k] = (p.get(k) ?? '').trim().slice(0, max);
    if (!out[k]) return null;
  }
  for (const [k, allowed] of Object.entries(CHOICES)) {
    if (!allowed.includes(p.get(k))) return null;
    out[k] = p.get(k);
  }
  if (tasks.includes(p.get('task'))) out.task = p.get('task');
  return out;
}
