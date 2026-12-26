"""Asks embedding models our search questions. Usage: python search.py questions.json models.json out.json
Only models that load without running code from their own repository are used."""
import datetime, json, os, sys
import numpy as np
from huggingface_hub import HfApi
from sentence_transformers import SentenceTransformer

sets = json.load(open(sys.argv[1]))
results = []
only = os.environ.get('ONLY', '').split()
# FIELDS limits the run to some tests, separated by commas, such as "marathi search".
wanted = os.environ.get('FIELDS')
if wanted:
    sets = {f: sets[f] for f in wanted.split(',')}
for m in json.load(open(sys.argv[2])):
    repo = m['repo']
    if only and repo not in only:
        continue
    try:
        revision = HfApi().model_info(repo).sha
        model = SentenceTransformer(repo, revision=revision, device='cpu', trust_remote_code=False)
        fields = {}
        for field, questions in sets.items():
            passages = [p for q in questions for p in (q['right'], q['miss'])]
            # "query" and "passage" are the prefixes the model's own page asks for. Others are applied by the library.
            asks = model.encode_query([m.get('query', '') + q['ask'] for q in questions], normalize_embeddings=True)
            texts = model.encode_document([m.get('passage', '') + p for p in passages], normalize_embeddings=True)
            answers = []
            for q, scores in zip(questions, asks @ texts.T):
                order = [passages[i] for i in np.argsort(-scores, kind='stable')]
                place = order.index(q['right']) + 1
                # People look at the first few results of a search, so the first three count.
                answers.append({'id': q['id'], 'reply': order[0], 'place': place, 'correct': place <= 3})
            fields[field] = answers
        results.append({'repo': repo, 'file': None, 'base': None, 'revision': revision, 'date': datetime.date.today().isoformat(), 'fields': fields})
        print(repo, {f: sum(a['correct'] for a in v) for f, v in fields.items()}, flush=True)
        for f, v in fields.items():
            print('   ', f, 'places:', {a['id']: a['place'] for a in v})
    except Exception as e:
        print('FAILED', repo, type(e).__name__, str(e)[:300], flush=True)
json.dump(results, open(sys.argv[3], 'w'), ensure_ascii=False)
print('RESULTS ' + json.dumps(results, ensure_ascii=False))
