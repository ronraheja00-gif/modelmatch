/** Tokens are pieces of words. English averages about three words for every four tokens. */
export const wordsPerSecond = (tokens) => Math.max(1, Math.round(tokens * 0.75));

/** Seconds of work for the same job, to compare models tested in the same way. Null when we did not time it. */
export const effort = (speed) => (!speed ? null : speed.tokens ? 1 / speed.tokens : speed.seconds / (speed.audio ?? 1));

/** How fast the model was when we tested it, in terms people can use. Null when we did not time it. */
export function speedText({ speed }) {
  if (!speed) return null;
  if (speed.tokens) return `Writes about ${wordsPerSecond(speed.tokens)} English ${wordsPerSecond(speed.tokens) > 1 ? 'words' : 'word'} a second`;
  if (!speed.audio) return `About ${Math.max(1, Math.round(speed.seconds))} ${Math.round(speed.seconds) > 1 ? 'seconds' : 'second'} a picture`;
  const minutes = (speed.seconds / speed.audio) * 60;
  return minutes < 1 ? 'An hour of speech in under a minute' : `An hour of speech in about ${minutes < 90 ? `${Math.round(minutes)} ${Math.round(minutes) > 1 ? 'minutes' : 'minute'}` : `${Math.round(minutes / 30) / 2} hours`}`;
}
