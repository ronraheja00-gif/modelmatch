import { laptopMemory } from './memory.js';
import { chooseFile, companions, eyesGB, ggufFiles, inParts, weightsGB } from './files.js';
export { laptopMemory };

const BYTES = { F64: 8, I64: 8, U64: 8, F32: 4, I32: 4, U32: 4, F16: 2, BF16: 2, I16: 2, U16: 2, I8: 1, U8: 1, BOOL: 1,
  F8_E4M3: 1, F8_E5M2: 1, F4: 0.5, I4: 0.5, U4: 0.5 };
const OVERHEAD = 1.2;
const GB = 1e9;
// Above this size, replies are slow without a graphics card.
const QUICK_GB = 3;
const round = (n) => (n < 1 ? Math.max(0.1, Math.round(n * 10) / 10) : n < 10 ? Math.round(n * 10) / 10 : Math.round(n));
const positive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Memory needed to run a model. Fields are null when Hugging Face does not report enough. */
export function modelNeeds(model, isGenerator, hardware = {}) {
  const listed = listedNeeds(model, isGenerator);
  const { details } = model;
  if (!details) return listed;
  // The real files are known, so use them in place of estimates.
  const { usableRam, usableGpu } = laptopMemory(hardware);
  const weights = weightsGB(details.siblings);
  // Our steps for other kinds of model load the original weights, so compressed files beside them do not count.
  const own = !isGenerator && weights && model.library_name ? [] : ggufFiles(details.siblings);
  // One complete set of weights settles the size, whatever else sits beside it.
  if (!isGenerator && inParts(own)) return { params: null, publishedGB: weights ? weights * OVERHEAD : null, compactGB: null, noCopy: false, parts: !weights, file: null };
  // Seeing pictures needs a second file in memory beside the model.
  const compressed = own.length || ggufFiles(details.copy?.siblings).length;
  // Uncompressed ones list all their parts in model_index.json.
  const whole = details.siblings.some((f) => /^(model_index\.json|models_t5\S*\.pth)$|(^|\/)text_encoders\/[^/]+\.safetensors$/.test(f.rfilename));
  const others = compressed || !whole ? companions(model, Boolean(compressed)) : null;
  // So do the text and picture parts of a model that draws.
  const eyes = hardware.sees ? eyesGB(own.length ? details.siblings : details.copy?.siblings) : (others ?? []).reduce((sum, p) => sum + p.gb, 0) * OVERHEAD;
  const room = (n) => (n ? Math.max(0.1, n - eyes) : n);
  const file = chooseFile(own.length ? own : ggufFiles(details.copy?.siblings), [room(usableGpu), room(usableRam)], OVERHEAD);
  return { params: listed.params,
    publishedGB: own.length ? null : weights ? weights * OVERHEAD + (others && !compressed ? eyes : 0) : listed.publishedGB,
    compactGB: file ? file.gb * OVERHEAD + eyes : details.copy === false ? null : listed.compactGB,
    noCopy: details.copy === false, others,
    file: file ? { repo: own.length ? model.id : details.copy.id, name: file.name, quant: file.quant, common: file.common, gb: round(file.gb) } : null };
}

function listedNeeds(model, isGenerator) {
  const tags = model.tags ?? [];
  const isGguf = tags.includes('gguf') || positive(model.gguf?.total);
  if (isGguf) {
    const total = positive(model.gguf?.total) ? model.gguf.total : null;
    // Some listings report only a small helper file. A name that claims far more shows the count is not the whole model.
    const claimed = Number(/(?:^|[-_])(\d+(?:\.\d+)?)b(?:[-_.]|$)/i.exec(model.id?.split('/').pop() ?? '')?.[1]) * 1e9;
    const params = total && claimed > total * 2 ? null : total;
    return { params, publishedGB: null, compactGB: params ? (params * 0.5 * OVERHEAD) / GB : null };
  }
  const byType = Object.entries(model.safetensors?.parameters ?? {}).filter(([, n]) => positive(n));
  const total = positive(model.safetensors?.total) ? model.safetensors.total : byType.reduce((s, [, n]) => s + n, 0);
  if (!total) return { params: null, publishedGB: null, compactGB: null };
  const known = byType.length > 0 && byType.every(([t]) => t in BYTES);
  const publishedGB = known ? (byType.reduce((s, [t, n]) => s + n * BYTES[t], 0) * OVERHEAD) / GB : null;
  // Already-compressed files store packed numbers, so their counts are not parameter counts.
  const quantised = tags.some((t) => /^(gptq|awq|bitsandbytes|[2-8]-bit|fp8|compressed-tensors|exl[23])$/.test(t)) ||
    /[-_](gptq|awq|bnb|[2-8]-?bit|int[48]|fp8)\b/i.test(model.id ?? '');
  return { params: quantised ? null : total, publishedGB, compactGB: isGenerator && !quantised ? (total * 0.5 * OVERHEAD) / GB : null };
}

