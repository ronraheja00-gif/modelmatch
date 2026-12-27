"""Writes down what whisper-large-v3 hears in the recordings of reading.py. Usage: python reading-judge.py questions.json folder"""
import datetime, json, os, sys
from faster_whisper import WhisperModel

LANGUAGES = {'speech': 'en', 'hindi speech': 'hi', 'marathi speech': 'mr'}
questions = json.load(open(sys.argv[1]))
folder = sys.argv[2]
judge = WhisperModel('Systran/faster-whisper-large-v3', device='cpu', compute_type='int8')
fields = {}
for field, lang in LANGUAGES.items():
    done = [q for q in questions[field] if any(os.path.exists(f"{folder}/{q['id']}.{e}") for e in ('wav', 'mp3'))]
    if done:
        path = lambda q: next(p for p in (f"{folder}/{q['id']}.wav", f"{folder}/{q['id']}.mp3") if os.path.exists(p))
        fields[field.replace('speech', 'reading')] = [{'id': q['id'], 'reply': ''.join(s.text for s in judge.transcribe(path(q), language=lang)[0]).strip()} for q in done]
about = json.load(open(f'{folder}/model.json')) if os.path.exists(f'{folder}/model.json') else {'repo': 'our/recordings', 'revision': None}
print('RESULTS ' + json.dumps([{'repo': about['repo'], 'file': None, 'base': None, 'revision': about['revision'], 'date': datetime.date.today().isoformat(), 'fields': fields}]))
