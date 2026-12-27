import { companions } from './files.js';
import { CHAT } from './tasks.js';

// Ways to run a model, from Hugging Face's own guides:
// huggingface.co/docs/hub/ollama, /docs/hub/gguf-llamacpp, /docs/hub/lmstudio, /docs/transformers/main_classes/pipelines
const PIPELINES = new Set(['any-to-any', 'audio-classification', 'automatic-speech-recognition', 'depth-estimation', 'image-classification', 'image-segmentation', 'image-text-to-text', 'mask-generation',
  'object-detection', 'text-classification', 'text-generation', 'text-to-audio', 'text-to-speech', 'token-classification', 'zero-shot-classification', 'zero-shot-image-classification', 'zero-shot-object-detection']);

// What to write after loading a model with pipeline(), for each kind of task, and what else must be installed.
// .github/workflows/check-commands.yml runs every one of these on a small real model.
const WITH_PICTURES = { packages: 'torchvision pillow', needs: 'Your picture goes in that folder too.' };
const WITH_SOUND = { needs: 'Your recording goes in that folder too. You also need the free program ffmpeg.' };
const SAVES_SOUND = { packages: 'soundfile', code: 'sound = model("Your text")\nsoundfile.write("sound.wav", sound["audio"].squeeze(), sound["sampling_rate"])', first: 'import soundfile\n' };
const LABELS = 'candidate_labels=["first label", "second label"]';
const EXAMPLES = {
  'automatic-speech-recognition': { ...WITH_SOUND, code: 'print(model("recording.mp3")["text"])' },
  'audio-classification': { ...WITH_SOUND, code: 'print(model("recording.mp3"))' },
  'text-classification': { code: 'print(model("Your text"))' },
  'token-classification': { code: 'for found in model("Your text", aggregation_strategy="first"):\n    print(found["entity_group"], found["word"])' },
  'zero-shot-classification': { code: `print(model("Your text", ${LABELS}))` },
  'image-classification': { ...WITH_PICTURES, code: 'print(model("photo.jpg"))' },
  'image-segmentation': { needs: `${WITH_PICTURES.needs} Each part is saved as a black and white picture.`, packages: `${WITH_PICTURES.packages} scipy`, code: 'for number, part in enumerate(model("photo.jpg")):\n    print(number, part["label"])\n    part["mask"].save(f"part-{number}.png")' },
  'mask-generation': { ...WITH_PICTURES, needs: `${WITH_PICTURES.needs} Each part is saved as a black and white picture. It does not name them.`, first: 'import numpy\nfrom PIL import Image\n', code: 'for number, mask in enumerate(model("photo.jpg")["masks"]):\n    Image.fromarray(numpy.asarray(mask)).save(f"part-{number}.png")' },
  'depth-estimation': { ...WITH_PICTURES, needs: `${WITH_PICTURES.needs} It saves a picture where the shade shows how far away things are.`, code: 'model("photo.jpg")["depth"].save("depth.png")' },
  'object-detection': { ...WITH_PICTURES, code: 'print(model("photo.jpg"))' },
  'zero-shot-image-classification': { ...WITH_PICTURES, code: `print(model("photo.jpg", ${LABELS}))` },
  'zero-shot-object-detection': { ...WITH_PICTURES, code: 'print(model("photo.jpg", candidate_labels=["person", "car"]))' },
  'image-text-to-text': { ...WITH_PICTURES, code: 'question = [{"role": "user", "content": [{"type": "image", "path": "photo.jpg"}, {"type": "text", "text": "Your question"}]}]\nprint(model(text=question, max_new_tokens=500, return_full_text=False)[0]["generated_text"])' },
  'text-to-speech': SAVES_SOUND,
  'text-to-audio': SAVES_SOUND,
  'text-generation': { code: 'print(model([{"role": "user", "content": "Your question"}])[0]["generated_text"][-1]["content"])' },
};

