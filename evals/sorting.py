"""Asks text-sorting models our questions. Usage: python sorting.py questions.json models.json out.json
Zero-shot models choose from our labels. Sentiment models use their own labels, matched by the "labels" listed for each model."""
import datetime, json, os, sys
from huggingface_hub import HfApi
from transformers import pipeline

sets = json.load(open(sys.argv[1]))
results = []
only = os.environ.get('ONLY', '').split()
for m in json.load(open(sys.argv[2])):
    repo = m['repo']
    if only and repo not in only:
        continue
    try:
        info = HfApi().model_info(repo)
        kind = 'text-classification' if m.get('sentiment') else 'zero-shot-classification'
        # Never runs code from a model's own repository.
        model = pipeline(kind, model=repo, revision=info.sha, device='cpu', trust_remote_code=False)
        fields = {}
        for field, s in sets.items():
            if m.get('sentiment') and field != 'sentiment':
                continue
            answers = []
            for q in s['questions']:
                if m.get('sentiment'):
                    said = model(q['ask'])[0]['label']
                    reply = m['sentiment'].get(said, said)
                    # A middle label such as "neutral" is shown as the model wrote it, and counts as wrong.
                else:
                    reply = model(q['ask'], candidate_labels=s['labels'])['labels'][0]
                answers.append({'id': q['id'], 'reply': reply, 'correct': reply == q['right']})
            fields[field] = answers
        results.append({'repo': repo, 'file': None, 'base': None, 'revision': info.sha, 'date': datetime.date.today().isoformat(), 'fields': fields})
        print(repo, dict(model.model.config.id2label), {f: sum(a['correct'] for a in v) for f, v in fields.items()}, flush=True)
        for f, v in fields.items():
            print('   ', f, 'wrong:', [(a['id'], a['reply']) for a in v if not a['correct']], flush=True)
    except Exception as e:
        print('FAILED', repo, type(e).__name__, str(e)[:300], flush=True)
json.dump(results, open(sys.argv[3], 'w'), ensure_ascii=False)
print('RESULTS ' + json.dumps(results, ensure_ascii=False))
