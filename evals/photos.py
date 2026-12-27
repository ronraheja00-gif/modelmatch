"""Asks models to sort our photos into groups named in words. Usage: python photos.py questions.json models.json"""
import datetime, json, os, sys
from huggingface_hub import HfApi

HERE = os.path.join(os.path.dirname(__file__), '..', 'public', 'evals', 'photos')

def load(repo, kind, revision):
    if kind == 'open_clip':
        # The same lines as in the steps on the site.
        import open_clip, torch
        from PIL import Image
        model, prepare = open_clip.create_model_from_pretrained('hf-hub:' + repo)
        words = open_clip.get_tokenizer('hf-hub:' + repo)
        model.eval()
        def ask(photo, labels):
            with torch.no_grad():
                picture = model.encode_image(prepare(Image.open(photo).convert('RGB')).unsqueeze(0), normalize=True)
                text = model.encode_text(words(['This is a photo of ' + l + '.' for l in labels], context_length=model.context_length), normalize=True)
            return labels[(picture @ text.T)[0].argmax().item()]
        return ask
    from transformers import pipeline
    model = pipeline('zero-shot-image-classification', model=repo, revision=revision)
    return lambda photo, labels: max(model(photo, candidate_labels=labels), key=lambda x: x['score'])['label']

questions = json.load(open(sys.argv[1]))
only = os.environ.get('ONLY', '').split()
results = []
for m in json.load(open(sys.argv[2])):
    repo = m['repo']
    if only and repo not in only:
        continue
    try:
        info = HfApi().model_info(repo)
        ask = load(repo, m.get('kind'), info.sha)
        fields = {f: [{'id': q['id'], 'reply': ask(os.path.join(HERE, q['id'] + '.jpg'), q['labels'])} for q in qs] for f, qs in questions.items()}
        results.append({'repo': repo, 'file': None, 'base': None, 'revision': info.sha, 'date': datetime.date.today().isoformat(), 'fields': fields})
        print('DONE', repo, flush=True)
    except Exception as e:
        print('FAILED', repo, type(e).__name__, str(e)[:300], flush=True)
print('RESULTS ' + json.dumps(results))
