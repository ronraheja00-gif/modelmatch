import { recommend, testLeaders } from './recommend.js';
import { ggufFiles } from './files.js';
import { CHAT } from './tasks.js';
import { family } from './names.js';

// Each round can only bring in models not read before. The limit stops a long chain of failures.
const ROUNDS = 8;
// How many of the best models in our own test to look up when the search did not return them.
const LEADERS = 8;
// Runners-up whose size the search did not report may deserve a place, so a few of them are read too.
const RUNNERS_UP = 6;

/**
 * Search, rank, then read the real files of the leading models and rank again with true sizes.
 * A model that turns out too large drops out and the next one is checked in its place.
 */
export async function match(answers, hub, tests = []) {
  const { models, partial } = await hub.search(answers);
  const byId = new Map(models.map((m) => [m.id, m]));
  // A search returns the most downloaded models. A strong model in our test may be missing from it, and deserves the same look.
  const missing = testLeaders(answers, await tests, LEADERS).filter((t) => !byId.has(t.repo) && !byId.has(t.base));
  for (const found of await Promise.allSettled(missing.map((t) => hub.details(t.repo)))) if (found.value?.id) byId.set(found.value.id, found.value);
  let result = recommend(answers, [...byId.values()], await tests);
  let spare = RUNNERS_UP;
  for (let i = 0; i < ROUNDS; i++) {
    const fresh = (list) => list.filter((p) => byId.get(p.id).details === undefined);
    const unsized = fresh(result.others).filter((p) => p.fit.status === 'unknown').slice(0, spare);
    spare -= unsized.length;
    const unread = [...fresh(result.picks), ...unsized];
    if (!unread.length) break;
    await Promise.all(unread.map(async ({ id }) => {
      const m = byId.get(id);
      byId.set(id, { ...m, details: await read(m, hub, await tests) });
    }));
    result = recommend(answers, [...byId.values()], await tests);
  }
  return { ...result, partial };
}

/** File list, library details and, for a model without compressed files, a compressed copy by someone else. Null when unavailable. */
export async function read(m, hub, tests = []) {
  try {
    const d = await hub.details(m.id);
    const details = { siblings: d.siblings ?? [], info: d.transformersInfo ?? null, type: d.config?.model_type ?? null, copy: null };
    const generator = CHAT.includes(m.pipeline_tag);
    if (generator && !ggufFiles(details.siblings).length) {
      // A copy we have tested comes first, so the score shown belongs to the file suggested.
      const tested = tests.find((t) => t.base === m.id);
      const copy = tested ? { id: tested.repo } : (await hub.copies(m.id)).find((c) => family(c.id) === family(m.id) && !c.gated);
      details.copy = copy ? { id: copy.id, siblings: (await hub.details(copy.id)).siblings ?? [] } : false;
    }
    return details;
  } catch { return null; } // Estimates still stand without it.
}
