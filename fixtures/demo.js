// Invented models for `npm run demo` and the browser test. None of these exist on Hugging Face.
// The demo server sends this file in place of public/lib/source.js, so the import is relative to that folder.
import { TASKS } from './tasks.js';

const make = (tag) => {
  const m = (name, params, licence, extra = {}) => ({
    id: `demo-models/${name}`, pipeline_tag: tag, downloads: tag === 'text-generation' ? 421000 : 420000, lastModified: '2026-03-14T00:00:00.000Z',
    tags: ['conversational', 'en', ...(licence ? [`license:${licence}`] : [])], cardData: { license: licence, language: ['en'] },
    ...(params ? { safetensors: { parameters: { BF16: params }, total: params } } : {}), ...extra });
  return [
    m(`sample-${tag}-small`, 1.2e9, 'apache-2.0'),
    m(`sample-${tag}-medium`, 7.5e9, 'llama3.1', { downloads: 98000, gated: 'manual' }),
    m(`sample-${tag}-unsized`, null, 'mit', { downloads: 51000, lastModified: undefined }),
    m(`sample-${tag}-research`, 3e9, 'cc-by-nc-4.0'),
    m(`sample-${tag}-huge`, 120e9, 'mit'),
  ];
};
const ALL = [...new Set(TASKS.flatMap((t) => t.tags))].flatMap(make);
// The small sample has a compressed copy, the unsized one lists its files, and the rest fail to load.
const files = { small: [{ rfilename: 'model.safetensors', size: 2.4e9 }], copy: [{ rfilename: 'sample-Q4_K_M.gguf', size: 0.8e9 }, { rfilename: 'sample-Q8_0.gguf', size: 1.3e9 }], unsized: [{ rfilename: 'weights.data', size: 1e9 }] };
export const hub = {
  search: async () => ({ models: ALL, partial: false }),
  details: async (id) => {
    const siblings = files[id.split('-').pop().toLowerCase()] ?? (id.endsWith('GGUF') ? files.copy : null);
    const model = ALL.find((m) => m.id === id);
    if (!siblings) throw Object.assign(new Error('No details in the demo'), { status: model ? 500 : 404 });
    return { ...model, siblings };
  },
  find: async (text) => ALL.filter((m) => m.id.includes(text)).slice(0, 6),
  copies: async (id) => (id.endsWith('small') ? [{ id: `demo-copies/${id.split('/')[1]}-GGUF` }] : []),
};
export const demo = true;