// Small libraries made for one family of models. The steps follow the examples on the models' own pages.
const TABLES = 'Put two tables in that folder: past.csv, with a column called answer, and new.csv, with the same columns but no answer.';
const READS = 'It saves a sound file called speech.wav.';
const FAMILIES = {
  open_clip: (id) => ({ setup: 'pip install open_clip_torch transformers pillow', about: `${WITH_PICTURES.needs} The labels are your groups. Use your own words. It prints how well each one fits, from 0 to 1.`,
    code: `import open_clip, torch\nfrom PIL import Image\n\nname = "hf-hub:${id}"\nlabels = ["a shoe", "a shirt", "a bag"]\nmodel, prepare = open_clip.create_model_from_pretrained(name)\nmodel.eval()\nwords = open_clip.get_tokenizer(name)([f"This is a photo of {label}." for label in labels], context_length=model.context_length)\nwith torch.no_grad():\n    picture = model.encode_image(prepare(Image.open("photo.jpg").convert("RGB")).unsqueeze(0), normalize=True)\n    fits = (model.logit_scale.exp() * picture @ model.encode_text(words, normalize=True).T).softmax(dim=-1)\nfor label, fit in zip(labels, fits[0].tolist()):\n    print(label, round(fit, 2))` }),
  ben2: (id) => ({ setup: 'pip install "git+https://github.com/PramaLLC/BEN2.git" pillow opencv-python einops', about: `${WITH_PICTURES.needs} It saves the subject without its background. You also need the free program git.`,
    code: `from ben2 import BEN_Base\nfrom PIL import Image\n\nmodel = BEN_Base.from_pretrained("${id}").eval()\nmodel.inference(Image.open("photo.jpg")).save("cut-out.png")` }),
  tabstar: () => ({ setup: 'pip install tabstar "pandas<3"', about: `${TABLES} It learns from the first and prints an answer for each line of the second.`,
    code: 'import pandas\nfrom tabstar.tabstar_model import TabSTARClassifier\n\npast = pandas.read_csv("past.csv")\nanswer = past.pop("answer")\nmodel = TabSTARClassifier()\nmodel.fit(past, answer)\nprint(model.predict(pandas.read_csv("new.csv")))' }),
  kokoro: (id, m, { code }) => { const hindi = code === 'hi'; return { setup: 'pip install kokoro soundfile "torch<2.16"', about: `${READS} Its library needs Python 3.10, 3.11 or 3.12, not a newer one. Its page lists more voices.`,
    code: `import numpy, soundfile\nfrom kokoro import KPipeline\n\nmodel = KPipeline(lang_code="${hindi ? 'h' : 'a'}", repo_id="${id}")\nparts = [sound for _, _, sound in model("Your text", voice="${hindi ? 'hf_alpha' : 'af_heart'}")]\nsoundfile.write("speech.wav", numpy.concatenate(parts), 24000)` }; },
  // Measured on 27 December 2026: faster-whisper 1.2.1 stops with an error beside av 19, which pip installs by default.
  'faster-whisper': (id, m, { code, toEnglish }) => ({ setup: 'pip install faster-whisper "av<19"', about: 'Your recording goes in that folder too.',
    code: `from faster_whisper import WhisperModel\n\nmodel = WhisperModel("${id}", device="cpu", compute_type="int8")\nparts, about = model.transcribe("recording.mp3"${code ? `, language="${code}"` : ''}${toEnglish && /^Systran\/faster-whisper-(?!.*turbo)/.test(id) ? ', task="translate"' : ''})\nfor part in parts:\n    print(part.text)` }),
  chatterbox: (id, m, { code }) => (id === 'ResembleAI/chatterbox' ? { setup: 'pip install chatterbox-tts soundfile "setuptools<81"', about: READS,
    code: `import soundfile\nfrom chatterbox.mtl_tts import ChatterboxMultilingualTTS\n\nmodel = ChatterboxMultilingualTTS.from_pretrained(device="cpu")\nsound = model.generate("Your text", language_id="${code ?? 'en'}")\nsoundfile.write("speech.wav", sound.squeeze().numpy(), model.sr)` } : null),
  voxcpm: (id) => ({ // Tried on 27 December 2026: voxcpm 2.0.3 and kokoro 0.9.4 stop with an error beside PyTorch 2.16, and chatterbox-tts 0.1.7 without an older setuptools.
    setup: 'pip install voxcpm soundfile "torch<2.16" "torchaudio<2.16"', about: `${READS} It is slow without a graphics card.`,
    code: `import soundfile\nfrom voxcpm import VoxCPM\n\nmodel = VoxCPM.from_pretrained("${id}", load_denoiser=False)\nsound = model.generate(text="Your text")\nsoundfile.write("speech.wav", sound, model.tts_model.sample_rate)` }),
  zonos3: (id, m, { code }) => (id === 'Zyphra/ZONOS3-Mini' ? { setup: 'pip install git+https://github.com/huggingface/transformers zyphra-textnorm torch torchaudio soundfile', about: `${READS} You also need the free program git.`,
    code: `from transformers import AutoProcessor, Zonos3MiniForConditionalGeneration\n\nname = "${id}"\nprocessor = AutoProcessor.from_pretrained(name)\nmodel = Zonos3MiniForConditionalGeneration.from_pretrained(name)\ntext = [{"role": "user", "content": [{"type": "text", "text": "Your text"}]}]\nready = processor.apply_chat_template(text, tokenize=True, return_dict=True, processor_kwargs={"language": "${code ?? 'en'}"})\nmade = model.generate(**ready, return_dict_in_generate=True)\nprocessor.save_audio(processor.decode(made.audio_sequences, made.sequences), "speech.wav")` } : null),
  supertonic: (id, m, { code }) => (id === 'Supertone/supertonic-3' ? { setup: 'pip install supertonic', about: `${READS} It has ten voices, M1 to M5 and F1 to F5.`,
    code: `from supertonic import TTS\n\nmodel = TTS(auto_download=True)\nsound, seconds = model.synthesize(text="Your text", voice_style=model.get_voice_style(voice_name="F1"), lang="${code ?? 'en'}")\nmodel.save_audio(sound, "speech.wav")` } : null),
  'qwen-tts': (id) => ({ setup: 'pip install qwen-tts soundfile', about: `${READS} Its page lists more voices and languages.`,
    code: `import soundfile\nfrom qwen_tts import Qwen3TTSModel\n\nmodel = Qwen3TTSModel.from_pretrained("${id}", device_map="cpu")\nsounds, rate = model.generate_custom_voice(text="Your text", language="English", speaker="Ryan")\nsoundfile.write("speech.wav", sounds[0], rate)` }),
  // Only the version 2.5 weights work with this code. The settings are the ones on its page.
  timesfm: (id) => (/timesfm-2\.5\S*pytorch$/.test(id) ? { setup: 'pip install "timesfm[torch]"', about: 'Replace the numbers with your own, oldest first. It prints the next three.',
    code: `import numpy, timesfm\n\nmodel = timesfm.TimesFM_2p5_200M_torch.from_pretrained("${id}", torch_compile=False)\nmodel.compile(timesfm.ForecastConfig(max_context=1024, max_horizon=256, normalize_inputs=True, use_continuous_quantile_head=True, force_flip_invariance=True, infer_is_positive=True, fix_quantile_crossing=True))\npast = numpy.array([12.0, 15.0, 14.0, 18.0, 17.0, 21.0, 20.0, 24.0])\nlikely, ranges = model.forecast(horizon=3, inputs=[past])\nprint(likely[0])` } : null),
  'pyannote-audio': (id, m) => ({ // The length of an MP3 is often stated wrongly, and then this tool stops with an error.
    setup: 'pip install pyannote.audio', about: `Your recording goes in that folder too, as a WAV file. You also need the free program ffmpeg. To turn an MP3 into a WAV file, type ffmpeg -i recording.mp3 recording.wav in the terminal. It prints who speaks when, in seconds.${m.gated ? ' After you accept the terms on its page, type hf auth login in the terminal and paste an access token from your Hugging Face settings.' : ''}`,
    code: `from pyannote.audio import Pipeline\n\nmodel = Pipeline.from_pretrained("${id}")\nfor turn, speaker in model("recording.wav").speaker_diarization:\n    print(round(turn.start, 1), round(turn.end, 1), speaker)` }),
  'chronos-forecasting': (id) => ({ setup: 'pip install chronos-forecasting', about: 'Replace the numbers with your own, oldest first. It prints the next three.',
    code: `from chronos import BaseChronosPipeline\nimport torch\n\nmodel = BaseChronosPipeline.from_pretrained("${id}")\npast = [torch.tensor([12.0, 15.0, 14.0, 18.0, 17.0, 21.0, 20.0, 24.0])]\nranges, likely = model.predict_quantiles(past, prediction_length=3)\nprint(likely[0])` }),
  // The GLiNER-X models also need language files fetched by hand, so their own page is the guide.
  gliner: (id) => (/gliner-x-/.test(id) ? null : { setup: 'pip install gliner protobuf', about: 'The labels are what to look for. Use your own words.',
    code: `from gliner import GLiNER\n\nmodel = GLiNER.from_pretrained("${id}")\nfound = model.predict_entities("Priya paid 500 rupees in Pune", ["person", "price", "city"])\nfor item in found:\n    print(item["label"], item["text"])` }),
  gliner2: (id) => ({ setup: 'pip install "gliner2[local]" protobuf sentencepiece', about: 'The labels are what to look for. Use your own words.',
    code: `from gliner2 import GLiNER2\n\nmodel = GLiNER2.from_pretrained("${id}")\nprint(model.extract_entities("Priya paid 500 rupees in Pune", ["person", "price", "city"]))` }),
};
// Kinds of model that pipeline() cannot run yet, or not with these few lines. The steps follow the models' own pages.
const TYPES = {
  got_ocr2: (id) => ({ setup: 'pip install transformers torch torchvision pillow', about: `${WITH_PICTURES.needs} It prints the text in the picture.`,
    code: `from transformers import AutoModelForImageTextToText, AutoProcessor\n\nname = "${id}"\nprocessor = AutoProcessor.from_pretrained(name)\nmodel = AutoModelForImageTextToText.from_pretrained(name)\npicture = processor("photo.jpg", return_tensors="pt").to(model.device, model.dtype)\nfound = model.generate(**picture, do_sample=False, tokenizer=processor.tokenizer, stop_strings="<|im_end|>", max_new_tokens=4096)\nprint(processor.decode(found[0, picture["input_ids"].shape[1]:], skip_special_tokens=True))` }),
  gradium_phonon_tts: (id) => ({ setup: 'pip install ptts', about: 'Easton is one of its voices.',
    code: `import ptts\n\nmodel = ptts.TTS("hf://${id}", lang="en", quant="q8")\nmodel.save("speech.wav", "Your text", voice="Easton")` }),
};
TYPES.clipseg = (id) => ({ setup: 'pip install transformers torch torchvision pillow', about: `${WITH_PICTURES.needs} Say what to outline in your own words. White parts of the saved picture match best.`,
  code: `from PIL import Image\nfrom transformers import CLIPSegForImageSegmentation, CLIPSegProcessor\n\nname = "${id}"\nprocessor = CLIPSegProcessor.from_pretrained(name)\nmodel = CLIPSegForImageSegmentation.from_pretrained(name)\nwords = processor(text=["a cup"], images=[Image.open("photo.jpg").convert("RGB")], return_tensors="pt")\nfound = model(**words).logits.sigmoid().squeeze()\nImage.fromarray((found * 255).byte().numpy()).save("outline.png")` });
