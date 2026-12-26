"""Asks translation models our sentences. Usage: python translation.py questions.json models.json
Prints replies only. They are marked by evals/collect-marked.mjs."""
import datetime, gc, json, os, sys
import torch
from huggingface_hub import HfApi
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

sets = json.load(open(sys.argv[1]))
results = []
only = os.environ.get('ONLY', '').split()
for m in json.load(open(sys.argv[2]))['python']:
    repo = m['repo']
    if bool(m.get('old')) != bool(os.environ.get('OLD')):
        continue
    if only and repo not in only:
        continue
    try:
        info = HfApi().model_info(repo)
        # Never runs code from a model's own repository.
        tok = AutoTokenizer.from_pretrained(repo, revision=info.sha, trust_remote_code=False)
        model = AutoModelForSeq2SeqLM.from_pretrained(repo, revision=info.sha, trust_remote_code=False, dtype=torch.float32 if 'madlad' not in repo else torch.bfloat16)
        fields = {}
        for field, questions in sets.items():
            if field not in m.get('only', sets):
                continue
            source, target = field.split(' to ')
            extra = {}
            if 'codes' in m:
                tok.src_lang = m['codes'][source]
                extra['forced_bos_token_id'] = tok.convert_tokens_to_ids(m['codes'][target])
            answers = []
            for q in questions:
                batch = tok(m.get('prefix', {}).get(field, '') + q['ask'], return_tensors='pt')
                with torch.no_grad():
                    out = model.generate(**batch, **extra, max_new_tokens=128, num_beams=4)
                answers.append({'id': q['id'], 'reply': tok.batch_decode(out, skip_special_tokens=True)[0]})
            fields[field] = answers
        results.append({'repo': repo, 'file': None, 'base': None, 'revision': info.sha, 'date': datetime.date.today().isoformat(), 'fields': fields})
        print('done', repo, flush=True)
        del model
        gc.collect()
    except Exception as e:
        print('FAILED', repo, type(e).__name__, str(e)[:300], flush=True)
print('RESULTS ' + json.dumps(results, ensure_ascii=False))