/** True for models packed in Apple's own formats, which run on no other computer. */
export const appleOnly = (m) => /(^|[-_/])(mlx|coreml)([-_/]|$)/i.test(m.id) ||
  (['mlx', 'coreml'].some((t) => m.tags?.includes(t)) && !['transformers', 'gguf', 'onnx', 'pytorch'].some((t) => m.tags.includes(t)));

export function estimateFit(needs, hardware) {
  const { usableRam, usableGpu } = laptopMemory(hardware);
  const base = { needGB: null, availableGB: null, where: null, compact: false };
  if (needs.appleOnly && hardware.gpu && !['apple', 'unknown'].includes(hardware.gpu)) return { ...base, status: 'no', label: 'No', detail: 'It is packed for Apple computers only.' };
  const smallest = Math.min(needs.publishedGB ?? Infinity, needs.compactGB ?? Infinity);
  if (smallest === Infinity) {
    return { ...base, status: 'unknown', label: 'Unknown', detail: needs.parts ? 'It comes as several files that work together, so its full size is unclear.' : 'Hugging Face does not report enough about this model’s size to estimate.' };
  }
  const bestKnown = Math.max(usableRam ?? 0, usableGpu ?? 0);
  const compactWhen = needs.file ? ` using ${needs.file.quant ? `the ${needs.file.quant}` : 'its compressed'} file` : ' if a 4-bit version is available';
  const result = (status, label, needGB, availableGB, where, compact, detail) =>
    ({ status, label, needGB: round(needGB), availableGB: availableGB ? round(availableGB) : null, where, compact, detail });
  const isCompact = (n) => n === needs.compactGB && n !== needs.publishedGB;

  const options = [needs.publishedGB, needs.compactGB].filter((n) => n !== null);
  for (const need of options) {
    if (usableGpu && need <= usableGpu) {
      const c = isCompact(need);
      return result(c ? 'compact' : 'yes', c ? 'Likely, compressed' : 'Likely yes', need, usableGpu, 'gpu', c,
        c ? `It should fit in graphics memory${compactWhen}. Quality can drop a little.` : 'It should fit in graphics memory at its published size.');
    }
  }
  // Without a suitable GPU the processor does the work. Large models still run, only slowly,
  // so a compressed copy comes first when the published size would be slow.
  const byProcessor = needs.publishedGB > QUICK_GB ? [...options].sort((a, b) => a - b) : options;
  for (const need of byProcessor) {
    if (usableRam && need <= usableRam) {
      const c = isCompact(need);
      const slow = need > QUICK_GB;
      return result(slow ? 'slow' : c ? 'compact' : 'yes', slow ? (c ? 'Slowly, compressed' : 'Slowly') : c ? 'Likely, compressed' : 'Likely yes',
        need, usableRam, 'ram', c,
        `It should fit in main memory${c ? compactWhen : ''}.${slow ? ' Expect slow responses without a suitable graphics chip.' : ''}`);
    }
  }
  if (!usableRam) {
    return result('unknown', 'Unknown', smallest, null, null, isCompact(smallest), 'Tell us your laptop’s memory to get an estimate.');
  }
  return result('no', 'Unlikely', smallest, bestKnown, usableGpu > usableRam ? 'gpu' : 'ram', isCompact(smallest), 'It needs more memory than your laptop can spare.');
}
