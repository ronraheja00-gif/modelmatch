"""Makes the recordings for the speech tests with free computer voices: Kokoro for English and Hindi, and a version of it trained on Marathi, bol-tts-marathi, for Marathi (all Apache 2.0).
Makes only the ones that are missing. To change a sentence, delete its recording first.
Usage: pip install onnxruntime phonemizer-fork espeakng-loader numpy huggingface_hub torch
       node evals/questions-json.mjs speech > questions.json && python evals/speech-audio.py questions.json public/evals/speech
Needs ffmpeg. The "Make speech recordings" workflow does this too, and prints the files in its log. The voices are computer voices, so nobody was recorded."""
import functools, json, os, re, subprocess, sys
import espeakng_loader
import numpy as np
import onnxruntime
from huggingface_hub import hf_hub_download
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper

RATE = 24000
EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
KOKORO, MARATHI = 'onnx-community/Kokoro-82M-v1.0-ONNX', 'shreyask/bol-tts-marathi-onnx'
VOICES = {'speech': (KOKORO, 'en-us', ['af_heart', 'am_michael']), 'hindi speech': (KOKORO, 'hi', ['hf_alpha', 'hm_omega']), 'marathi speech': (MARATHI, 'mr', ['mf_mukta', 'mm_dnyanesh'])}

@functools.cache
def load(repo):
    session = onnxruntime.InferenceSession(hf_hub_download(repo, 'onnx/model.onnx'))
    if repo == KOKORO:
        return session, json.load(open(hf_hub_download(repo, 'tokenizer.json')))['model']['vocab']
    return session, json.load(open(hf_hub_download(repo, 'config.json')))['vocab']

noise_source = np.random.default_rng(1)

def phonemes(text, lang):
    said = EspeakBackend(lang, preserve_punctuation=True, with_stress=True, tie='^').phonemize([text])[0]
    # Kokoro was trained on these one-letter forms of the paired sounds.
    for a, b in {'a^ɪ': 'I', 'a^ʊ': 'W', 'd^z': 'ʣ', 'd^ʒ': 'ʤ', 'e^ɪ': 'A', 'o^ʊ': 'O', 'ə^ʊ': 'Q', 's^s': 'S', 't^s': 'ʦ', 't^ʃ': 'ʧ', 'ɔ^ɪ': 'Y'}.items():
        said = said.replace(a, b)
    if lang == 'en-us':
        for a, b in {'ɚ': 'əɹ', 'ɝ': 'ɜɹ', 'r': 'ɹ', 'ɐ': 'ə', 'x': 'k', 'ɬ': 'l', 'ː': '', 'e': 'A'}.items():
            said = said.replace(a, b)
    return re.sub(r'\^|-', '', said).strip()

def speak(text, repo, lang, voice):
    session, vocab = load(repo)
    ids = [vocab[c] for c in phonemes(text, lang) if c in vocab]
    if repo == KOKORO:
        styles = np.fromfile(hf_hub_download(repo, f'voices/{voice}.bin'), dtype=np.float32).reshape(-1, 1, 256)
    else:
        import torch
        styles = torch.load(hf_hub_download(repo, f'voices/{voice}.pt'), map_location='cpu', weights_only=True).numpy().astype(np.float32)
    names = [i.name for i in session.get_inputs()]
    sound, *lengths = session.run(None, dict(zip(names, [np.array([[0, *ids, 0]], dtype=np.int64), styles[len(ids)], np.array([0.92 if repo == KOKORO else 0.85], dtype=np.float32)])))
    sound = sound.reshape(-1)
    if lengths:
        # The Marathi voices breathe before and after the sentence, which sounds like an extra vowel. Its page says to cut that off.
        # An eighth of a second stays, fading in and out, because the first sound of a word can start early.
        spare = RATE // 8
        first, last = int(lengths[0].flatten()[0]) * 600, int(lengths[0].flatten()[-1]) * 600
        print('breath', first / RATE, last / RATE)
        start, end = max(0, first - spare), min(len(sound), len(sound) - last + spare)
        fade = np.minimum(1, np.arange(end - start) / spare)
        sound = sound[start:end] * fade * fade[::-1]
    return sound

def rumble(n):
    """Noise with more low sound than high, like traffic or a busy room."""
    spectrum = np.fft.rfft(noise_source.standard_normal(n))
    spectrum /= np.maximum(np.arange(len(spectrum)), 20) ** 0.5
    return np.fft.irfft(spectrum, n)

out = sys.argv[2]
os.makedirs(out, exist_ok=True)
for field, questions in json.load(open(sys.argv[1])).items():
    repo, lang, voices = VOICES[field]
    for i, q in enumerate(questions):
        if os.path.exists(f"{out}/{q['id']}.mp3"):
            continue
        sound = speak(q['ask'], repo, lang, voices[i % 2])
        sound = np.pad(sound, RATE // 4)
        if q['noise']:
            back = rumble(len(sound))
            # The voice is about twice as strong as the noise (6 dB).
            sound = sound + back * np.sqrt(np.mean(sound ** 2) / np.mean(back ** 2)) / 2
        sound = sound / np.max(np.abs(sound)) * 0.9
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '48k', '-map_metadata', '-1', f"{out}/{q['id']}.mp3"], input=sound.astype(np.float32).tobytes(), check=True)
        print(q['id'], voices[i % 2], round(len(sound) / RATE, 1), 's', flush=True)
