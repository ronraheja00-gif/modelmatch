# Progress

Live: https://ronraheja00-gif.github.io/modelmatch/ (published from `claude/modest-faraday-8nwqlm` on every push)

## How to continue

1. Read TODO.md, DECISIONS.md and BLOCKERS.md.
2. Take the first task in TODO.md. Test it, commit it, push it.
3. The push publishes the site. Wait for "Test and publish" on GitHub, then run `npm run check:site`.

## Done before this file existed

Landing page, two question steps, live Hugging Face search, side-by-side comparison, licence and laptop rules, tests of 10 models, publishing. See PLAN.md.

## Done since
- Browser tests run on GitHub before each publish, and a job then visits the live site.
- Recommendations tried on 57 real briefs and fixed: 7 new kinds of task, subjects, translation direction, narrow models, Hindi and Hinglish goals.
- Fields outside law, education and retail show each model's total over all 36 test questions.
- Listed sizes far below what a model's name claims are treated as unknown.
- Results use each model's real files: exact compressed file, download size, and copies made by others.
- "How to run it" gives exact steps for Ollama, LM Studio, llama.cpp or Python, with copy buttons.
- "Check a model" on the landing page: any model by name or link, with fit, licence, score and run steps.
- "Copy a link to this search" brings the same answers back.
- Up to six more options below the three picks.
- Models can be saved to a list on the device.
- Copy the comparison as text, or print it on white paper.
- Accessibility: axe finds nothing on six views at two sizes, and runs before each publish.
- Speed: fonts and scripts load up front. On a slow phone the page shows in about a second and nothing moves afterwards (layout shift was 0.22).
- Shared links show a picture and a title. Wrong addresses get a proper page.
- Chat models that also read images or sound, such as Gemma 4 and Qwen3.5, are searched for writing and summarising. They were missed before.
- Healthcare, finance and software are full fields with examples and advice.
- The score table shows all fields together, the top eight first, and opens a model's check when picked.
- Up to three saved models can be compared side by side.
- Three new kinds of goal: make 3D models, tell speakers apart and find similar images. Goals about PDFs, floor plans, paintings and voices go to the right kind of model.
- Each test result links to writing samples: a customer reply, a simple explanation and a Hindi product description.
- Models that search by meaning (English and Hindi) and models that sort text have their own tests.
- Sentiment models tied to another subject, such as financial tweets, no longer come up for hotel or shop reviews.
- 22 models tested on 84 questions. Gemma 4 and Qwen3.5 now appear in results, and Hindi goals use the Hindi test.
- On a laptop without a graphics card, a compressed copy is suggested when the published size would be slow. A model and its copy no longer take two places.
- Checked about 80 more goals across fields and fixed the ones read wrongly, such as song lyrics, number plates, dubbing and matching CVs to jobs.
- Translation models for the opposite direction are left out, and runners-up whose size was not reported are read before the final choice.
- Test results for 23 search models, in English and Hindi. English-only models score 0 to 3 of 12 in Hindi, and the best multilingual one scores 12.
- Translation is tested both ways between English and Hindi, and English and Marathi.
- A check of one model can be shared as a link, which opens with the same laptop picked.
- Test questions load only when someone opens a model's answers.
- Translation results for three small translation models, both ways between English and Hindi and English and Marathi.
- Test results for 20 models that sort text. Goals such as "turn speech into text" and "answer questions about a picture" are now read correctly.
- Translation results for eight models. Goals to translate between English and Hindi or Marathi now lead to models that kept the facts in our test.
- One-way translation models get steps to run them, and weights kept only in PyTorch's older format are flagged.
- Tests of speech to text (24 recordings) and of reading pictures (12 drawings). The recordings can be played and the pictures seen beside each model's answer.
- The memory estimate for picture goals includes the separate part that sees pictures.
- The home page score table covers every kind of test: writing, search, sorting, translation, speech and pictures. Picking a model there shows that same test in its check.
- Better goal reading for editing photos, ranking resumes and matching records. Video and 3D goals now separate models that start from a picture from those that start from words, and faster copies of one video model no longer fill the list.
- Models that did well in our own test are looked up even when the Hugging Face search does not return them. More everyday goals are understood, such as reading bills or designing a sari.
- Twelve questions in Marathi for models that write, used when a goal is about Marathi.
- Speech and picture tests are being timed, so the site can say how long an hour of speech or one picture takes.
- 44 real briefs were tried again after these changes. Drug names, spam emails and background music now get models for exactly that.
- The score table can show only the models that suit a laptop with 8, 16, 32 or 64 GB of memory. A nearly full bar no longer looks full.
- The Python steps now show how to use the model, not only how to load it, and the terminal steps say how to add a picture. GitHub runs each kind on a small real model.
- Forecasting models (Chronos), models that find names and details (GLiNER) and MADLAD translation models now come with steps to run them.
- Python steps have a line to copy for installing, and say where to save and how to start the program. On phones the code uses the full width.
- Every tested writing model was timed again on one computer. The cards now show how many words a second it writes and which pick is fastest.
- Search by meaning is tested in Marathi too. bge-m3 and snowflake-arctic-embed-l-v2.0 got all 12 right.
- Goals typed in Marathi are understood, for the same kinds of task as Hindi. A model that passes our test in a language is treated as knowing it, even when its page does not say so.
- Fields and subjects are understood in Hindi and Marathi too, such as शेती, कानून or a crop disease.
- Recordings described in Hinglish now lead to models that did well in our Hindi test. The copied comparison includes the measured speed.
- Two or three models can be typed together, such as "a/b, c/d", to see them side by side. The comparison can be shared as a link.
- Python steps for speech models work on recordings longer than 30 seconds, and Qwen speech models have steps that run. Before, both stopped with an error. Picture models show how long one picture takes.
- The Python steps of 33 models suggested in trial searches were run on GitHub. Failing steps were fixed or removed (GOT-OCR, Phonon, Qwen speech, cross-encoders, older Whisper versions). Speech models show how long an hour of speech takes.
- 57 more real briefs were tried. Goals about finding names in text, recognising sounds, genres, pests, languages and AI-written text are no longer mistaken for writing. Models made for one narrow purpose, such as cancer terms, no longer show for general goals.
- Another 110 everyday goals were checked. Goals about deepfakes, cracks, waste, photo libraries, lecture videos, alt text and cleaning recordings now lead to the right kind of model.
- Steps were added for telling sounds apart (CLAP), comparing two photos and reading a line of handwriting (TrOCR). Steps that load only part of a model are no longer shown.
- Marathi speech results for 13 models are published, with a Marathi choice in the score table. The table also shows how much each model kept of a longer recording.
- Fifty more goals in Hindi, Marathi and Hinglish were checked, and 13 that led to the wrong kind of model now lead to the right one.
- Two new kinds of goal: outlining parts of an image (organs in scans, fields in satellite pictures) and judging distance in photos. Both have steps to run, checked by the workflow.
- "Stands out for" now says when a model is listed for the very subject of the goal, such as medical scans.
- New test: 25 models that pull names out of text read 12 sentences each in English, Hindi and Marathi. The scores now decide which are suggested, so several small models that got all 12 right appear, and models made for anatomy, key phrases or sentence splitting do not.
- Steps for 16 more suggested models were run. Segmentation steps now install scipy, GLiNER-X steps install stanza, and models without a file that says how to prepare a picture get no steps.
- Goals about telling speakers apart now find the main tools for it, which Hugging Face files under speech recognition, and show steps to run them. Copies of one model no longer fill all three places.
- Models that look for anything you name now come before models with a fixed list for another subject. Goals about talking characters, chemical names, floor plans and fake notes are read correctly.
- The first steps for telling speakers apart stopped with an error on an MP3, so they now ask for a WAV file. GLiNER-X shows no steps, because it needs language files fetched by hand.
- Results on the long recording were added for whisper-large-v3 and whisper-small-marathi. On Hindi, whisper-large-v3 kept 11 of 12 sentences as short clips but only 7 in one long recording.
- 16 forecasting models continue 12 number series of ours, and the results help to rank them. Steps for TimesFM were added. The score table shows the maker when two models share a name. Share price models such as Kronos are suggested first only for share prices.
- Models that read text aloud are tested in English, Hindi and Marathi, and people can play each recording. Steps for Kokoro, Supertonic, Chatterbox and Qwen3-TTS were run on a real computer. Models from faster-whisper have steps too. More Hinglish goals are read correctly.
- Memory estimates for picture and video models now count every file they need. The site used to count only the main part, for example 3 GB in place of 6.4 GB for FLUX.2 klein 4B. Kokoro and Qwen3-TTS were tested.
- VoxCPM2 and Chatterbox were tested at reading aloud. Chatterbox adds meaningless sounds after one Hindi sentence, which people can hear. Steps for BEN2 (cut out a subject) and TabSTAR (predict from a table) were run and work. The last speech results are in.
- MiniMax-Music3 showed 1.8 GB, but its text part alone is 9.2 GB. Memory now counts it. Models kept in one .ckpt file, such as TripoSR, have a size.
- ZONOS3-Mini and Indic Parler-TTS were tested at reading aloud. ZONOS3-Mini reads English well, but in Marathi it often repeats itself, and once it made no sound. The steps for FLUX.2 klein 4B with stable-diffusion.cpp were run and made a picture on a computer without a graphics card. A test for models that sort photos is being added, with steps for open_clip models.
- Models that sort photos are tested on 12 photos, with a Sorting photos tab, and the answers show each photo. Goals about prescriptions, menus in photos, rainfall, announcements, changing a voice and unusual spending now find the right kind of model. Hugging Face copies ending in -hf share the test of their original.
- For X-rays and skin, models made for them now come before popular models of everyday photos. A film script is no longer taken for code.
- Goals such as Convert Marathi speech to English text now prefer the Whisper models that translate, and the steps ask for a translation. The turbo model is marked as one that does not.
- More kinds of goal are understood: voice typing, gold rates, a quiz from a photo, numbers on a screen, fake cheques, coughs in a recording and strangers at a gate.
- 27 more everyday goals in Hindi, Marathi and Hinglish find the right kind of model, such as reading a prescription, counting customers with a camera and removing people from a photo.
- Repositories for ComfyUI show the least memory that one of each part needs. Add-ons such as ControlNet, which need another model, are no longer suggested alone.
- Goals such as Turn doctor notes into Marathi count as translation. The stable-diffusion.cpp steps ran a second time without a fault.
- The steps for Whisper models trained by others turn the short-term memory on. vasista22/whisper-hindi-small was saved with it off and did not finish in ten minutes. Now the whole check takes under three.