TYPES.clap = (id) => ({ setup: 'pip install transformers torch', about: `${WITH_SOUND.needs} The labels are the sounds to listen for. Use your own words.`,
  code: `from transformers import pipeline\n\nmodel = pipeline("zero-shot-audio-classification", model="${id}")\nprint(model("recording.mp3", candidate_labels=["a dog barking", "a person speaking"]))` });
// These turn a photo into numbers. Close numbers mean similar photos.
TYPES.vit = TYPES.dinov2 = TYPES.dinov3_vit = (id, m) => (m.pipeline_tag !== 'image-feature-extraction' ? null : { setup: 'pip install transformers torch torchvision pillow', about: 'Put two photos in that folder. It prints how alike they are: 1 means the same, near 0 means unrelated.',
  code: `from transformers import pipeline\nimport torch\n\nmodel = pipeline("image-feature-extraction", model="${id}")\nfirst, second = [torch.tensor(model(name)[0][0]) for name in ["first.jpg", "second.jpg"]]\nprint(torch.cosine_similarity(first, second, dim=0).item())` });
TYPES['vision-encoder-decoder'] = (id, m) => (!/\/trocr-/.test(id) || !m.details.siblings.some((f) => /^(pre)?processor_config\.json$/.test(f.rfilename)) ? null : { setup: 'pip install transformers torch torchvision pillow sentencepiece protobuf', about: `${WITH_PICTURES.needs} It reads one line of text, so cut the photo to a single line first.`,
  code: `from PIL import Image\nfrom transformers import TrOCRProcessor, VisionEncoderDecoderModel\n\nname = "${id}"\nprocessor = TrOCRProcessor.from_pretrained(name)\nmodel = VisionEncoderDecoderModel.from_pretrained(name)\npicture = processor(Image.open("photo.jpg").convert("RGB"), return_tensors="pt").pixel_values\nprint(processor.batch_decode(model.generate(picture, max_new_tokens=100), skip_special_tokens=True)[0])` });
