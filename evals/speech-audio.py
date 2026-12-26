"""Makes the recordings for the speech tests with free computer voices: Kokoro (Apache 2.0) for English and Hindi, and Piper for Marathi (its voice was trained on openslr.org/64, CC BY-SA 4.0).
Makes only the ones that are missing. To change a sentence, delete its recording first.
Usage: pip install onnxruntime phonemizer-fork espeakng-loader numpy huggingface_hub piper-tts
       node evals/questions-json.mjs speech > questions.json && python evals/speech-audio.py questions.json public/evals/speech
Needs ffmpeg. The "Make speech recordings" workflow does this too, and prints the files in its log. The voices are computer voices, so nobody was recorded."""
import json, os, re, subprocess, sys
import espeakng_loader
import numpy as np
import onnxruntime
from huggingface_hub import hf_hub_download
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper

REPO, RATE = 'onnx-community/Kokoro-82M-v1.0-ONNX', 24000
EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
VOICES = {'speech': ('en-us', ['af_heart', 'am_michael']), 'hindi speech': ('hi', ['hf_alpha', 'hm_omega']), 'marathi speech': ('mr', [0, 4])}
PIPER, PIPER_VOICE = 'rhasspy/piper-voices', 'mr/mr_IN/google/medium/mr_IN-google-medium.onnx'

session = onnxruntime.InferenceSession(hf_hub_download(REPO, 'onnx/model.onnx'))
vocab = json.load(open(hf_hub_download(REPO, 'tokenizer.json')))['model']['vocab']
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

def speak(text, lang, voice):
    if lang == 'mr':
        from piper import PiperVoice, SynthesisConfig
        hf_hub_download(PIPER, f'{PIPER_VOICE}.json')
        marathi = PiperVoice.load(hf_hub_download(PIPER, PIPER_VOICE))
        said = np.concatenate([part.audio_float_array for part in marathi.synthesize(text, SynthesisConfig(speaker_id=voice, length_scale=1.1))])
        # Kokoro speaks at 24000 samples a second and this voice at 22050.
        return np.interp(np.arange(int(len(said) * RATE / marathi.config.sample_rate)) * marathi.config.sample_rate / RATE, np.arange(len(said)), said)
    ids = [vocab[c] for c in phonemes(text, lang) if c in vocab]
    styles = np.fromfile(hf_hub_download(REPO, f'voices/{voice}.bin'), dtype=np.float32).reshape(-1, 1, 256)
    names = [i.name for i in session.get_inputs()]
    return session.run(None, dict(zip(names, [np.array([[0, *ids, 0]], dtype=np.int64), styles[len(ids)], np.array([0.92], dtype=np.float32)])))[0].reshape(-1)

def rumble(n):
    """Noise with more low sound than high, like traffic or a busy room."""
    spectrum = np.fft.rfft(noise_source.standard_normal(n))
    spectrum /= np.maximum(np.arange(len(spectrum)), 20) ** 0.5
    return np.fft.irfft(spectrum, n)

out = sys.argv[2]
os.makedirs(out, exist_ok=True)
for field, questions in json.load(open(sys.argv[1])).items():
    lang, voices = VOICES[field]
    for i, q in enumerate(questions):
        if os.path.exists(f"{out}/{q['id']}.mp3"):
            continue
        sound = speak(q['ask'], lang, voices[i % 2])
        sound = np.pad(sound, RATE // 4)
        if q['noise']:
            back = rumble(len(sound))
            # The voice is about twice as strong as the noise (6 dB).
            sound = sound + back * np.sqrt(np.mean(sound ** 2) / np.mean(back ** 2)) / 2
        sound = sound / np.max(np.abs(sound)) * 0.9
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '48k', '-map_metadata', '-1', f"{out}/{q['id']}.mp3"], input=sound.astype(np.float32).tobytes(), check=True)
        print(q['id'], voices[i % 2], round(len(sound) / RATE, 1), 's', flush=True)
