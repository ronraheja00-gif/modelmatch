"""Plays our recordings to one speech-to-text model. Usage: python speech.py questions.json models.json audio-folder repo
Prints what it wrote. The marking is done by evals/collect-marked.mjs."""
import datetime, json, sys
from huggingface_hub import HfApi, snapshot_download

sets = json.load(open(sys.argv[1]))
audio, repo = sys.argv[3], sys.argv[4]
m = next(x for x in json.load(open(sys.argv[2])) if x['repo'] == repo)
revision = HfApi().model_info(repo).sha
LANGUAGE = {'speech': 'english', 'hindi speech': 'hindi'}
CODE = {'speech': 'en', 'hindi speech': 'hi'}

# Every model that takes a language is told which one it will hear. None runs code from its own repository.
if m['kind'] == 'faster':
    import subprocess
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
        ids = model.generate(**inputs, max_new_tokens=128)[:, inputs['input_ids'].shape[1]:]
        return processor.decode(ids, return_format='transcription_only')[0]
else:
    from transformers import pipeline
    pipe = pipeline('automatic-speech-recognition', model=repo, revision=revision, device='cpu', trust_remote_code=False)
    if m['kind'] == 'whisper':
        # Some older copies hold settings that clash with choosing a language.
        pipe.model.generation_config.forced_decoder_ids = None
        pipe.model.config.forced_decoder_ids = None
        hear = lambda path, field: pipe(path, generate_kwargs={'language': LANGUAGE[field], 'task': 'transcribe'})['text']
    else:
        hear = lambda path, field: pipe(path)['text']

fields = {}
for field, questions in sets.items():
    if field in m.get('only', sets):
        fields[field] = [{'id': q['id'], 'reply': hear(f"{audio}/{q['id']}.mp3", field).strip()} for q in questions]
        for a in fields[field]:
            print(a['id'], a['reply'], flush=True)
print('RESULTS ' + json.dumps([{'repo': repo, 'file': None, 'base': m.get('base'), 'revision': revision, 'date': datetime.date.today().isoformat(), 'fields': fields}], ensure_ascii=False))
