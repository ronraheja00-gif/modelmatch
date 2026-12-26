"""Plays our recordings to one speech-to-text model. Usage: python speech.py questions.json models.json audio-folder repo
Prints what it wrote. The marking is done by evals/collect-marked.mjs. FIELDS limits the run, such as "marathi speech". DTYPE, such as float32, changes how numbers are kept in memory. With TIME_ONLY=1 it only measures speed, for evals/time.mjs."""
import datetime, json, os, subprocess, sys, time
from huggingface_hub import HfApi, snapshot_download

sets = json.load(open(sys.argv[1]))
audio, repo = sys.argv[3], sys.argv[4]
m = next(x for x in json.load(open(sys.argv[2])) if x['repo'] == repo)
revision = HfApi().model_info(repo).sha
LANGUAGE = {'speech': 'english', 'hindi speech': 'hindi', 'marathi speech': 'marathi'}
CODE = {'speech': 'en', 'hindi speech': 'hi', 'marathi speech': 'mr'}

# Every model that takes a language is told which one it will hear. None runs code from its own repository.
if m['kind'] == 'faster':
    import numpy as np
    from faster_whisper import WhisperModel
    model = WhisperModel(snapshot_download(repo, revision=revision), device='cpu', compute_type='int8')
    # Decoded with ffmpeg, because the library's own reader does not work with the newest version of PyAV.
    sound = lambda path: np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, dtype=np.float32)
    hear = lambda path, field: ' '.join(s.text.strip() for s in model.transcribe(sound(path), language=CODE[field], beam_size=5)[0])
elif m['kind'] == 'qwen':
    from transformers import AutoModelForMultimodalLM, AutoProcessor
    processor = AutoProcessor.from_pretrained(repo, revision=revision)
    model = AutoModelForMultimodalLM.from_pretrained(repo, revision=revision)
    def hear(path, field):
        inputs = processor.apply_transcription_request(audio=path, language=CODE[field]).to(model.device, model.dtype)
        ids = model.generate(**inputs, max_new_tokens=256)[:, inputs['input_ids'].shape[1]:]
        return processor.decode(ids, return_format='transcription_only')[0]
else:
    from transformers import pipeline
    pipe = pipeline('automatic-speech-recognition', model=repo, revision=revision, device='cpu', trust_remote_code=False, **({'dtype': os.environ['DTYPE']} if os.environ.get('DTYPE') else {}))
    if m['kind'] == 'whisper':
        # Some older copies hold settings that clash with choosing a language.
        pipe.model.generation_config.forced_decoder_ids = None
        pipe.model.config.forced_decoder_ids = None
        hear = lambda path, field: pipe(path, generate_kwargs={'language': LANGUAGE[field], 'task': 'transcribe'})['text']
    else:
        hear = lambda path, field: pipe(path)['text']

wanted = os.environ.get('FIELDS')
mine = [f for f in sets if f in m.get('only', sets) and (not wanted or f in wanted.split(','))]
if not mine:
    sys.exit('Nothing to test for this model')
if os.environ.get('TIME_ONLY'):
    # 28 seconds of joined recordings. Whisper always works on 30 seconds at a time, so a short recording would make it look slow.
    parts = [f"{audio}/{q['id']}.mp3" for q in sets[mine[0]]]
    joined = ''.join(f'[{i}:a]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=0:a=1,atrim=0:28[a]'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *[x for p in parts for x in ('-i', p)], '-filter_complex', joined, '-map', '[a]', '-ac', '1', '-ar', '16000', 'long.wav'], check=True)
    times = []
    for _ in range(3):
        start = time.monotonic()
        text = hear('long.wav', mine[0])
        times.append(time.monotonic() - start)
    print('Heard:', text, file=sys.stderr, flush=True)
    print('TIME ' + json.dumps({'repo': repo, 'audio': 28, 'seconds': round(sorted(times)[1], 1)}), flush=True)
    sys.exit()

fields = {}
for field in mine:
    fields[field] = [{'id': q['id'], 'reply': hear(f"{audio}/{q['id']}.mp3", field).strip()} for q in sets[field]]
    for a in fields[field]:
        print(a['id'], a['reply'], flush=True)
print('RESULTS ' + json.dumps([{'repo': repo, 'file': None, 'base': m.get('base'), 'revision': revision, 'date': datetime.date.today().isoformat(), 'fields': fields}], ensure_ascii=False))
