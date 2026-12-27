// Tests of speech to text. A computer voice reads each sentence, and the written words must keep its facts.
// Small spelling slips pass when the meaning stays clear. The recordings are in evals/speech/, made by evals/speech-audio.py. "noise" marks the ones with a steady rumble mixed in behind the voice.
const set = (rows) => rows.map(([id, skill, ask, facts, noise]) => ({ id, skill, ask, right: ask, facts, noise: noise === 'noise' }));

export const SPEECH = {
  speech: set([
    ['a-time', 'Hear a time', 'The meeting is at half past four on Thursday.', [/half past four|4[:.]30|four thirty/i, /thursday/i]],
    ['a-price', 'Hear a price', 'The total comes to two thousand four hundred and fifty rupees.', [/2[, ]?450|two thousand,? four hundred,? (and )?fifty/i, /rup[ie]e?s?|₹|\brs\b/i]],
    ['a-not', 'Hear the "not"', 'Please do not send the parcel before Monday.', [/do not|don['’]?t/i, /parcel/i, /before monday/i]],
    ['a-phone', 'Hear digits in order', 'The order number is seven three zero, nine one five.', [/7\D*3\D*0\D*9\D*1\D*5|seven\W+three\W+(zero|oh)\W+nine\W+one\W+five/i]],
    ['a-dose', 'Hear an amount', 'Take one tablet of fifty milligrams after breakfast.', [/\b(one|1|a) tablet/i, /(50|fifty)\s?-?(mill?[io]gram|mg)/i, /after breakfast/i]],
    ['a-names', 'Hear Indian names', 'Priya and Arjun will travel from Nashik to Pune.', [/pri+ya/i, /arj[ua]n/i, /nas+h?i[kc]/i, /pun[ea]|poona/i]],
    ['a-sound', 'Tell similar words apart', 'She bought fifteen chairs, not fifty.', [/(fifteen|15) chairs/i, /not (fifty|50)/i]],
    ['a-date', 'Hear a date', 'The lease ends on the twenty first of August.', [/lease/i, /\b21(st)?\b|twenty[- ]first/i, /august/i]],
    ['a-busy', 'Hear over noise', 'Two of the lights in the kitchen are broken.', [/\b(two|2) of the lights/i, /kitchen/i, /broken/i], 'noise'],
    ['a-bus', 'Hear over noise', 'The bus to the airport leaves from gate nine.', [/bus/i, /airport/i, /gate (nine|9)/i], 'noise'],
    ['a-return', 'Hear over noise', 'I want to return this jacket because the zip is stuck.', [/return/i, /jacket/i, /zip/i, /stuck/i], 'noise'],
    ['a-call', 'Hear over noise', 'Call the bank before five and ask about the loan.', [/call the bank/i, /before (five|5)/i, /loan/i], 'noise'],
  ]),
  'hindi speech': set([
    ['ah-time', 'Hear a time', 'दुकान सुबह दस बजे खुलती है।', [/दुकान|दुक़ान/, /सुबह/, /दस|10|१०/, /खुल/]],
    ['ah-price', 'Hear a price', 'इस साड़ी की कीमत दो हज़ार पाँच सौ रुपये है।', [/सा[डड़र]़?ी/, /2[, ]?500|२,?५००|दो हज़?ार,? (पाँ|पां|पा)च स[ौो]/, /र[ुू]|₹/]],
    ['ah-not', 'Hear the "not"', 'आज डॉक्टर अस्पताल में नहीं हैं।', [/आज/, /अस्?पि?ताल|हॉस्पिटल/, /नहीं|नही/]],
    ['ah-day', 'Hear a day', 'मेरी परीक्षा अगले शुक्रवार को है।', [/पर[िी]क्षा/, /अगले/, /शुक्रवार/]],
    ['ah-amount', 'Hear an amount', 'मुझे तीन किलो चावल और एक किलो दाल चाहिए।', [/(तीन|3|३) ?(किलो|kg)/, /चावल/, /(एक|1|१) ?(किलो|kg)/, /दाल/]],
    ['ah-names', 'Hear names', 'राहुल और सीमा नासिक से मुंबई जा रहे हैं।', [/राहुल/, /सीमा/, /ना[सश]ि?ी?क/, /मु(ं|म्)बई/]],
    ['ah-after', 'Hear the order of steps', 'खाना खाने के बाद हाथ धो लो।', [/खाने के बाद/, /हा[थत]/, /धो/]],
    ['ah-count', 'Hear a count', 'क्लास में चालीस बच्चे हैं।', [/क्लास|कक्षा/, /चालि?ी?स|40|४०/, /बच्चे/]],
    ['ah-train', 'Hear over noise', 'ट्रेन दो घंटे देर से आएगी।', [/ट्रेन|ट्रैन/, /(दो|2|२) (घ[ंणन]्?[टत])/, /देर/], 'noise'],
    ['ah-water', 'Hear over noise', 'कल पूरे शहर में पानी नहीं आएगा।', [/कल/, /शहर/, /पानी/, /नहीं|नही/], 'noise'],
    ['ah-phone', 'Hear over noise', 'मेरा फ़ोन पानी में गिर गया।', [/फ़?ोन|फोन|फ़ोन/, /पानी/, /ग[िे]र/], 'noise'],
    ['ah-pay', 'Hear over noise', 'किराया पाँच तारीख तक देना है।', [/किराया/, /पाँच|पांच|पाच|5|५/, /तार[िी][खक]/], 'noise'],
  ]),
  'marathi speech': set([
    ['am-time', 'Hear a time', 'बैठक गुरुवारी दुपारी चार वाजता आहे.', [/ब[ैे]ठक/, /ग[ुू]र्?[ुू]? ?वार/, /चार|4|४/]],
    ['am-price', 'Hear a price', 'या साडीची किंमत दोन हजार रुपये आहे.', [/साड़?[ीि]/, /(दोन|2|२) ?हा?ज़?ार|2[, ]?000|२,?०००/, /र[ुू]प|₹/]],
    ['am-not', 'Hear the "not"', 'आज दुकान उघडे नाही.', [/आज/, /द[ुू]कान/, /[उओ][घग]ड/, /ना?ह[ीि]/]],
    ['am-day', 'Hear a day', 'माझी परीक्षा पुढच्या सोमवारी आहे.', [/पर[ीि]क्षा/, /प[ुू][ढड]़?च/, /सोमवा?र/]],
    ['am-amount', 'Hear an amount', 'मला तीन किलो तांदूळ आणि एक किलो डाळ हवी आहे.', [/(त[ीि]न|3|३) ?(क[िी]लो|kg)/, /ता(ं|न्?)?द[ुू][ळलड]/, /(एक|1|१) ?(क[िी]लो|kg)/, /डा[ळल]/]],
    ['am-names', 'Hear names', 'राहुल आणि सीमा नाशिकहून पुण्याला जात आहेत.', [/रा?ह[ुू]ल/, /स[ीि] ?मा/, /ना[शस][िी] ?क/, /प[ुू][णन](्?या|े)/]],
    ['am-after', 'Hear the order of steps', 'जेवण झाल्यावर हात धुवा.', [/जेव[णन]/, /[झज]ाल(्या|ा ?वर)/, /हा[तथ]/, /ध[ुू][वआ]/]],
    ['am-count', 'Hear a count', 'वर्गात चाळीस मुले आहेत.', [/वर्ग/, /चा[ळलड][ीि]स|40|४०/, /म[ुू]ल/]],
    ['am-train', 'Hear over noise', 'रेल्वे दोन तास उशिरा येईल.', [/रेल्?वे/, /(दोन|2|२) तास/, /उ[शष][िीे]र/], 'noise'],
    ['am-water', 'Hear over noise', 'उद्या शहरात पाणी येणार नाही.', [/उद्या/, /शहर/, /पा[णन][ीि]/, /ना?ह[ीि]/], 'noise'],
    ['am-phone', 'Hear over noise', 'माझा फोन पाण्यात पडला.', [/फ़?ोन|फोन/, /पा[णन]्?या/, /पडल/], 'noise'],
    ['am-pay', 'Hear over noise', 'भाडे पाच तारखेपर्यंत द्यायचे आहे.', [/भाड़?/, /पाच|5|५/, /ता?र्?[खक]े/], 'noise'],
  ]),
};

// The same sentences for models that read aloud. whisper-large-v3 writes down what it hears in their recordings, and the same facts must be there.
const say = (skill) => ({ 'Hear over noise': 'Read a longer sentence clearly', 'Tell similar words apart': 'Keep similar words apart' })[skill] ?? skill.replace(/^Hear/, 'Say');
export const READING = Object.fromEntries(Object.entries(SPEECH).map(([field, list]) => [field.replace('speech', 'reading'), list.map((q) => ({ ...q, skill: say(q.skill) }))]));
export const recordingOf = (repo, id) => `evals/reading/${repo.replace('/', '--')}/${id}.mp3`;
