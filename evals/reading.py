"""Has one model read our sentences aloud and saves a WAV file for each. Usage: python reading.py questions.json models.json out-folder
Only the code shown on each model's own page is used, with the first voice it names for the language."""
import json, os, sys, time
import numpy as np, soundfile, torch
from huggingface_hub import HfApi

LANGUAGES = {'speech': 'en', 'hindi speech': 'hi', 'marathi speech': 'mr'}

def kokoro(repo):
    from kokoro import KPipeline
    pipes = {}
    def say(text, lang):
        code, voice = {'en': ('a', 'af_heart'), 'hi': ('h', 'hf_alpha')}[lang]
        pipe = pipes.setdefault(code, KPipeline(lang_code=code, repo_id=repo))
        return np.concatenate([np.asarray(audio) for _, _, audio in pipe(text, voice=voice)]), 24000
    return say

def chatterbox(repo):
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    model = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
    return lambda text, lang: (model.generate(text, language_id=lang).squeeze().numpy(), model.sr)

def qwen(repo):
    from qwen_tts import Qwen3TTSModel
    model = Qwen3TTSModel.from_pretrained(repo, device_map='cpu', dtype=torch.float32)
    def say(text, lang):
        wavs, rate = model.generate_custom_voice(text=text, language='English', speaker='Ryan')
        return wavs[0], rate
    return say

def voxcpm(repo):
    from voxcpm import VoxCPM
    model = VoxCPM.from_pretrained(repo, load_denoiser=False)
    return lambda text, lang: (model.generate(text=text, cfg_value=2.0, inference_timesteps=10), model.tts_model.sample_rate)

def zonos(repo):
    from transformers import AutoProcessor, Zonos3MiniForConditionalGeneration
    processor = AutoProcessor.from_pretrained(repo)
    model = Zonos3MiniForConditionalGeneration.from_pretrained(repo)
    def say(text, lang):
        inputs = processor.apply_chat_template([{'role': 'user', 'content': [{'type': 'text', 'text': text}]}], tokenize=True, return_dict=True, processor_kwargs={'language': lang})
        out = model.generate(**inputs, return_dict_in_generate=True)
        processor.save_audio(processor.decode(out.audio_sequences, out.sequences), 'zonos.wav')
        return soundfile.read('zonos.wav')
    return say

def supertonic(repo):
    from supertonic import TTS
    tts = TTS(auto_download=True)
    style = tts.get_voice_style(voice_name='M1')
    def say(text, lang):
        wav, _ = tts.synthesize(text=text, voice_style=style, lang=lang)
        tts.save_audio(wav, 'supertonic.wav')
        return soundfile.read('supertonic.wav')
    return say

def parler(repo):
    from parler_tts import ParlerTTSForConditionalGeneration
    from transformers import AutoTokenizer
    model = ParlerTTSForConditionalGeneration.from_pretrained(repo)
    words, voice = AutoTokenizer.from_pretrained(repo), AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
    look = voice('A clear voice speaks at a moderate speed. The recording is of very high quality, with no background noise.', return_tensors='pt')
    def say(text, lang):
        prompt = words(text, return_tensors='pt')
        out = model.generate(input_ids=look.input_ids, attention_mask=look.attention_mask, prompt_input_ids=prompt.input_ids, prompt_attention_mask=prompt.attention_mask)
        return out.cpu().numpy().squeeze(), model.config.sampling_rate
    return say

def pipeline(repo):
    from transformers import pipeline as make
    model = make('text-to-speech', model=repo)
    def say(text, lang):
        out = model(text)
        return np.asarray(out['audio']).squeeze(), out['sampling_rate']
    return say

questions = json.load(open(sys.argv[1]))
m = next(m for m in json.load(open(sys.argv[2])) if m['repo'] == os.environ['REPO'])
out = sys.argv[3]
os.makedirs(out, exist_ok=True)
say = globals()[m['kind']](m['repo'])
json.dump({'repo': m['repo'], 'revision': HfApi().model_info(m['repo']).sha}, open(f'{out}/model.json', 'w'))
for field, lang in LANGUAGES.items():
    if lang not in m['languages']:
        continue
    for q in questions[field]:
        # A fixed start, so that the same version says the same thing each time.
        torch.manual_seed(0); np.random.seed(0)
        start = time.time()
        audio, rate = say(q['ask'], lang)
        soundfile.write(f"{out}/{q['id']}.wav", np.asarray(audio, dtype=np.float32), rate)
        print('SAID', q['id'], round(len(audio) / rate, 1), 'seconds of sound in', round(time.time() - start, 1), flush=True)
