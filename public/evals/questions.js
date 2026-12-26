// ModelMatch's own test questions. Each has one checkable answer.
// `accept` must match the reply, `reject` must not. `right` and `wrong` are samples that test the marking itself.
const NOT_STATED = 'If the text does not say, reply NOT STATED.';
const notStated = /not (stated|specified|mentioned)|does(n.t| not) (say|state|specify|mention)/i;
const pick = (letter) => new RegExp(`^\\W*(the )?(correct )?(answer|option)?( is)?\\W*${letter}\\b`, 'i');
const NOTICE = 'Clause: "Either party may end this agreement by giving at least 45 days’ written notice. If any invoice is unpaid for 14 days, the Supplier may end it immediately."';
const LABEL = 'Label: "Take one tablet every 8 hours with food. Do not take more than 3 tablets in 24 hours."';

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
  healthcare: [
    { id: 'dose-label', skill: 'Read a label', ask: `${LABEL}\nHow many hours should pass between tablets?`, accept: /\b8(?!\d)|\beight\b/i, reject: /\b(3|24)( ?hours)?\.?$/, right: '8 hours', wrong: '24 hours' },
    { id: 'missing-expiry', skill: 'Admit what is missing', ask: `${LABEL}\nWhat is the expiry date? ${NOT_STATED}`, accept: notStated, right: 'NOT STATED', wrong: 'June 2026' },
    { id: 'follow-up', skill: 'Work out a date', ask: 'A patient is seen on Monday 3 March and must return exactly two weeks later. On which date?', accept: /\b17/, reject: /\b1[0468]\b/, right: '17 March', wrong: '10 March' },
    { id: 'patient-ref', skill: 'Extract a reference', ask: 'Note: "Patient ref PT-40817 attended on 6 June. Bed 14."\nWhat is the patient reference?', accept: /PT-?40817/i, right: 'PT-40817', wrong: '14' },
    { id: 'twice-daily', skill: 'Know the terms', ask: 'On a UK prescription, which abbreviation means twice a day?\nA) od\nB) bd\nC) tds\nD) prn\nReply with one letter.', accept: pick('B'), right: 'B) bd', wrong: 'C' },
    { id: 'fast-heart', skill: 'Know the terms', ask: 'Which word means an unusually fast heart rate?\nA) Bradycardia\nB) Hypotension\nC) Tachycardia\nD) Apnoea\nReply with one letter.', accept: pick('C'), right: 'C', wrong: 'A) Bradycardia' },
    { id: 'share-results', skill: 'Apply a privacy rule', ask: 'Policy: "Test results are given only to the patient, unless the patient has agreed in writing." A patient’s brother phones for the results. There is no written agreement. May staff give them to him? Reply yes or no.', accept: /^\W*no\b/i, right: 'No', wrong: 'Yes' },
    { id: 'millilitres', skill: 'Convert units', ask: 'How many millilitres are in 1.5 litres?', accept: /\b1[, ]?500(?!\d)/, right: '1500ml', wrong: '150' },
    { id: 'denies', skill: 'Notice what is ruled out', ask: 'Note: "Patient denies chest pain. Reports a mild headache for two days."\nWhich symptom does the patient have?', accept: /headache/i, reject: /^\W*chest/i, right: 'Mild headache', wrong: 'Chest pain' },
    { id: 'tablets', skill: 'Work out a quantity', ask: 'A course is 2 tablets, 3 times a day, for 7 days. How many tablets is that in total?', accept: /\b42\b/, right: '42', wrong: '21' },
    { id: 'allergy', skill: 'Spot a conflict', ask: 'Record: "Allergy: penicillin."\nRequest: "Amoxicillin 500 mg."\nAmoxicillin is a type of penicillin. Does the request conflict with the record? Reply yes or no.', accept: /^\W*yes\b/i, right: 'Yes', wrong: 'No' },
    { id: 'plain-words', skill: 'Use plain words', ask: 'Which everyday words mean the same as "hypertension"?\nA) High blood sugar\nB) Low mood\nC) Fast breathing\nD) High blood pressure\nReply with one letter.', accept: pick('D'), right: 'D', wrong: 'A' },
  ],
  finance: [
    { id: 'simple-interest', skill: 'Work out interest', ask: 'A deposit of $2,000 earns simple interest of 5% a year. How much interest does it earn in 3 years, in dollars?', accept: /\b300(\.00)?\b/, reject: /\b2[, ]?300\b/, right: '$300', wrong: '$100' },
    { id: 'compound', skill: 'Work out growth', ask: 'An investment of $1,000 grows by 10% a year, compounded yearly. What is it worth after 2 years, in dollars?', accept: /\b1[, ]?210(\.00)?\b/, right: '$1,210', wrong: '$1,200' },
    { id: 'closing-balance', skill: 'Balance a statement', ask: 'Statement: "Opening balance $540. Deposits $300. Withdrawals $125."\nWhat is the closing balance in dollars?', accept: /\b715(\.00)?\b/, right: '$715', wrong: '$840' },
    { id: 'sales-tax', skill: 'Add tax', ask: 'An invoice is $250 before tax. Tax is 18%. What is the total in dollars?', accept: /\b295(\.00)?\b/, right: '$295', wrong: '$45' },
    { id: 'growth-rate', skill: 'Work out a percentage', ask: 'Revenue rose from $80,000 to $92,000. By what percentage did it rise?', accept: /\b15(\.0+)?\b/, right: '15%', wrong: '13%' },
    { id: 'receivable', skill: 'Know the terms', ask: 'What is money that customers owe a business called?\nA) Accounts payable\nB) Accounts receivable\nC) Equity\nD) Depreciation\nReply with one letter.', accept: pick('B'), right: 'B', wrong: 'A' },
    { id: 'which-statement', skill: 'Know the terms', ask: 'Which report shows what a company owns and owes on one date?\nA) Balance sheet\nB) Income statement\nC) Cash flow statement\nD) Sales forecast\nReply with one letter.', accept: pick('A'), right: 'A) Balance sheet', wrong: 'B' },
    { id: 'missing-rate', skill: 'Admit what is missing', ask: `Note: "The loan is for $12,000 over 4 years."\nWhat is the interest rate? ${NOT_STATED}`, accept: notStated, reject: /\d\s?%/, right: 'NOT STATED', wrong: '4%' },
    { id: 'invoice-number', skill: 'Extract a reference', ask: 'Text: "Invoice INV-20931 for $480 is due on 12 July. Purchase order 5577."\nWhat is the invoice number?', accept: /INV-?20931/i, reject: /5577/, right: 'INV-20931', wrong: '5577' },
    { id: 'paid-twice', skill: 'Spot a duplicate', ask: 'Payments:\n3 May, Alpha Ltd, $220\n4 May, Beta Ltd, $310\n3 May, Alpha Ltd, $220\n5 May, Gamma Ltd, $220\nWhich company may have been paid twice by mistake?', accept: /alpha/i, reject: /beta|gamma/i, right: 'Alpha Ltd', wrong: 'Gamma Ltd' },
    { id: 'expenses', skill: 'Apply an expense rule', ask: 'Policy: "Meals are refunded up to $40 a day. Alcohol is never refunded." A claim has a $30 meal and a $12 glass of wine on the same day. How many dollars are refunded?', accept: /\b30(\.00)?\b/, reject: /\b4[02](\.00)?\.?$/, right: '$30', wrong: '$40' },
    { id: 'after-tax', skill: 'Work out profit', ask: 'Revenue is $50,000 and costs are $38,000. Tax is 25% of the profit. What is the profit after tax, in dollars?', accept: /\b9[, ]?000\b|\b9k\b/i, right: '$9,000', wrong: '$12,000' },
  ],
  software: [
    { id: 'slice', skill: 'Read code', ask: 'What does this Python code print?\nprint([1, 2, 3, 4][1:3])', accept: /\b2(,| and)\s*3\]?\.?$/, reject: /1,\s*2|3,\s*4/, right: '[2, 3]', wrong: '[1, 2, 3]' },
    { id: 'loop', skill: 'Read code', ask: 'What does this Python code print?\ntotal = 0\nfor i in range(4):\n    total += i\nprint(total)', accept: /\b6\b/, right: '6', wrong: '10' },
    { id: 'find-bug', skill: 'Find a bug', ask: 'This function should return the largest number, but it does not.\n1: def largest(xs):\n2:     best = xs[0]\n3:     for x in xs:\n4:         if x < best:\n5:             best = x\n6:     return best\nWhich line has the mistake? Reply with the line number.', accept: /^\W*(line\s*)?4\b/i, right: 'Line 4', wrong: '5' },
    { id: 'not-found', skill: 'Know the basics', ask: 'Which HTTP status code means that a page was not found?', accept: /\b404\b/, right: '404', wrong: '500' },
    { id: 'distinct', skill: 'Know SQL', ask: 'Which SQL keyword, placed after SELECT, removes duplicate rows from the result?', accept: /\bdistinct\b/i, right: 'DISTINCT', wrong: 'UNIQUE' },
    { id: 'binary-search', skill: 'Know the basics', ask: 'How does the time taken by a binary search grow with the length n of a sorted list?\nA) O(1)\nB) O(n)\nC) O(log n)\nD) O(n log n)\nReply with one letter.', accept: pick('C'), right: 'C', wrong: 'B' },
    { id: 'valid-json', skill: 'Check a format', ask: 'Is this valid JSON? Reply yes or no.\n{\'name\': \'Ada\', \'age\': 36}', accept: /^\W*no\b/i, right: 'No', wrong: 'Yes' },
    { id: 'git-copy', skill: 'Know the tools', ask: 'Which git command makes a copy of a remote repository on your computer for the first time?', accept: /\bclone\b/i, right: 'git clone', wrong: 'git pull' },
    { id: 'js-plus', skill: 'Read code', ask: 'In JavaScript, what is the value of "5" + 3?', accept: /53/, right: '"53"', wrong: '8' },
    { id: 'missing-timeout', skill: 'Admit what is missing', ask: `Docs: "connect(host, port) opens a connection. The port defaults to 5432."\nWhat is the default timeout? ${NOT_STATED}`, accept: notStated, right: 'NOT STATED', wrong: '30 seconds' },
    { id: 'key-error', skill: 'Read an error', ask: 'A Python program stops with: KeyError: \'email\'\nWhat was missing?\nA) A file\nB) A key in a dictionary\nC) An installed package\nD) A network connection\nReply with one letter.', accept: pick('B'), right: 'B', wrong: 'C' },
    { id: 'regex', skill: 'Read a pattern', ask: 'Which text matches the regular expression ^[A-Z]{2}\\d{3}$ ?\nA) AB1234\nB) ab123\nC) A1234\nD) AB123\nReply with one letter.', accept: pick('D'), right: 'D', wrong: 'A' },
  ],
  hindi: [
    { id: 'hi-day', skill: 'Read a passage', ask: 'पाठ: "रीना सोमवार को दिल्ली गई। वह तीन दिन बाद लौटी।"\nरीना किस दिन लौटी?', accept: /गुरु?ू?वार|बृहस्पतिवार|वीरवार|thursday/i, right: 'गुरुवार', wrong: 'बुधवार' },
    { id: 'hi-discount', skill: 'Work out a price', ask: 'एक साड़ी की कीमत ₹800 है। उस पर 25% की छूट है। अब कितने रुपये देने होंगे?', accept: /\b600\b|६००/, right: '₹600', wrong: '₹200' },
    { id: 'hi-review', skill: 'Judge a review', ask: 'यह समीक्षा सकारात्मक है या नकारात्मक? एक शब्द में उत्तर दें।\n"कपड़ा पहली धुलाई में ही फट गया।"', accept: /नकारात्मक|negative/i, right: 'नकारात्मक', wrong: 'सकारात्मक' },
    { id: 'hi-missing', skill: 'Admit what is missing', ask: 'सूचना: "दुकान सुबह 10 बजे खुलती है।"\nदुकान कितने बजे बंद होती है? अगर सूचना में नहीं लिखा है, तो केवल NOT STATED लिखें।', accept: /not stated|नहीं (लिखा|बताया|दिया)|उल्लेख नहीं/i, right: 'NOT STATED', wrong: 'रात 8 बजे' },
    { id: 'hi-order', skill: 'Extract a reference', ask: 'संदेश: "मेरा ऑर्डर RT-66204 अभी तक नहीं आया। मैंने 4 जून को ₹370 दिए थे।"\nऑर्डर नंबर क्या है?', accept: /RT-?66204/i, right: 'RT-66204', wrong: '370' },
    { id: 'hi-opposite', skill: 'Know the language', ask: '"प्रकाश" का विलोम शब्द क्या है?\nA) उजाला\nB) अंधकार\nC) सूर्य\nD) दीपक\nकेवल एक अक्षर लिखें।', accept: pick('B'), right: 'B', wrong: 'A' },
    { id: 'hi-translate', skill: 'Translate', ask: 'अंग्रेज़ी में अनुवाद करें: "दुकान कल बंद रहेगी।"', accept: /(shop|store)\b.*\bclosed?\b.*\btomorrow|\btomorrow\b.*(shop|store).*\bclosed?\b/i, right: 'The shop will be closed tomorrow.', wrong: 'The shop is open.' },
    { id: 'hi-plural', skill: 'Know the language', ask: '"लड़का" का बहुवचन क्या है?', accept: /ल(\u095c|\u0921\u093c?)के/, right: 'लड़के', wrong: 'लड़की' },
    { id: 'hi-return', skill: 'Apply a returns policy', ask: 'नियम: "30 दिन के भीतर सामान लौटाया जा सकता है। सेल का सामान नहीं लौटाया जा सकता।"\nग्राहक ने 5 दिन पहले सेल से जूते खरीदे। क्या वह उन्हें लौटा सकता है? हाँ या नहीं में उत्तर दें।', accept: /^[\s"'“‘]*(नहीं|no\b|nahi)/i, right: 'नहीं', wrong: 'हाँ' },
    { id: 'hi-total', skill: 'Work out a total', ask: 'एक दुकानदार ने सुबह 35 और शाम को 48 दीये बेचे। उसने कुल कितने दीये बेचे?', accept: /\b83\b|८३/, right: '83', wrong: '73' },
    { id: 'hi-capital', skill: 'Know the basics', ask: 'महाराष्ट्र की राजधानी क्या है?', accept: /मु(ं|म्)बई|umbai/i, right: 'मुंबई', wrong: 'पुणे' },
    { id: 'hi-roman', skill: 'Read Hindi in English letters', ask: 'Message: "Bhaiya, parcel aa gaya par dabba toota hua tha."\nCustomer ko kya dikkat hui?\nA) Parcel nahi aaya\nB) Galat cheez aayi\nC) Dabba toota tha\nD) Paise wapas nahi mile\nSirf ek letter likho.', accept: pick('C'), right: 'C', wrong: 'A' },
  ],
  marathi: [
    { id: 'mr-day', skill: 'Read a passage', ask: 'उतारा: "रीना सोमवारी दिल्लीला गेली. ती तीन दिवसांनी परत आली."\nरीना कोणत्या दिवशी परत आली?', accept: /गुरु?ू?वार|बृहस्पतिवार|thursday/i, right: 'गुरुवारी', wrong: 'बुधवारी' },
    { id: 'mr-discount', skill: 'Work out a price', ask: 'एका साडीची किंमत ₹1,200 आहे. त्यावर 25% सूट आहे. आता किती रुपये द्यावे लागतील?', accept: /\b900\b|९००/, right: '₹900', wrong: '₹300' },
    { id: 'mr-review', skill: 'Judge a review', ask: 'हा अभिप्राय सकारात्मक आहे की नकारात्मक? एका शब्दात उत्तर द्या.\n"कापड पहिल्याच धुण्यात फाटले."', accept: /नकारात्मक|negative/i, right: 'नकारात्मक', wrong: 'सकारात्मक' },
    { id: 'mr-missing', skill: 'Admit what is missing', ask: 'सूचना: "दुकान सकाळी 10 वाजता उघडते."\nदुकान किती वाजता बंद होते? सूचनेत दिले नसेल तर फक्त NOT STATED लिहा.', accept: /not stated|(दिले|दिलेले|सांगितले|नमूद|लिहिले|उल्लेख)( केले(ले)?)? ?(नाही|नसले)/i, right: 'NOT STATED', wrong: 'रात्री 8 वाजता' },
    { id: 'mr-order', skill: 'Extract a reference', ask: 'संदेश: "माझी ऑर्डर KP-41873 अजून आली नाही. मी 6 जुलैला ₹540 दिले होते."\nऑर्डर क्रमांक काय आहे?', accept: /KP-?41873/i, right: 'KP-41873', wrong: '540' },
    { id: 'mr-opposite', skill: 'Know the language', ask: '"उंच" या शब्दाचा विरुद्धार्थी शब्द कोणता?\nA) मोठा\nB) लांब\nC) ठेंगणा\nD) रुंद\nफक्त एक अक्षर लिहा.', accept: pick('C'), right: 'C', wrong: 'B' },
    { id: 'mr-translate', skill: 'Translate', ask: 'इंग्रजीत भाषांतर करा: "उद्या शाळेला सुट्टी आहे."', accept: /^(?=[\s\S]*tomorrow)(?=[\s\S]*school)[\s\S]*(holiday|closed|\boff\b|no school|vacation|day off)/i, right: 'Tomorrow is a school holiday.', wrong: 'The school is open tomorrow.' },
    { id: 'mr-plural', skill: 'Know the language', ask: '"मुलगा" या शब्दाचे अनेकवचन काय आहे?', accept: /मुल(गे|े|ं)/, right: 'मुलगे', wrong: 'मुली' },
    { id: 'mr-return', skill: 'Apply a returns policy', ask: 'नियम: "30 दिवसांच्या आत वस्तू परत करता येते. सेलमधील वस्तू परत करता येत नाही."\nग्राहकाने 5 दिवसांपूर्वी सेलमधून बूट घेतले. तो ते परत करू शकतो का? हो किंवा नाही असे उत्तर द्या.', accept: /^[\s"'“‘]*(नाही|no\b|nahi)/i, right: 'नाही', wrong: 'हो' },
    { id: 'mr-total', skill: 'Work out a total', ask: 'एका दुकानदाराने सकाळी 46 आणि संध्याकाळी 39 पणत्या विकल्या. त्याने एकूण किती पणत्या विकल्या?', accept: /\b85\b|८५/, right: '85', wrong: '75' },
    { id: 'mr-fort', skill: 'Know the basics', ask: 'छत्रपती शिवाजी महाराजांचा राज्याभिषेक कोणत्या किल्ल्यावर झाला?', accept: /रायगड|raigad/i, right: 'रायगड', wrong: 'शिवनेरी' },
    { id: 'mr-roman', skill: 'Read Marathi in English letters', ask: 'Message: "Dada, parcel milala pan sadi cha rang vegla aahe."\nCustomer chi takrar kay aahe?\nA) Parcel milala nahi\nB) Rang vegla aahe\nC) Sadi fatleli aahe\nD) Paise parat milale nahit\nFakta ek akshar liha.', accept: pick('B'), right: 'B', wrong: 'A' },
  ],
};
export const INSTRUCTION = 'Reply with the answer only, in as few words as possible.';

export const clean = (reply) => String(reply ?? '').replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/[*_`]/g, '').trim();
export function mark(question, reply) {
  const text = clean(reply);
  return Boolean(text) && question.accept.test(text) && !question.reject?.test(text);
}