// Models that sort things need a last layer that names the groups. Hugging Face lists the ones without it, or with their own, under another name, and pipeline() then fails or guesses.
const LABELLERS = new Set(['text-classification', 'token-classification', 'audio-classification', 'image-classification', 'zero-shot-classification']);
// Models for pictures and sound need a file that says how to prepare them. Without it, pipeline() stops with an error.
const prepared = (m) => !/image|object|mask|depth|audio-c|speech-r/.test(m.pipeline_tag) || !m.details?.siblings?.length || m.details.siblings.some((f) => /^(pre)?processor_config\.json$/.test(f.rfilename));
// Speech makers that work with pipeline(). The rest need a voice or settings of their own.
const SPEAKS = new Set(['vits', 'bark', 'musicgen']);
// Their listings leave the library out, but the pages name it.
const LIBRARY = (m) => (m.id === 'alana89/TabSTAR' ? 'tabstar' : m.id === 'hexgrad/Kokoro-82M' ? 'kokoro' : /^Qwen\/Qwen3-TTS-\S*-CustomVoice$/.test(m.id) ? 'qwen-tts' : /(^|[/-])faster-(distil-)?whisper-/.test(m.id) && m.details?.siblings?.some((f) => f.rfilename === 'model.bin') ? 'faster-whisper' : m.library_name);
const FAMILY_TASKS = { open_clip: 'zero-shot-image-classification', ben2: 'image-segmentation', tabstar: 'tabular-classification', 'faster-whisper': 'automatic-speech-recognition', kokoro: 'text-to-speech', chatterbox: 'text-to-speech', voxcpm: 'text-to-speech', zonos3: 'text-to-speech', supertonic: 'text-to-speech', 'qwen-tts': 'text-to-speech', timesfm: 'time-series-forecasting', 'pyannote-audio': 'automatic-speech-recognition', 'chronos-forecasting': 'time-series-forecasting', gliner: 'token-classification', gliner2: 'token-classification' };

