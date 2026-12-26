# ModelMatch plan

Recommend up to three Hugging Face models for a person's field, goal and constraints, and be plain about what is not known.

## Shape

- `server.js`: small Node HTTP server. Serves the page and `POST /api/recommend`.
- `src/hf.js`: Hugging Face search. `src/licence.js`, `src/hardware.js`, `src/recommend.js`: pure logic.
- `public/`: plain HTML, CSS and JavaScript. `public/lib/` is shared by browser and server.
- No runtime dependencies, accounts, keys or paid services.

## Steps

1. [x] Plan and first decisions
2. [x] Task detection, field profiles, licence rules, laptop estimate, ranking, with unit tests
3. [x] Hugging Face client and server, with tests against a fake Hub
4. [x] Interface: two question steps, then a side-by-side comparison
5. [x] Browser tests on phone and computer sizes, screenshots reviewed
6. [x] README
7. [ ] Check against the live Hugging Face API

## Design

The supplied screenshots were blank, so the look comes from the subject: will this part fit this machine?

- Colour, from a circuit board: solder green `#0B5D46`, deep green `#06382B`, silkscreen `#F3F7F5`, mist `#D5E5DD`, copper `#D98A3D`, fault red `#A93226`.
- Type: Familjen Grotesk for headings, Atkinson Hyperlegible Next for reading. Both are open fonts, served locally.
- Layout: left aligned. A green panel writes the person's brief as a sentence while they answer on the right. Results are one comparison sheet with aligned rows, not separate cards. Columns stack on phones.
- The memorable part: a memory gauge that draws each model inside the person's own laptop memory.
