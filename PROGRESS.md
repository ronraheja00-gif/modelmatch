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