/** Commands for one model. An empty list means its own page is the only reliable guide. `goal` says if it must see pictures, the language it will hear, and the language code to translate to. */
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
  // Models that draw, in the compressed format. Only the ones whose settings we know: the fast versions, which need few steps and no guidance.
  const steps = /flux[-_.]?2[-_.]klein[-_.]4b/i.test(m.id) ? 4 : /z[-_]?image[-_]turbo/i.test(m.id) ? 8 : /flux[-_.]?1[-_.]schnell/i.test(m.id) ? 4 : null;
  const parts = steps && file?.repo === m.id && m.pipeline_tag === 'text-to-image' ? companions(m) : null;
  if (parts?.length) {
    const all = [{ option: 'diffusion-model', repo, name: file.name }, ...parts];
    ways.push({ name: 'stable-diffusion.cpp', install: 'https://github.com/leejet/stable-diffusion.cpp/releases', setup: 'pip install huggingface_hub',
      about: 'Pick the file for your computer on its releases page and unpack it in an empty folder. Then run these lines in a terminal in that folder. On Windows, write .\\sd-cli in place of ./sd-cli. Without a graphics card, one picture takes minutes.',
      code: [...all.map((p) => `hf download ${p.repo} ${p.name} --local-dir .`), `./sd-cli ${all.map((p) => `--${p.option} ${p.name}`).join(' ')} --cfg-scale 1 --steps ${steps} -W 512 -H 512 -o picture.png -p "Your picture in words"`].join('\n') });
  }
  if (file) return ways;
  const custom = (m.tags ?? []).includes('custom_code') || m.info?.custom_class;
  if (m.details?.type === 'qwen3_asr' && !custom) {
    // The usual pipeline() stops with an error for these. This follows the models' own page, with room for longer recordings.
    const known = goal.code && [m.cardData?.language].flat().includes(goal.code);
    ways.push({ name: 'Python', setup: 'pip install transformers torch librosa', about: WITH_SOUND.needs,
      code: `from transformers import AutoModelForMultimodalLM, AutoProcessor\n\nname = "${m.id}"\nprocessor = AutoProcessor.from_pretrained(name)\nmodel = AutoModelForMultimodalLM.from_pretrained(name)\nsound = processor.apply_transcription_request(audio="recording.mp3"${known ? `, language="${goal.language}"` : ''}).to(model.device, model.dtype)\nfound = model.generate(**sound, max_new_tokens=4096)[:, sound["input_ids"].shape[1]:]\nprint(processor.decode(found, return_format="transcription_only")[0])` });
  } else if (!custom && TYPES[m.details?.type]?.(m.id, m)) {
    ways.push({ name: 'Python', ...TYPES[m.details.type](m.id, m) });
  } else if (m.library_name === 'sentence-transformers' && !custom && m.info?.auto_model === 'AutoModelForSequenceClassification' && m.pipeline_tag === 'text-ranking') {
    ways.push({ name: 'Python', setup: 'pip install sentence-transformers', code: `from sentence_transformers import CrossEncoder\n\nmodel = CrossEncoder("${m.id}")\nprint(model.rank("Your question", ["First passage", "Second passage"], return_documents=True))` });
  } else if (m.library_name === 'sentence-transformers' && !custom && m.info?.auto_model !== 'AutoModelForSequenceClassification') {
    ways.push({ name: 'Python', setup: 'pip install sentence-transformers', code: `from sentence_transformers import SentenceTransformer\n\nmodel = SentenceTransformer("${m.id}")\nprint(model.encode(["Your text"]))` });
  } else if (m.info?.auto_model && !custom && PIPELINES.has(m.pipeline_tag) && prepared(m) && !(LABELLERS.has(m.pipeline_tag) && !/^AutoModelFor/.test(m.info.auto_model)) && !(['text-to-speech', 'text-to-audio'].includes(m.pipeline_tag) && !SPEAKS.has(m.details?.type))
    && (m.library_name === 'transformers' || (m.library_name === 'sentence-transformers' && m.pipeline_tag === 'zero-shot-classification'))) {
    // Models of the SAM family are sometimes listed for segmentation, but run only as mask generators.
    const kind = m.info.pipeline_tag === 'mask-generation' && m.pipeline_tag === 'image-segmentation' ? 'mask-generation' : m.pipeline_tag;
    const example = EXAMPLES[kind] ?? {};
    // Whisper guesses the language from the first seconds, so it is better told. Versions trained on one language know it, and some stop with an error if told.
    const told = m.details?.type === 'whisper' && m.cardData?.language?.length !== 1 && typeof m.cardData?.language !== 'string' && !/\.en$/.test(m.id) && goal.language ? [`"language": "${goal.language.toLowerCase()}"`, ...(goal.toEnglish && /^openai\/whisper-(?!.*turbo)/.test(m.id) ? ['"task": "translate"'] : [])] : [];
    // Many copies trained by others were saved with their short-term memory off, which made one of them take over ten minutes for a minute of speech.
    if (m.details?.type === 'whisper' && !/^(openai|distil-whisper)\//.test(m.id)) told.push('"use_cache": True');
    const spoken = told.length ? `, generate_kwargs={${told.join(', ')}}` : '';
    // These hear 30 seconds at a time. Without this, Whisper stops with an error on anything longer and the others run out of memory.
    const long = m.pipeline_tag === 'automatic-speech-recognition' && (m.details?.type === 'whisper' || m.info.auto_model === 'AutoModelForCTC') ? ', chunk_length_s=30' : '';
    // Measured on 26 December 2026: whisper-large-v3-turbo and distil-large-v3, both kept in 16 bits, took half the time in 32 bits on the same kind of processor.
    const slow = m.details?.type === 'whisper' && m.safetensors?.parameters?.F16 && !m.safetensors.parameters.F32 ? 'Without a graphics card, add dtype="float32" after the model name. It was about twice as fast in our trial, but takes twice the memory.' : '';
    // MusicGen makes 30 seconds unless told otherwise, which takes minutes without a graphics card. 256 steps are about five seconds.
    const short = m.details?.type === 'musicgen' ? ', generate_kwargs={"max_new_tokens": 256}' : '';
    ways.push({ name: 'Python', setup: `pip install ${['transformers torch', example.packages].filter(Boolean).join(' ')}`, about: [example.needs, slow].filter(Boolean).join(' '),
      code: `${example.first ?? ''}from transformers import pipeline\n\nmodel = pipeline("${kind}", model="${m.id}")${example.code ? `\n${example.code.replace('mp3")', `mp3"${long}${spoken})`).replace('text")\nsound', `text"${short})\nsound`)}` : ''}` });
  }
  const family = !custom && FAMILY_TASKS[LIBRARY(m)] === m.pipeline_tag && FAMILIES[LIBRARY(m)]?.(m.id, m, goal);
  if (family) ways.push({ name: 'Python', ...family });
  // MADLAD models are told the language to translate to with a code before the text.
  if (/^google\/madlad400-\w+-mt$/.test(m.id) && goal.to) {
    ways.push({ name: 'Python', setup: 'pip install transformers torch sentencepiece', code: `from transformers import AutoModelForSeq2SeqLM, AutoTokenizer\n\nname = "${m.id}"\ntokenizer = AutoTokenizer.from_pretrained(name)\nmodel = AutoModelForSeq2SeqLM.from_pretrained(name, dtype="bfloat16")\nwords = tokenizer("<2${goal.to}> Your text", return_tensors="pt")\nprint(tokenizer.decode(model.generate(**words, max_new_tokens=200)[0], skip_special_tokens=True))` });
  }
  // One translation direction per model, so nothing needs choosing. The others need language codes that differ from model to model.
  if (m.pipeline_tag === 'translation' && !custom && m.details?.type === 'marian' && !/-mul-/.test(m.id) && m.details.siblings.some((f) => f.rfilename === 'model.safetensors')) {
    ways.push({ name: 'Python', setup: 'pip install transformers torch sentencepiece sacremoses', code: `from transformers import AutoModelForSeq2SeqLM, AutoTokenizer\n\nname = "${m.id}"\ntokenizer = AutoTokenizer.from_pretrained(name)\nmodel = AutoModelForSeq2SeqLM.from_pretrained(name)\nwords = tokenizer("Your text", return_tensors="pt")\nprint(tokenizer.decode(model.generate(**words)[0], skip_special_tokens=True))` });
  }
  return ways.map((w) => (w.name === 'Python' ? { ...w, install: 'https://www.python.org/downloads/', about: ['Save this as run.py. Then type python run.py in a terminal in the same folder.', w.about].filter(Boolean).join(' ') } : w));
}
