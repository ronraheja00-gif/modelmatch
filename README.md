# ModelMatch

Live site: https://ronraheja00-gif.github.io/modelmatch/

Tell it your field, your goal and your limits. It searches Hugging Face and compares up to three AI models side by side: why each was picked, its licence, its hardware needs, and whether it is likely to run on your laptop. Facts Hugging Face does not report are shown as "Unknown".

You can also check any model you already have in mind, save models on your device, compare saved ones, and copy the exact steps to run a model.

The site opens on a landing page. **Start now** leads to two steps of questions, then to the comparison.

## Run it

You need Node.js 20 or newer. There is nothing to install and no key to set up.

```bash
npm start
```

Open http://localhost:3000. Set `PORT` to use another port. Your browser needs access to `huggingface.co`.

To look around offline with invented models, clearly marked as such:

```bash
npm run demo
```

## Test it

| Command | What it checks |
| --- | --- |
| `npm test` | Rules, search client and local server. No internet needed. |
| `npm run test:e2e` | The whole flow in Chromium at phone, tablet and computer sizes, using invented models. Needs [Playwright](https://playwright.dev) installed. |
| `npm run test:a11y` | Accessibility rules on every view, at computer and phone sizes. Needs Playwright and the path of [axe-core](https://github.com/dequelabs/axe-core) in `AXE_PATH`. |
| `npm run check:live` | Real searches on Hugging Face. Needs internet access. |
| `npm run check:site` | The published site, on computer and phone sizes. Waits until it serves your latest commit. |

## How models are tested

ModelMatch runs real models and asks each the same 96 questions, 12 for each of law, education, retail, healthcare, finance, software, Hindi and Marathi. Every question has one checkable answer, and the site shows each model's replies, right or wrong. Each model also does three short writing tasks, shown unmarked for you to judge.

Models that search by meaning get 12 questions in English, 12 in Hindi and 12 in Marathi, each compared with 24 passages. Models that sort text get 12 reviews to mark as positive or negative, and those that accept any labels also sort 12 customer messages into six groups. Translation models get 12 sentences for each direction between English and Hindi or Marathi, and must keep the facts: times, amounts, who did what, yes or no. Models that turn speech into text hear 12 short recordings in English, 12 in Hindi and 12 in Marathi, four of each over noise. A free computer voice reads them, so nobody was recorded. Most of these models also hear the same 12 sentences joined into one recording of about 50 seconds, because some lose the later part of a longer one. Models that read text aloud read the same 36 sentences, whisper-large-v3 writes down what it hears, and the facts must be there. Their recordings can be played on the site. Models that pull names out of text read 12 sentences in English, 12 in Hindi and 12 in Marathi, and must find every person, place and organisation and nothing else. Models that forecast continue 12 number series that we made, and must be within 10% of a usual value on average. Models that see pictures answer 12 questions about bills, signs, charts and forms that we drew.

Models that sort photos put 12 photos into one of five groups named in words. The photos are free of copyright and come with [scikit-image](https://github.com/scikit-image/scikit-image), which names each maker. This test is easy: it finds models that do not work, not small differences. **Test photo sorting models** runs the models in `evals/photos-models.json`, and `node evals/collect-marked.mjs photos <log files>` saves the results.

- Questions and marking: `public/evals/questions.js`
- Models to test: `evals/models.json`
- Writing tasks: `public/evals/prompts.js`
- Results the site shows: `public/evals/results.json` and `public/evals/samples.json`

To test another model, add its Hugging Face repository and GGUF file to `evals/models.json` and push. The **Test AI models** workflow downloads each model and runs it with llama.cpp on GitHub's computers, which is free for public repositories. A run started by hand can be limited to some fields, and `ADD=1 node evals/collect.mjs <log files>` then adds them to the published results. When it finishes, save each job's log and join them with `node evals/collect.mjs <log files>`, giving the logs of every model you want to keep. Read the replies marked wrong before publishing, in case the marking is at fault.

**Sample AI models** does the same for the writing tasks. Join its logs with `node evals/collect-samples.mjs <log files>`.

**Test search models** and **Test sorting models** run the models in `evals/search-models.json` and `evals/sorting-models.json` whenever those lists change. After changing a question, start them by hand. A run started by hand can also be limited to some models. Save the log of each job and run `node evals/collect-python.mjs search <log files>`, or `sorting`. They never run code from a model's own repository, so a few models cannot be tested. **Test translation models** does the same for `evals/translation-models.json`. Save the log of every job and run `node evals/collect-marked.mjs translation <log files>`, which marks the translations again, so a fix to the marking needs no new run. **Test speech models** works the same way with `evals/speech-models.json` and `collect-marked.mjs speech`. **Make speech recordings** reads the sentences in `public/evals/speech.js` aloud and prints the files in its log as text. **Test picture models** uses `evals/picture-models.json` and `collect-marked.mjs pictures`, and `node evals/pictures.mjs` draws the pictures again. Add `SHOW=1` to read the ones marked wrong.

**Time the models** measures speed: speech models on 28 seconds of recordings, picture models on five pictures, and writing models on one task. Every model of a kind runs on the same computer, because GitHub's computers differ. Start it by hand, save the logs and run `node evals/collect-speed.mjs <log files>`. If a job stops because its computer is unlike a laptop, run that job again.

**Check the run steps** follows the site's own instructions for Ollama, llama.cpp and Python on small real models, whenever those instructions change.

After adding results for a model, run `node evals/sizes.mjs`. It saves how much memory each tested model needs, for the "Show models for" choice in the score table.

## Landing page

`public/home.js` and `public/home.css` hold the landing page. Its scores and replies are read from the test results. The example search near the top is a copy of a real one, dated on the page, so update `EXAMPLE` and the date together. The robot is a MakeHuman figure (CC0 when exported) turned into metal with Blender. The scripts in `art/` rebuild it: `figure.py` shapes the face, `render.py` adds the metal and draws the 13 head angles, and `finish.py` adds haze and film grain and saves `public/robot/0.webp` to `12.webp`. Each file starts with how to run it.

## Publish it

The site is only the files in `public/`, so any static host works. `.github/workflows/pages.yml` runs the tests and publishes to GitHub Pages on every push.

One setting has to be turned on by hand, once: on GitHub, open **Settings**, then **Pages**, and set **Source** to **GitHub Actions**. Then open **Actions**, choose the latest run and re-run it.

GitHub Pages is not allowed for sites that mainly sell things or offer paid software. Move to a paid host if ModelMatch becomes a product.

## How it works

1. Keywords turn the goal into one of 25 tasks. You can correct the task on the results page.
2. Your browser searches Hugging Face for that task and field, and for a language or subject it recognises, such as “helmet”. Those words come from fixed lists in the code. The goal text itself is not sent.
3. Models that break a hard limit are removed: a non-commercial licence for commercial use, or too large when it must run on your laptop.
4. The rest are ordered by task, field, language, laptop fit, licence and popularity.

Law, education, retail, healthcare, finance and software have their own examples, search terms and warnings. Any other field works too, using its own words as search terms.

Laptop estimates are rules of thumb, and licence summaries are not legal advice. [DECISIONS.md](DECISIONS.md) gives the formulas and reasons. [PLAN.md](PLAN.md) tracks the steps.

## Unfinished

- The design does not follow the reference screenshots, because both files were completely blank. It follows a later written brief: mostly black, high contrast, technical.
- Testing is small: 12 short questions a field, asked once, for a handful of models. It covers basic skills, not professional judgement, and a difference of one or two answers means little.
- Tests cover writing, search by meaning, sorting text, finding names, sorting photos and forecasting. The photos show one everyday thing each, and most models get nearly all of them right. The number series follow clear patterns we made, so real sales are harder to forecast. Translation is tested only between English and Hindi or Marathi. Speech to text is tested on clear computer voices, not real recordings. Questions about pictures are tested on clean drawings, not photos or handwriting. Other tasks are not tested.
- Your own question is not tested live. That would need a paid server, or running the model on your computer.
- The questions are public, so future models could have seen them.
- Copying new test results into the site is a manual step.
- Law and education searches often return general models, because the specialist ones found have few users. The field then changes the warnings more than the picks.
- Field matching looks only at a model's name and tags, so a good model with a sparse listing can be missed.
- Goals are read with keywords in English, Hindi and Hindi typed in English letters. Goals in other languages need the task chosen by hand.
- Subjects are recognised from a list of about 35, in English. Others fall back to general models.
- Models without size metadata get an "Unknown" laptop estimate, even if their name suggests a size.
- The app does not say what renting a graphics card costs.
- Searches come from each visitor's own browser. Hugging Face limits how many one visitor can make in a few minutes, and the page then asks them to try again.

## Fonts

Doto and Geist are included under the SIL Open Font License. The licence files are in `public/fonts`.
