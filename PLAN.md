# ModelMatch plan

Recommend up to three Hugging Face models for a person's field, goal and constraints, and be plain about what is not known.

## Shape

- `public/`: the whole site, in plain HTML, CSS and JavaScript. It runs in the browser and calls Hugging Face directly.
- `public/lib/`: Hugging Face search, licence rules, laptop estimate and ranking.
- `server.js`: serves `public/` on your own computer, with an optional demo mode.
- No runtime dependencies, accounts, keys or paid services.

## Steps

1. [x] Plan and first decisions
2. [x] Task detection, field profiles, licence rules, laptop estimate, ranking, with unit tests
3. [x] Hugging Face client and server, with tests against a fake Hub
4. [x] Interface: two question steps, then a side-by-side comparison
5. [x] Browser tests on phone and computer sizes, screenshots reviewed
6. [x] README
7. [x] Check against the live Hugging Face API
8. [x] Black and white redesign
9. [x] Simpler results page
10. [x] Static version and publishing workflow for GitHub Pages
11. [x] Field tests: run real models, show their answers, use the score in ranking
12. [x] Landing page in sections, with a robot that looks towards the pointer
13. [ ] Turn on Pages in the repository settings (needs the owner)

## Design

Black first, with white kept for what matters: headings, chosen answers and the main button. No other colours.

- Colour: black `#000`, white `#FFF`, text `#E2E2E2`, muted `#9C9C9C`, control edges `#757575`, rules `#2C2C2C`.
- Type: Doto, a dot-matrix face, for headlines and verdicts. Geist for everything you read. Both are open fonts, served locally.
- The memorable part: a loss landscape, the surface a model moves down as it trains. The point moves towards the lowest place with each answer, and the surface ripples during a search. It is an illustration, not real training data.
- The memory gauge is a row of cells. Filled cells are the model, outlined cells are free memory, and striped cells are what does not fit, so no meaning depends on colour.
- Results are one comparison sheet with aligned rows. Columns stack on phones.
