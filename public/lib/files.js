// Reads a model's real file list, so sizes are facts rather than estimates.
const GB = 1e9;
const QUANT = /(?:^|[-_.])((?:UD[-_])?(?:(?:IQ|TQ|Q)\d(?:_[A-Z0-9]+)*|BF16|F16|F32))(?=\.gguf$|-\d{5}-of-\d{5}\.gguf$|[-_.])/gi;
const COMMON = /^(UD[-_])?(IQ[1-4]_(XXS|XS|S|M|NL)|Q[2-6]_K(_(S|M|L|XL))?|Q[458]_[01]|TQ[12]_0|BF16|F16|F32)$/i;
// Helpers that sit beside a model in the same repository.
const HELPER = /mmproj|imatrix|draft|(^|[-_/])(mtp|dflash|eagle)|(^|[-_/])(vae|text[-_]?encoder|clip|t5xxl|umt5)/i;
// Q4_K_M is the usual balance of size and quality. After it, prefer more quality, then less.
const PREFERRED = ['Q4_K_M', 'UD-Q4_K_XL', 'UD-Q4_K_M', 'Q4_K_S', 'IQ4_XS', 'IQ4_NL', 'Q4_K', 'Q4_0', 'Q4_1', 'Q5_K_M', 'Q5_K_S', 'Q5_0', 'Q5_1', 'Q6_K', 'Q8_0', 'IQ3_M', 'Q3_K_M', 'Q3_K_S', 'Q2_K', 'BF16', 'F16', 'F32'];
const rank = (q) => { const i = PREFERRED.indexOf(q.toUpperCase().replace('UD_', 'UD-')); return i < 0 ? PREFERRED.length : i; };

const sized = (siblings) => (Array.isArray(siblings) ? siblings : []).filter((f) => typeof f?.rfilename === 'string' && f.size > 0);

/** Whole model files in the GGUF format, smallest first. Files split into parts are added together. */
export function ggufFiles(siblings) {
  const files = new Map();
  for (const { rfilename, size } of sized(siblings)) {
    if (!/\.gguf$/i.test(rfilename) || HELPER.test(rfilename)) continue;
    // Some repositories hold the same file both whole and in parts, so the two are kept apart.
    const key = rfilename.replace(/-\d{5}(-of-\d{5}\.gguf$)/i, '$1');
    const quant = [...rfilename.split('/').pop().matchAll(QUANT)].pop()?.[1] ?? null;
    const f = files.get(key) ?? { name: rfilename, quant, common: COMMON.test(quant ?? ''), bytes: 0 };
    f.bytes += size;
    files.set(key, f);
  }
  return [...files.values()].map(({ bytes, ...f }) => ({ ...f, gb: bytes / GB })).sort((a, b) => a.gb - b.gb);
}

/** True when a repository holds several different models or parts, so one file's size says little about the whole. */
export const inParts = (files) => new Set(files.map((f) => f.name.split('/').pop().replace(/-\d{5}-of-\d{5}(?=\.gguf$)/i, '').replace(QUANT, '').toLowerCase())).size > 1;

/** The file to suggest: the best balance that fits the roomiest place, or the smallest one. */
export function chooseFile(files, rooms, overhead) {
  if (!files.length) return null;
  // Squeezing a model below 3 bits costs a lot of quality, so those files count only when there is nothing else.
  const known = files.filter((f) => f.common);
  const sound = known.filter((f) => !/^(UD[-_])?[IT]?Q[12]_/i.test(f.quant));
  const pool = sound.length ? sound : known.length ? known : files;
  for (const room of rooms.filter(Boolean)) {
    const fits = pool.filter((f) => f.gb * overhead <= room);
    if (fits.length) return fits.sort((a, b) => rank(a.quant ?? '') - rank(b.quant ?? '') || a.gb - b.gb)[0];
  }
  return rooms.some(Boolean) ? pool[0] : [...pool].sort((a, b) => rank(a.quant ?? '') - rank(b.quant ?? ''))[0];
}

/** Size in GB of the separate part that lets a compressed model see pictures. Zero when there is none. */
export function eyesGB(siblings) {
  const eyes = sized(siblings).filter((f) => /mmproj[^/]*\.gguf$/i.test(f.rfilename));
  return ((eyes.find((f) => /[-_.]b?f16[-_.]/i.test(f.rfilename)) ?? eyes.sort((a, b) => a.size - b.size)[0])?.size ?? 0) / GB;
}

/** True when the weights come only in PyTorch's older file type, which its newest versions sometimes refuse to open. */
export const onlyOldFiles = (siblings) => {
  const names = (Array.isArray(siblings) ? siblings : []).map((f) => String(f?.rfilename));
  return names.some((n) => /^pytorch_model.*\.bin$/.test(n)) && !names.some((n) => /\.(safetensors|gguf|onnx)$/.test(n));
};

/** Size of the original weights in GB, or null when the files do not make it clear. */
export function weightsGB(siblings) {
  // A lone diffusion part next to other checkpoints is only one piece of the whole.
  const names = sized(siblings).map((f) => f.rfilename);
  if (names.some((n) => /^diffusion_pytorch_model/.test(n)) && names.some((n) => /\.ckpt$/.test(n))) return null;
  const sum = (re) => sized(siblings).filter((f) => re.test(f.rfilename)).reduce((s, f) => s + f.size, 0) / GB;
  // Two voices whose parts are stored side by side, all of them loaded together.
  if (names.includes('onnx/vector_estimator.onnx')) return sum(/^onnx\/[\w-]+\.onnx$/);
  if (names.includes('t3_cfg.safetensors')) return sum(/^(t3_cfg|s3gen|ve)\.safetensors$/);
  // One file in PyTorch's own format, with nothing else beside it, is the whole model.
  const only = (re) => (names.filter((n) => re.test(n)).length === 1 && !names.some((n) => /\.(safetensors|bin|ckpt|pt|onnx|gguf)$/.test(n) && !/^voices\//.test(n)) ? sum(re) : 0);
  return sum(/^(model|diffusion_pytorch_model)(-\d+-of-\d+)?\.safetensors$/) || sum(/^(pytorch_model|diffusion_pytorch_model)(-\d+-of-\d+)?\.bin$/) || sum(/^model\.bin$/) || sum(/^(segmentation|embedding)\/pytorch_model\.bin$/) || only(/^[^/]+\.pth$/) || null;
}
