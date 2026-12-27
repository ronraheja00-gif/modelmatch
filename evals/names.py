"""Asks models that find names our questions. Usage: python names.py questions.json models.json out.json
GLiNER models are given three headings, in the words their own pages use. The others have fixed headings of their own, matched by KINDS."""
import datetime, json, os, shutil, sys
from huggingface_hub import HfApi, constants

HEADINGS = {'person': 'person', 'location': 'place', 'organization': 'organisation'}
KINDS = {'PER': 'person', 'PERSON': 'person', 'LOC': 'place', 'GPE': 'place', 'LOCATION': 'place', 'ORG': 'organisation', 'ORGANIZATION': 'organisation',
         'NEP': 'person', 'NEL': 'place', 'NEO': 'organisation'}

def load(repo, kind, revision):
    if kind == 'gliner':
        from gliner import GLiNER
        model = GLiNER.from_pretrained(repo, revision=revision)
        return lambda text: [(HEADINGS[e['label']], e['text']) for e in model.predict_entities(text, list(HEADINGS))]
    if kind == 'gliner2':
        from gliner2 import GLiNER2
        model = GLiNER2.from_pretrained(repo)
        return lambda text: [(HEADINGS[k], e if isinstance(e, str) else e['text']) for k, v in model.extract_entities(text, list(HEADINGS))['entities'].items() for e in v]
    from transformers import pipeline
    # Never runs code from a model's own repository. "first" joins the pieces of a word, as the steps on the site do.
    model = pipeline('token-classification', model=repo, revision=revision, device='cpu', trust_remote_code=False, aggregation_strategy='first')
    print(repo, 'headings:', sorted(set(model.model.config.id2label.values()))[:30], flush=True)
    return lambda text: [(KINDS[e['entity_group'].upper()], text[e['start']:e['end']]) for e in model(text) if e['entity_group'].upper() in KINDS]

sets = json.load(open(sys.argv[1]))
results = []
only = os.environ.get('ONLY', '').split()
for m in json.load(open(sys.argv[2])):
    repo = m['repo']
    if only and repo not in only:
        continue
    try:
        info = HfApi().model_info(repo)
        ask = load(repo, m.get('kind'), info.sha)
        fields = {}
        for field in m.get('fields') or sets:
            answers = []
            for q in sets[field]:
                found = {h: [] for h in HEADINGS.values()}
                for heading, name in ask(q['ask']):
                    found[heading].append(name.strip())
                answers.append({'id': q['id'], 'found': found})
            fields[field] = answers
        results.append({'repo': repo, 'file': None, 'base': None, 'revision': info.sha, 'date': datetime.date.today().isoformat(), 'fields': fields})
        print('DONE', repo, flush=True)
    except Exception as e:
        print('FAILED', repo, type(e).__name__, str(e)[:300], flush=True)
    # Together the models would fill the disk.
    shutil.rmtree(constants.HF_HUB_CACHE, ignore_errors=True)
print('RESULTS ' + json.dumps(results, ensure_ascii=False))
