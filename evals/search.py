"""Asks embedding models our search questions. Usage: python search.py questions.json models.json out.json
Only models that load without running code from their own repository are used."""
import datetime, json, sys
import numpy as np
from huggingface_hub import HfApi
from sentence_transformers import SentenceTransformer

sets = json.load(open(sys.argv[1]))
results = []
for m in json.load(open(sys.argv[2])):
    repo = m['repo']
    try:
        revision = HfApi().model_info(repo).sha
        model = SentenceTransformer(repo, revision=revision, device='cpu', trust_remote_code=False)
        fields = {}
        for field, questions in sets.items():
            passages = [p for q in questions for p in (q['right'], q['miss'])]
            # "query" and "passage" are the prefixes the model's own page asks for. Others are applied by the library.
            asks = model.encode_query([m.get('query', '') + q['ask'] for q in questions], normalize_embeddings=True)
            texts = model.encode_document([m.get('passage', '') + p for p in passages], normalize_embeddings=True)
            best = np.argmax(asks @ texts.T, axis=1)
            fields[field] = [{'id': q['id'], 'reply': passages[i], 'correct': passages[i] == q['right']} for q, i in zip(questions, best)]
        results.append({'repo': repo, 'file': None, 'base': None, 'revision': revision, 'date': datetime.date.today().isoformat(), 'fields': fields})
        print(repo, {f: sum(a['correct'] for a in v) for f, v in fields.items()}, flush=True)
        for f, v in fields.items():
            print('   ', f, 'wrong:', [a['id'] for a in v if not a['correct']])
    except Exception as e:
        print('FAILED', repo, type(e).__name__, str(e)[:300], flush=True)
json.dump(results, open(sys.argv[3], 'w'), ensure_ascii=False)
print('RESULTS ' + json.dumps(results, ensure_ascii=False))
