/** The same model repackaged in several formats should take one place, not three. */
export const family = (id) => id.split('/').pop().toLowerCase()
  .replace(/[-_.](gguf|gptq|awq|bnb|mlx|fp8|fp16|int[48]|[2-8]-?bit|q\d\w*|quantized|onnx|dynamic|unsloth|imat|v\d+)(?=[-_.]|$)/g, '');
