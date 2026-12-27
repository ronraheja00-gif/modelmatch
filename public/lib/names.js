/** The same model repackaged in several formats should take one place, not three. */
export const family = (id) => id.split('/').pop().toLowerCase()
  .replace(/[-_.](hf|gguf|gptq|awq|bnb|mlx|fp8|fp16|int[48]|[2-8]-?bit|q\d\w*|quantized|onnx|dynamic|unsloth|imat|v\d+)(?=[-_.]|$)/g, '');

/** Reads "org/name" out of a name or a Hugging Face link, or returns the text as it is. */
export function parseName(text) {
  const path = text.trim().replace(/^(https?:\/\/)?(www\.)?(huggingface\.co|hf\.co)\//i, '').replace(/[?#].*$/, '');
  return path.split('/').slice(0, 2).filter(Boolean).join('/').replace(/:[\w.-]+$/, '');
}

/** Several names typed together, such as "a/b vs c/d" or one per comma. Repeats count once. */
export const parseNames = (text) => [...new Set(text.split(/[,;\n]|\s(?:vs\.?|or|and|ya|या)\s/i).map(parseName).filter(Boolean))];
