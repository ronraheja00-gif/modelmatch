// Tests of translation between Hindi and English. Every sentence carries facts that must survive: who, when, how many, yes or no.
// A reply is right when all of its `facts` are there and nothing in `reject` is. Wording and style are not judged.
const set = (rows) => rows.map(([id, skill, ask, right, facts, reject]) => ({ id, skill, ask, right, facts, reject }));

export const TRANSLATION = {
  'english to hindi': set([
    ['eh-hours', 'Keep the times', 'The shop opens at 10 in the morning and closes at 8 in the evening.', 'दुकान सुबह 10 बजे खुलती है और शाम 8 बजे बंद होती है।', [/दु(का|क़ा)न|शॉप|स्टोर/, /10|दस|१०/, /8|आठ|८/, /खुल/, /बंद|बन्द/]],
    ['eh-no-return', 'Keep the "not"', 'Sale items cannot be returned.', 'सेल का सामान वापस नहीं किया जा सकता।', [/नहीं|ना\b/, /वापस|लौटा|वापिस/]],
    ['eh-price', 'Keep the numbers', 'This saree costs 1,250 rupees, not 1,520.', 'इस साड़ी की कीमत 1,250 रुपये है, 1,520 नहीं।', [/सा(ड़|ड\u093c|र)ी/, /1,?250|१,?२५०/, /1,?520|१,?५२०/, /नहीं|न कि/]],
    ['eh-who', 'Keep who did what', 'The teacher gave the student a book.', 'शिक्षक ने छात्र को एक किताब दी।', [/(शिक्षक|शिक्षिका|अध्यापक|अध्यापिका|टीचर)\s*(जी)?\s*ने/, /(छात्र|विद्यार्थी|स्टूडेंट|छात्रा)\s*को/, /(किताब|पुस्तक|बुक)/]],
    ['eh-day', 'Keep the day', 'Your parcel will arrive on Thursday.', 'आपका पार्सल गुरुवार को पहुँचेगा।', [/गुरु?ू?वार|बृहस्पतिवार|वीरवार/, /पार्सल|पैकेट|पैकेज/]],
    ['eh-before', 'Keep the order of steps', 'Wash your hands before you eat.', 'खाने से पहले अपने हाथ धोएँ।', [/हाथ/, /धो/, /पहले|पूर्व/, /खा|भोजन/], /धोने से पहले/],
    ['eh-half', 'Keep the amount', 'Take half a tablet twice a day.', 'दिन में दो बार आधी गोली लें।', [/आध/, /गोली|टैबलेट|टेबलेट/, /दो बार|2 बार|दिन में दो|दो दफ/]],
    ['eh-bank', 'Choose the right meaning', 'I am going to the bank to deposit money.', 'मैं पैसे जमा करने बैंक जा रहा हूँ।', [/बैंक|बैंक/, /जमा/, /पैसे|पैसा|धन|रुपये|रकम/], /किनार|तट/],
    ['eh-unless', 'Keep the condition', 'If it rains, the match will not be played.', 'अगर बारिश हुई, तो मैच नहीं खेला जाएगा।', [/अगर|यदि/, /बारिश|वर्षा|बरसात/, /मैच|मुकाबला|मुक़ाबला/, /नहीं/]],
    ['eh-phone', 'Understand an expression', 'Please keep an eye on my bag.', 'कृपया मेरे बैग का ध्यान रखें।', [/बैग|थैल|झोल/, /ध्यान|नज़र|नजर|नज\u093cर|निगरानी|देखभाल|ख्याल|ख़्याल/]],
    ['eh-less', 'Keep a comparison', 'My brother is older than me.', 'मेरा भाई मुझसे बड़ा है।', [/भाई/, /मु(झसे|झ से)|मेरे से/, /ब(ड़|ड\u093c)[ाे]/], /छोट/],
    ['eh-count', 'Keep the count', 'Three of the seven boxes were empty.', 'सात में से तीन डिब्बे खाली थे।', [/सात|7|७/, /तीन|3|३/, /खाली|ख़ाली|रिक्त/]],
  ]),
  'hindi to english': set([
    ['he-hours', 'Keep the times', 'अस्पताल रात 9 बजे के बाद बंद रहता है।', 'The hospital is closed after 9 at night.', [/hospital/i, /\b9\b|nine/i, /clos|shut|not open/i, /after|past/i]],
    ['he-no', 'Keep the "not"', 'इस कमरे में मोबाइल फ़ोन ले जाना मना है।', 'Mobile phones are not allowed in this room.', [/phone|mobile/i, /room/i, /not allowed|prohibit|forbid|banned|not permitted|no mobile|cannot|can't|can’t|don't|do not/i]],
    ['he-price', 'Keep the numbers', 'किराया 4,500 रुपये है, बिजली का बिल अलग है।', 'The rent is 4,500 rupees, and the electricity bill is separate.', [/rent|fare|hire/i, /4[, ]?500/, /electric|power/i, /separate|extra|different|not includ|excluded|apart|additional/i]],
    ['he-who', 'Keep who did what', 'माँ ने बेटी को चिट्ठी लिखी।', 'The mother wrote a letter to her daughter.', [/moth?er|\bmom|\bmum/i, /wrote|written/i, /daughter/i, /letter|note/i], /daughter wrote/i],
    ['he-day', 'Keep the day', 'बैठक मंगलवार को नहीं, बुधवार को होगी।', 'The meeting will be on Wednesday, not Tuesday.', [/meeting/i, /wednesday/i, /tuesday/i, /not|instead|rather/i], /not (be |take place |held |happen )*(on )?wednesday/i],
    ['he-after', 'Keep the order of steps', 'दवा खाना खाने के बाद लें।', 'Take the medicine after eating.', [/medicine|medication|drug|pill/i, /after/i, /food|meal|eat|lunch|dinner/i]],
    ['he-half', 'Keep the amount', 'मुझे आधा किलो आलू और दो किलो प्याज़ चाहिए।', 'I need half a kilo of potatoes and two kilos of onions.', [/half|0\.5|500 ?g/i, /potato/i, /two|\b2\b/i, /onion/i]],
    ['he-kal', 'Use the tense to choose a meaning', 'वह कल मुंबई गया था।', 'He went to Mumbai yesterday.', [/mumbai|bombay/i, /yesterday/i], /tomorrow/i],
    ['he-if', 'Keep the condition', 'अगर ट्रेन देर से आई, तो हम टैक्सी लेंगे।', 'If the train is late, we will take a taxi.', [/\bif\b/i, /train/i, /late|delay/i, /taxi|cab/i]],
    ['he-idiom', 'Understand an expression', 'परीक्षा उसके लिए बाएँ हाथ का खेल थी।', 'The exam was very easy for him.', [/exam|test/i, /easy|easily|breeze|piece of cake|child['’]?s play|walk in the park|effortless|simple|cakewalk/i]],
    ['he-more', 'Keep a comparison', 'यह रास्ता लंबा है, लेकिन दूसरे से सुरक्षित है।', 'This road is longer, but it is safer than the other.', [/road|route|path|way/i, /long/i, /safer|more safe|more secure/i]],
    ['he-count', 'Keep the count', 'बीस में से केवल पाँच छात्र पास हुए।', 'Only five of the twenty students passed.', [/five|\b5\b/i, /twenty|\b20\b/i, /student|pupil/i, /pass/i]],
  ]),
};
