"""Asks forecasting models to continue our number series. Usage: python forecast.py questions.json models.json"""
import datetime, json, os, sys
import numpy, torch
from huggingface_hub import HfApi

def load(repo, kind, revision):
    if kind == 'timesfm':
        import timesfm
        model = timesfm.TimesFM_2p5_200M_torch.from_pretrained(repo, torch_compile=False)
        # The settings shown on the model's own page.
        model.compile(timesfm.ForecastConfig(max_context=1024, max_horizon=256, normalize_inputs=True, use_continuous_quantile_head=True, force_flip_invariance=True, infer_is_positive=True, fix_quantile_crossing=True))
        return lambda past, steps: model.forecast(horizon=steps, inputs=[numpy.array(past, dtype=numpy.float32)])[0][0]
    from chronos import BaseChronosPipeline
    model = BaseChronosPipeline.from_pretrained(repo, revision=revision)
    # The same call as in the steps on the site.
    return lambda past, steps: model.predict_quantiles([torch.tensor(past, dtype=torch.float32)], prediction_length=steps)[1][0]

questions = json.load(open(sys.argv[1]))
only = os.environ.get('ONLY', '').split()
results = []
for m in json.load(open(sys.argv[2])):
    repo = m['repo']
    if only and repo not in only:
        continue
    try:
        # Some models guess at random and pick the middle. A fixed start gives the same answer each time.
        torch.manual_seed(0)
        info = HfApi().model_info(repo)
        ask = load(repo, m.get('kind'), info.sha)
        fields = {f: [{'id': q['id'], 'reply': ', '.join(str(round(float(x))) for x in numpy.asarray(ask(q['past'], len(q['next']))).reshape(-1))} for q in qs] for f, qs in questions.items()}
        results.append({'repo': repo, 'file': None, 'base': None, 'revision': info.sha, 'date': datetime.date.today().isoformat(), 'fields': fields})
        print('DONE', repo, flush=True)
    except Exception as e:
        print('FAILED', repo, type(e).__name__, str(e)[:300], flush=True)
print('RESULTS ' + json.dumps(results))
