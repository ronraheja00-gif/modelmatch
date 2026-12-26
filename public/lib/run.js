import { CHAT } from './tasks.js';

// Ways to run a model, from Hugging Face's own guides:
// huggingface.co/docs/hub/ollama, /docs/hub/gguf-llamacpp, /docs/hub/lmstudio, /docs/transformers/main_classes/pipelines
const PIPELINES = new Set(['any-to-any', 'audio-classification', 'automatic-speech-recognition', 'image-classification', 'image-segmentation', 'image-text-to-text',
  'object-detection', 'text-classification', 'text-generation', 'text-to-audio', 'text-to-speech', 'token-classification', 'zero-shot-classification', 'zero-shot-image-classification', 'zero-shot-object-detection']);

/** Commands for one model. An empty list means its own page is the only reliable guide. */
export function waysToRun(m, file) {
  const ways = [];
  const repo = file?.repo ?? m.id;
  if (file?.common && CHAT.includes(m.pipeline_tag)) {
    // Repositories with folders or several models per size need the exact file, which these short names cannot give.
    const plain = !file.name.includes('/');
    if (plain) {
      ways.push({ name: 'Ollama', about: 'Open the Ollama app, then run this in a terminal.', install: 'https://ollama.com/download', code: `ollama run hf.co/${repo}:${file.quant}` });
    }
    ways.push({ name: 'LM Studio', about: `An app with a chat window. Open its model search, paste this link, and choose ${file.quant}.`, install: 'https://lmstudio.ai/download', code: `https://huggingface.co/${repo}` });
    if (plain) {
      ways.push({ name: 'llama.cpp', about: 'Run this in a terminal.', install: 'https://github.com/ggml-org/llama.cpp', code: `llama cli -hf ${repo}:${file.quant}` });
    }
    return ways;
  }
  if (file) return ways;
  const custom = (m.tags ?? []).includes('custom_code') || m.info?.custom_class;
  if (m.library_name === 'sentence-transformers' && !custom) {
    ways.push({ name: 'Python', about: 'Install with: pip install sentence-transformers', code: `from sentence_transformers import SentenceTransformer\n\nmodel = SentenceTransformer("${m.id}")\nprint(model.encode(["Your text"]))` });
  } else if (m.library_name === 'transformers' && m.info?.auto_model && !custom && PIPELINES.has(m.pipeline_tag)) {
    ways.push({ name: 'Python', about: 'Install with: pip install transformers torch', code: `from transformers import pipeline\n\nmodel = pipeline("${m.pipeline_tag}", model="${m.id}")` });
  }
  // One translation direction per model, so nothing needs choosing. The others need language codes that differ from model to model.
  if (m.pipeline_tag === 'translation' && !custom && m.details?.type === 'marian' && !/-mul-/.test(m.id) && m.details.siblings.some((f) => f.rfilename === 'model.safetensors')) {
    ways.push({ name: 'Python', about: 'Install with: pip install transformers torch sentencepiece sacremoses', code: `from transformers import AutoModelForSeq2SeqLM, AutoTokenizer\n\nname = "${m.id}"\ntokenizer = AutoTokenizer.from_pretrained(name)\nmodel = AutoModelForSeq2SeqLM.from_pretrained(name)\nwords = tokenizer("Your text", return_tensors="pt")\nprint(tokenizer.decode(model.generate(**words)[0], skip_special_tokens=True))` });
  }
  return ways;
}
