# ModelMatch

Tell it your field, your goal and your limits. It searches Hugging Face and compares up to three AI models side by side: why each was picked, its licence, its hardware needs, and whether it is likely to run on your laptop. Facts Hugging Face does not report are shown as "Unknown".

## Run it

You need Node.js 20 or newer. There is nothing to install and no key to set up.

```bash
npm start
```

Open http://localhost:3000. Set `PORT` to use another port. The computer running it needs internet access to `huggingface.co`. If it reaches the internet through a proxy, use Node.js 22.21 or newer and start with `NODE_USE_ENV_PROXY=1 npm start`.

To look around offline with invented models, clearly marked as such:

```bash
npm run demo
```

## Test it

| Command | What it checks |
| --- | --- |
| `npm test` | Rules, search client and server. No internet needed. |
| `npm run test:e2e` | The whole flow in Chromium at phone, tablet and computer sizes, using invented models. Needs [Playwright](https://playwright.dev) installed. |
| `npm run check:live` | Real searches on Hugging Face. Needs internet access. |

## Put it on Cloudflare

`worker.js` and `wrangler.jsonc` are ready for Cloudflare Workers. No key or database is needed. In the Cloudflare dashboard, create a Worker from this repository, choose the branch, leave the build command empty and use `npx wrangler deploy` as the deploy command.

Before you do:

- Check that no Worker in the account is already called `modelmatch-review`. Deploying would replace it.
- The free plan's daily request limit is shared by every Worker in the account. If something important runs there, use a separate account for this review copy.

## How it works

1. Keywords turn the goal into one of 13 tasks. You can correct the task on the results page.
2. The server searches Hugging Face for that task, for the field, and for a language if you named one. The goal text itself is not sent.
3. Models that break a hard limit are removed: a non-commercial licence for commercial use, or too large when it must run on your laptop.
4. The rest are ordered by task, field, language, laptop fit, licence and popularity.

Retail, education and law have their own examples, search terms and warnings. Any other field works too, using its own words as search terms.

Laptop estimates are rules of thumb, and licence summaries are not legal advice. [DECISIONS.md](DECISIONS.md) gives the formulas and reasons. [PLAN.md](PLAN.md) tracks the steps.

## Unfinished

- The design does not follow the reference screenshots, because both files were completely blank. It follows a later written brief: mostly black, high contrast, technical.
- Model quality is not measured. Downloads show popularity only.
- Law and education searches often return general models, because the specialist ones found have few users. The field then changes the warnings more than the picks.
- Field matching looks only at a model's name and tags, so a good model with a sparse listing can be missed.
- Goals are read with English keywords. Goals in other languages need the task chosen by hand.
- Models without size metadata get an "Unknown" laptop estimate, even if their name suggests a size.
- The app does not check that a 4-bit version really exists, or what renting a graphics card costs.
- Some classifiers suit the task but not the subject. A search for sorting fish photos can suggest a bird classifier.
- The Worker has been run only on a local copy of Cloudflare's runtime, never on Cloudflare itself.
- A search can come close to the 10 ms of processor time per request on Cloudflare's free plan. If searches fail there, that is the first thing to check.
- There is no rate limiting, so add some before putting it on the public internet.

## Fonts

Doto and Geist are included under the SIL Open Font License. The licence files are in `public/fonts`.
