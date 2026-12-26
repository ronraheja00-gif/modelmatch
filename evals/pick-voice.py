import json, sys, os, subprocess
import numpy as np
sys.argv = ['x', 'none.json', 'made']
json.dump({}, open('none.json', 'w'))
src = open('evals/speech-audio.py').read()
exec(compile(src, 'speech-audio', 'exec'))
from transformers import pipeline
qs = json.load(open('questions.json'))['marathi speech']
files = []
for v in ['mf_mukta', 'mm_dnyanesh', 'mf_asha', 'mm_vivek']:
    for q in qs:
        s = np.pad(speak(q['ask'], MARATHI, 'mr', v), RATE // 4); s = s / np.max(np.abs(s)) * 0.9
        f = f"made/{v}-{q['id']}.wav"
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', f], input=s.astype(np.float32).tobytes(), check=True)
        files.append((v, q['id'], f, len(s) / RATE))
print(phonemes(qs[0]['ask'], 'mr'), flush=True)
for repo in ['sumedh/wav2vec2-large-xlsr-marathi', 'openai/whisper-large-v3-turbo']:
    p = pipeline('automatic-speech-recognition', model=repo)
    for v, i, f, n in files:
        print('HEARD', repo.split('/')[1][:10], v, i, round(n, 1), p(f, **({'generate_kwargs': {'language': 'marathi'}} if 'whisper' in repo else {}))['text'], flush=True)
