# Decisions

1. **Blank screenshots.** Both attached images are 1125 x 2000 and every pixel is fully transparent. There was no layout to follow, so the "clean, modern style" fallback applies. See PLAN.md for the design.
2. **No framework or runtime dependencies.** Node's own HTTP server, `fetch` and test runner are enough. Nothing to install, nothing to pay for.
3. **A server calls Hugging Face, not the browser.** This allows caching, timeouts and testing. Answers go to our server; Hugging Face receives only search terms: a task, the field and a language. The goal text itself is never sent.
4. **Rules, not an AI, read the goal.** Keywords map a goal to a task. The page shows its reading and lets the person change it.
5. **Unknown stays unknown.** Parameter counts come only from Hub file metadata. Sizes in model names ("7B") are not used, because they are unreliable for mixture and merged models. Missing licences are never assumed to be permissive.
6. **Laptop estimate.** Memory = weights at published precision x 1.2. For text generators a 4-bit version is also estimated at 0.5 bytes per parameter x 1.2, labelled as depending on someone having published one. Usable RAM = total minus the larger of 3 GB or 25%. Usable NVIDIA memory = 90%. These are rules of thumb, not measurements.
7. **Hard limits.** Non-commercial licences are removed for commercial use. If data must stay on the device, or the budget is zero, models that do not fit are removed. "Small budget" removes models needing over 24 GB (a common single-GPU size). Fewer than three results are shown rather than bending a limit.
8. **Unknowns are ranked lower, not hidden.** They come with a visible warning.
9. **No match percentage.** The internal score only orders results. Showing it would suggest precision that does not exist. Downloads are described as popularity, not quality.
10. **Add-ons are excluded.** LoRA and adapter repositories report only their own small size and need another model. Test models and adult-tagged models are excluded too.
11. **Lessons from live searches (26 December 2026).** The first version favoured barely used models with a field word in the name, models for other languages, and several models by one author. Now a field or goal word counts for more as downloads grow, English goals push down models for other languages, and each author gets one place unless there are not enough alternatives.
12. **No silent fallback data.** If Hugging Face fails, the page says so. `npm run demo` uses invented models and shows a banner on every result.
13. **Black and white redesign.** Requested after the first version, which was green. Only the look changed. Animation runs while something is changing, then stops, and is off for people who ask their device for reduced motion.
