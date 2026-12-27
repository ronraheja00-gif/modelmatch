import { readBrief } from './recommend.js';

const BASE = 'https://huggingface.co/api/models';
const FIELDS = ['cardData', 'disabled', 'downloads', 'gated', 'gguf', 'lastModified', 'library_name', 'pipeline_tag', 'private', 'safetensors', 'tags'];
const TTL = 10 * 60 * 1000;
const MAX_CACHE = 200;

/** Search terms only. The goal text never leaves the browser: a subject or language from it is sent as a word from our own list. */
export function buildQueries(answers) {
  const { taskInfo, profile, language, subjects, pair } = readBrief(answers);
  const queries = [];
  for (const pipeline_tag of taskInfo.tags) {
    queries.push({ pipeline_tag, limit: '60' });
    for (const s of subjects) queries.push({ pipeline_tag, search: s.search, limit: '20' });
    for (const search of profile.terms.slice(0, subjects.length ? 1 : 2)) queries.push({ pipeline_tag, search, limit: '15' });
    if (language) queries.push({ pipeline_tag, filter: language.code, limit: '20' });
    if (pair) queries.push({ pipeline_tag, search: `${pair.from}-${pair.to}`, limit: '10' });
  }
  if (taskInfo.also) queries.push({ pipeline_tag: taskInfo.also.tag, filter: taskInfo.also.filter, limit: '40' });
  return queries;
}

export class HubError extends Error {}

export function createHub({ fetchImpl = fetch, timeout = 12000, now = Date.now } = {}) {
  const cache = new Map();

  function run(query) {
    const params = new URLSearchParams({ ...query, sort: 'downloads', direction: '-1' });
    for (const f of FIELDS) params.append('expand[]', f);
    return list(`${BASE}?${params}`);
  }
  async function list(url) {
    const data = await get(url);
    if (!Array.isArray(data)) throw new HubError('Hugging Face sent an unexpected reply');
    return data;
  }
  async function get(url) {
    const hit = cache.get(url);
    if (hit && now() - hit.at < TTL) return hit.data;
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeout), headers: { accept: 'application/json' } });
    if (!res.ok) throw Object.assign(new HubError(`Hugging Face replied with status ${res.status}`), { status: res.status });
    const data = await res.json();
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(url, { at: now(), data });
    return data;
  }

  return {
    /** One model with its file sizes. */
    details: (id) => get(`${BASE}/${id}?blobs=true`),
    /** Models whose names contain the text, most downloaded first. */
    find: (text) => list(`${BASE}?${new URLSearchParams([['search', text], ['sort', 'downloads'], ['direction', '-1'], ['limit', '12']])}`),
    /** Compressed copies of a model, most downloaded first. */
    copies: (id) => list(`${BASE}?${new URLSearchParams([['filter', `base_model:quantized:${id}`], ['filter', 'gguf'], ['sort', 'downloads'], ['direction', '-1'], ['limit', '10']])}`),
    async search(answers) {
      const settled = await Promise.allSettled(buildQueries(answers).map(run));
      const ok = settled.filter((s) => s.status === 'fulfilled');
      if (!ok.length) throw new HubError(settled[0].reason?.message ?? 'Search failed');
      return { models: ok.flatMap((s) => s.value).filter((m) => m && typeof m === 'object'), partial: ok.length < settled.length };
    },
  };
}
