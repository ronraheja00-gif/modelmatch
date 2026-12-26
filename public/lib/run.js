import { CHAT } from './tasks.js';

// Ways to run a model, from Hugging Face's own guides:
// huggingface.co/docs/hub/ollama, /docs/hub/gguf-llamacpp, /docs/hub/lmstudio, /docs/transformers/main_classes/pipelines
const PIPELINES = new Set(['any-to-any', 'audio-classification', 'automatic-speech-recognition', 'image-classification', 'image-segmentation', 'image-text-to-text',
  'object-detection', 'text-classification', 'text-generation', 'text-to-audio', 'text-to-speech', 'token-classification', 'zero-shot-classification', 'zero-shot-image-classification', 'zero-shot-object-detection']);

// What to write after loading a model with pipeline(), for each kind of task, and what else must be installed.
// .github/workflows/check-commands.yml runs every one of these on a small real model.
const WITH_PICTURES = { packages: 'torchvision pillow', needs: 'Put your picture in the same folder as this file.' };
const WITH_SOUND = { needs: 'You also need ffmpeg. Put your recording in the same folder as this file.' };
const SAVES_SOUND = { packages: 'soundfile', code: 'sound = model("Your text")\nsoundfile.write("sound.wav", sound["audio"].squeeze(), sound["sampling_rate"])', first: 'import soundfile\n' };
const LABELS = 'candidate_labels=["first label", "second label"]';
const EXAMPLES = {
  'automatic-speech-recognition': { ...WITH_SOUND, code: 'print(model("recording.mp3")["text"])' },
  'audio-classification': { ...WITH_SOUND, code: 'print(model("recording.mp3"))' },
  'text-classification': { code: 'print(model("Your text"))' },
  'token-classification': { code: 'print(model("Your text"))' },
  'zero-shot-classification': { code: `print(model("Your text", ${LABELS}))` },
  'image-classification': { ...WITH_PICTURES, code: 'print(model("photo.jpg"))' },
  'image-segmentation': { ...WITH_PICTURES, code: 'print(model("photo.jpg"))' },
  'object-detection': { ...WITH_PICTURES, code: 'print(model("photo.jpg"))' },
  'zero-shot-image-classification': { ...WITH_PICTURES, code: `print(model("photo.jpg", ${LABELS}))` },
  'zero-shot-object-detection': { ...WITH_PICTURES, code: 'print(model("photo.jpg", candidate_labels=["person", "car"]))' },
  'text-to-speech': SAVES_SOUND,
  'text-to-audio': SAVES_SOUND,
  'text-generation': { code: 'print(model([{"role": "user", "content": "Your question"}])[0]["generated_text"][-1]["content"])' },
};

/** Commands for one model. An empty list means its own page is the only reliable guide. `goal` says if it must see pictures, and the language it will hear. */
export function waysToRun(m, file, goal = {}) {
  const ways = [];
  const repo = file?.repo ?? m.id;
  if (file?.common && CHAT.includes(m.pipeline_tag)) {
    // Repositories with folders or several models per size need the exact file, which these short names cannot give.
    const plain = !file.name.includes('/');
    if (plain) {
      ways.push({ name: 'Ollama', about: `Open the Ollama app, then run this in a terminal.${goal.sees ? ' To ask about a picture, write the path of its file in your question.' : ''}`, install: 'https://ollama.com/download', code: `ollama run hf.co/${repo}:${file.quant}` });
    }
    ways.push({ name: 'LM Studio', about: `An app with a chat window. Open its model search, paste this link, and choose ${file.quant}.${goal.sees ? ' Then add your picture to the chat.' : ''}`, install: 'https://lmstudio.ai/download', code: `https://huggingface.co/${repo}` });
    if (plain) {
      ways.push({ name: 'llama.cpp', about: `Run this in a terminal${goal.sees ? ', in the folder of your picture' : ''}.`, install: 'https://github.com/ggml-org/llama.cpp', code: `llama cli -hf ${repo}:${file.quant}${goal.sees ? ' --image photo.jpg' : ''}` });
    }
    return ways;
  }
  if (file) return ways;
  const custom = (m.tags ?? []).includes('custom_code') || m.info?.custom_class;
  if (m.library_name === 'sentence-transformers' && !custom) {
    ways.push({ name: 'Python', about: 'Install with: pip install sentence-transformers', code: `from sentence_transformers import SentenceTransformer\n\nmodel = SentenceTransformer("${m.id}")\nprint(model.encode(["Your text"]))` });
  } else if (m.library_name === 'transformers' && m.info?.auto_model && !custom && PIPELINES.has(m.pipeline_tag)) {
    const example = EXAMPLES[m.pipeline_tag] ?? {};
    // Whisper guesses the language from the first seconds, so it is better told.
    const spoken = m.details?.type === 'whisper' && !/\.en$/.test(m.id) && goal.language ? `, generate_kwargs={"language": "${goal.language.toLowerCase()}"}` : '';
    ways.push({ name: 'Python', about: [`Install with: pip install ${['transformers torch', example.packages].filter(Boolean).join(' ')}`, example.needs].filter(Boolean).join('\n'),
      code: `${example.first ?? ''}from transformers import pipeline\n\nmodel = pipeline("${m.pipeline_tag}", model="${m.id}")${example.code ? `\n${example.code.replace('mp3")', `mp3"${spoken})`)}` : ''}` });
  }
  // One translation direction per model, so nothing needs choosing. The others need language codes that differ from model to model.
  if (m.pipeline_tag === 'translation' && !custom && m.details?.type === 'marian' && !/-mul-/.test(m.id) && m.details.siblings.some((f) => f.rfilename === 'model.safetensors')) {
    ways.push({ name: 'Python', about: 'Install with: pip install transformers torch sentencepiece sacremoses', code: `from transformers import AutoModelForSeq2SeqLM, AutoTokenizer\n\nname = "${m.id}"\ntokenizer = AutoTokenizer.from_pretrained(name)\nmodel = AutoModelForSeq2SeqLM.from_pretrained(name)\nwords = tokenizer("Your text", return_tensors="pt")\nprint(tokenizer.decode(model.generate(**words)[0], skip_special_tokens=True))` });
  }
  return ways;
}
