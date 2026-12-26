// "Thinking" indicator: a 7 by 7 grid of lights beside words that brighten from left to right.
// The browser runs every light with one CSS animation. Only the start time differs, and that draws the pattern.
const SIZE = 7;
const MID = (SIZE - 1) / 2;
const PATTERNS = {
  // A ring that grows from the centre and turns square as it reaches the edge.
  ring: (x, y) => Math.cbrt(Math.abs(x) ** 3 + Math.abs(y) ** 3) / 4.4,
  // Two curved arms that turn around the centre.
  spiral: (x, y) => Math.atan2(y, x) / Math.PI + 1 + Math.hypot(x, y) * 0.14,
};
const node = (tag, className) => Object.assign(document.createElement(tag), { className });
const startAt = (n, turn) => { n.style.setProperty('--at', String(Math.round((turn % 1) * 1000) / 1000 - 1)); return n; };

/** Decoration only: say what is happening to screen readers separately. */
export function thinking(text, pattern = 'ring') {
  const grid = node('span', `lights ${pattern}`);
  for (let i = 0; i < SIZE * SIZE; i++) grid.append(startAt(node('i', ''), PATTERNS[pattern]((i % SIZE) - MID, Math.floor(i / SIZE) - MID)));
  const words = node('span', 'glow');
  words.append(...[...text].map((letter, i) => Object.assign(startAt(node('span', ''), (i / text.length) * 0.75), { textContent: letter })));
  const all = node('span', 'thinking');
  all.setAttribute('aria-hidden', 'true');
  all.append(grid, words);
  return all;
}
