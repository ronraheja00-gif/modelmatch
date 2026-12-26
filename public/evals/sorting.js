// Tests of models that sort text. Every model gets the same texts and must choose one of the set's labels.
const set = (rows) => rows.map(([id, skill, ask, right]) => ({ id, skill, ask, right, accept: { test: (text) => text === right } }));

export const SORTING = {
  sentiment: { labels: ['positive', 'negative'], questions: set([
    ['s-plain-good', 'Read a clear review', 'Lovely fabric and it arrived a day early.', 'positive'],
    ['s-plain-bad', 'Read a clear review', 'The zip broke the first time I wore it.', 'negative'],
    ['s-not-bad', 'Handle a double negative', 'Not bad at all. I would buy it again.', 'positive'],
    ['s-no-longer', 'Handle a negative', 'I cannot recommend this shop to anyone.', 'negative'],
    ['s-turn-good', 'Follow a change of mind', 'I expected cheap plastic, but it feels solid and works perfectly.', 'positive'],
    ['s-turn-bad', 'Follow a change of mind', 'The photos look beautiful, but the real thing is thin and badly stitched.', 'negative'],
    ['s-sarcasm', 'Notice sarcasm', 'Great, another charger that dies after two days. Just what I needed.', 'negative'],
    ['s-relief', 'Judge the outcome', 'My order was lost, and they sent a new one free the same day. Impressive.', 'positive'],
    ['s-quiet-bad', 'Read a complaint without strong words', 'Three weeks later I am still waiting for a reply.', 'negative'],
    ['s-quiet-good', 'Read praise without strong words', 'Two years on, it still runs like the day I bought it.', 'positive'],
    ['s-compare', 'Read a comparison', 'My old kettle was better in every way, and it cost half as much.', 'negative'],
    ['s-wish', 'Read a wish', 'My only regret is not buying it sooner.', 'positive'],
  ]) },
  sorting: { labels: ['delivery', 'refund', 'account login', 'product fault', 'billing', 'job application'], questions: set([
    ['t-late', 'Sort a customer message', 'My parcel was due on Monday and the tracking page has not changed since.', 'delivery'],
    ['t-address', 'Sort a customer message', 'The courier left it with the wrong house.', 'delivery'],
    ['t-money', 'Sort a customer message', 'I sent the shoes back ten days ago. When will I get my money?', 'refund'],
    ['t-return', 'Sort a customer message', 'It does not suit me, so I would like to return it and be paid back.', 'refund'],
    ['t-password', 'Sort a customer message', 'It says my password is wrong, and the reset email never comes.', 'account login'],
    ['t-locked', 'Sort a customer message', 'I am locked out after too many attempts to sign in.', 'account login'],
    ['t-broken', 'Sort a customer message', 'The screen flickers and then goes black after a minute.', 'product fault'],
    ['t-leak', 'Sort a customer message', 'The bottle leaks from the lid even when it is tightly closed.', 'product fault'],
    ['t-twice', 'Sort a customer message', 'You charged my card twice for the same month.', 'billing'],
    ['t-invoice', 'Sort a customer message', 'Our invoice shows the wrong tax number. Please send a corrected one.', 'billing'],
    ['t-cv', 'Sort a customer message', 'I have five years of shop experience and have attached my CV for the manager role.', 'job application'],
    ['t-interview', 'Sort a customer message', 'Thank you for the interview. Is the position still open?', 'job application'],
  ]) },
};
