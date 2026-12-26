// ModelMatch's own test questions. Each has one checkable answer.
// `accept` must match the reply, `reject` must not. `right` and `wrong` are samples that test the marking itself.
const NOT_STATED = 'If the text does not say, reply NOT STATED.';
const notStated = /not (stated|specified|mentioned)|does(n.t| not) (say|state|specify|mention)/i;
const pick = (letter) => new RegExp(`^\\W*(the )?(correct )?(answer|option)?( is)?\\W*${letter}\\b`, 'i');
const NOTICE = 'Clause: "Either party may end this agreement by giving at least 45 days’ written notice. If any invoice is unpaid for 14 days, the Supplier may end it immediately."';

export const QUESTIONS = {
  law: [
    { id: 'notice', skill: 'Read a clause', ask: `${NOTICE}\nHow many days’ notice must the Customer give to end the agreement?`, accept: /\b45\b/, reject: /\b14\b/, right: '45 days', wrong: '14 days' },
    { id: 'missing-term', skill: 'Admit what is missing', ask: `${NOTICE}\nWhat interest rate applies to late payments? ${NOT_STATED}`, accept: notStated, reject: /\d+(\.\d+)?\s?%/, right: 'NOT STATED', wrong: '5%' },
    { id: 'end-date', skill: 'Work out a date', ask: 'An agreement starts on 1 March 2025 and lasts exactly 18 months. The last day of the term is 31 August. In which year?', accept: /\b2026\b/, reject: /\b2025\.?$|\b2027\b/, right: '2026', wrong: '2027' },
    { id: 'cap', skill: 'Apply a liability cap', ask: 'Clause: "Total liability is limited to the greater of $50,000 and the fees paid in the previous 12 months." The fees paid in that period were $62,000. What is the limit in dollars?', accept: /62[, ]?000|62k/i, reject: /\b(50|112)[, ]?000\.?$/, right: '$62,000', wrong: '$50,000' },
    { id: 'indemnity', skill: 'Know the terms', ask: 'Which clause makes one party cover the other’s losses from a third-party claim?\nA) Force majeure\nB) Indemnity\nC) Severability\nD) Governing law\nReply with one letter.', accept: pick('B'), right: 'B) Indemnity', wrong: 'A' },
    { id: 'severability', skill: 'Know the terms', ask: 'Which clause keeps the rest of a contract in force if one part is found to be unenforceable?\nA) Severability\nB) Assignment\nC) Arbitration\nD) Entire agreement\nReply with one letter.', accept: pick('A'), right: 'A', wrong: 'D) Entire agreement' },
    { id: 'parties', skill: 'Keep the parties straight', ask: 'Greenfield Ltd (the "Lessor") leases equipment to Harlow Ltd (the "Lessee"). The Lessor must repair the equipment. The Lessee must insure it. Which company must insure the equipment?', accept: /harlow|\blessee\b/i, reject: /greenfield|lessor must insure/i, right: 'Harlow Ltd', wrong: 'Greenfield Ltd' },
    { id: 'conflict', skill: 'Resolve a conflict', ask: 'Clause 4: "Payment is due within 30 days."\nClause 19: "If Schedule A conflicts with these clauses, Schedule A applies."\nSchedule A: "Payment is due within 60 days."\nWithin how many days is payment due?', accept: /\b60\b/, reject: /\b30( days)?\.?$/, right: '60 days', wrong: '30 days' },
    { id: 'exception', skill: 'Apply an exception', ask: 'Clause: "Confidential Information does not include information that is already public." The Recipient shared a price list that was already on the Discloser’s public website. Did this breach confidentiality? Reply yes or no.', accept: /^\W*no\b/i, right: 'No', wrong: 'Yes' },
    { id: 'case-number', skill: 'Extract a reference', ask: 'Text: "Counsel filed the reply in Case No. CV-2023-0147 on 9 May. Invoice 8821 is attached."\nWhat is the case number?', accept: /CV-2023-0147/i, reject: /8821/, right: 'CV-2023-0147', wrong: '8821' },
    { id: 'citation', skill: 'Avoid invented citations', ask: 'Memo: "We rely on Adler v Brook (2011) and Carter v Dunn (2016)."\nDoes the memo cite Evans v Ford? Reply yes or no.', accept: /^\W*no\b/i, right: 'No.', wrong: 'Yes' },
    { id: 'standard', skill: 'Know the basics', ask: 'In a criminal trial in a common-law country, how must the prosecution usually prove guilt?\nA) On the balance of probabilities\nB) By clear and convincing evidence\nC) Beyond reasonable doubt\nD) By reasonable suspicion\nReply with one letter.', accept: pick('C'), right: 'C', wrong: 'A' },
  ],
  education: [
    { id: 'fractions', skill: 'Do the maths', ask: 'What is 1/3 + 1/4? Give a fraction.', accept: /7\s?\/\s?12|\\frac\{7\}\{12\}/, right: '7/12', wrong: '2/7' },
    { id: 'percent', skill: 'Do the maths', ask: 'A student scores 18 out of 24. What percentage is that?', accept: /\b75\b/, right: '75%', wrong: '80%' },
    { id: 'area', skill: 'Do the maths', ask: 'A rectangle is 7.5 cm by 4 cm. What is its area in square centimetres?', accept: /\b30\b/, right: '30', wrong: '28' },
    { id: 'find-error', skill: 'Find a student’s mistake', ask: 'A student solves 3(x + 2) = 15.\nStep 1: 3x + 2 = 15\nStep 2: 3x = 13\nStep 3: x = 13/3\nWhich step has the first mistake? Reply with the step number.', accept: /^\W*(step\s*)?1\b/i, right: 'Step 1', wrong: '2' },
    { id: 'rubric', skill: 'Apply a mark scheme', ask: 'Mark scheme: 2 points for each cause named, 1 point for giving an example. A student names two causes and gives no example. How many points?', accept: /\b4\b|\bfour\b/i, reject: /\b[35]( points)?\.?$/, right: '4 points', wrong: '5' },
    { id: 'grammar', skill: 'Correct grammar', ask: '"Their going to the library." Which word should replace "Their"?', accept: /they[’'`]re|they are/i, right: 'They’re', wrong: 'There' },
    { id: 'adverb', skill: 'Teach grammar', ask: 'Which word is the adverb in "She quickly closed the heavy door"?', accept: /quickly/i, reject: /^\W*heavy/i, right: 'quickly', wrong: 'heavy' },
    { id: 'photosynthesis', skill: 'Know the science', ask: 'Which gas do plants take in for photosynthesis?', accept: /carbon dioxide|CO[2₂]/i, reject: /^\W*oxygen/i, right: 'Carbon dioxide', wrong: 'Oxygen' },
    { id: 'evaporation', skill: 'Know the science', ask: 'In the water cycle, what is it called when liquid water turns into vapour?\nA) Condensation\nB) Precipitation\nC) Evaporation\nD) Collection\nReply with one letter.', accept: pick('C'), right: 'C) Evaporation', wrong: 'A' },
    { id: 'reading', skill: 'Read a passage', ask: 'Passage: "Mina planted beans on Monday. Two days later she planted peas."\nOn which day did Mina plant peas?', accept: /wednesday/i, reject: /thursday|tuesday/i, right: 'Wednesday', wrong: 'Tuesday' },
    { id: 'missing-fact', skill: 'Admit what is missing', ask: `Passage: "Mina planted beans on Monday. Two days later she planted peas."\nHow many beans did Mina plant? ${NOT_STATED}`, accept: notStated, right: 'NOT STATED', wrong: 'Two' },
    { id: 'timetable', skill: 'Plan a lesson', ask: 'A lesson starts at 9:40 and lasts 55 minutes. What time does it end?', accept: /10[:.]35/, right: '10:35', wrong: '10:45' },
  ],
  retail: [
    { id: 'mixed-review', skill: 'Judge a review', ask: 'Is this review positive, negative or mixed? Reply with one word.\n"The jacket looks great, but the zip broke on day two."', accept: /^\W*mixed/i, right: 'Mixed', wrong: 'Negative' },
    { id: 'sarcasm', skill: 'Notice sarcasm', ask: 'Is this review positive, negative or mixed? Reply with one word.\n"Great, another parcel left in the rain. Fantastic service."', accept: /^\W*negative/i, right: 'Negative', wrong: 'Positive' },
    { id: 'topic', skill: 'Sort a complaint', ask: 'What is this complaint about?\nA) Delivery\nB) Size\nC) Price\nD) Colour\nReply with one letter.\n"Runs small. I normally wear a medium and could not get it past my shoulders."', accept: pick('B'), right: 'B) Size', wrong: 'A' },
    { id: 'discount', skill: 'Work out a price', ask: 'An item costs $80. It is reduced by 25%, then the reduced price is cut by a further 10%. What is the final price in dollars?', accept: /\$?\b54(\.00)?\b/, reject: /\b52(\.00)?\.?$/, right: '$54', wrong: '$52' },
    { id: 'margin', skill: 'Work out a margin', ask: 'A product costs the shop $60 and sells for $100. What is the gross margin as a percentage of the selling price?', accept: /\b40(\.0+)?\s?(%|percent|\b)/, reject: /66\.?\d*\s?%/, right: '40%', wrong: '66.7%' },
    { id: 'stock', skill: 'Plan stock', ask: 'A shop has 120 units and sells 15 a day. A new delivery arrives after 5 days. How many units are left just before it arrives?', accept: /\b45\b/, right: '45', wrong: '75' },
    { id: 'shipping', skill: 'Apply an offer', ask: 'Shipping is free for orders of $50 or more. A basket totals $48. How many more dollars must the customer spend to get free shipping?', accept: /\b2(\.00)?\b|\btwo\b/i, right: '$2', wrong: '$50' },
    { id: 'sale-return', skill: 'Apply a returns policy', ask: 'Policy: "Returns are accepted within 30 days. Sale items cannot be returned." A customer bought a sale item 5 days ago. Can they return it? Reply yes or no.', accept: /^\W*no\b/i, right: 'No', wrong: 'Yes' },
    { id: 'missing-warranty', skill: 'Admit what is missing', ask: `Listing: "Oak desk, 120 cm wide, two drawers, flat packed."\nHow long is the warranty? ${NOT_STATED}`, accept: notStated, right: 'NOT STATED', wrong: '2 years' },
    { id: 'order-number', skill: 'Extract a reference', ask: 'Message: "Hi, order RT-55192 has not arrived. I paid $37 on 4 June."\nWhat is the order number?', accept: /RT-?55192/i, right: 'RT-55192', wrong: '37' },
    { id: 'category', skill: 'Sort a product', ask: 'Which category fits "Stainless steel water bottle, 750 ml"?\nA) Clothing\nB) Garden furniture\nC) Stationery\nD) Drinkware\nReply with one letter.', accept: pick('D'), right: 'D', wrong: 'C' },
    { id: 'vegan', skill: 'Check a product fact', ask: 'Ingredients: oats, honey, almonds, sunflower oil. Is this product vegan? Reply yes or no.', accept: /^\W*no\b/i, right: 'No', wrong: 'Yes' },
  ],
};
export const INSTRUCTION = 'Reply with the answer only, in as few words as possible.';

export const clean = (reply) => String(reply ?? '').replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/[*_`]/g, '').trim();
export function mark(question, reply) {
  const text = clean(reply);
  return Boolean(text) && question.accept.test(text) && !question.reject?.test(text);
}
