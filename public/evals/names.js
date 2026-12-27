// Tests of models that pull names out of text. Each sentence lists the people, places and organisations a model must find, and nothing else counts as right.
// The people are made up. Marathi joins endings to names, so those are given without the ending.
const set = (rows) => rows.map(([id, skill, ask, person = [], place = [], organisation = []]) => {
  const names = { person, place, organisation };
  return { id, skill, ask, names, right: write(names) };
});
/** Names as one line, such as "person: Asha Kulkarni; place: Pune". */
export function write(names) {
  return Object.entries(names).filter(([, list]) => list.length).map(([kind, list]) => `${kind}: ${list.map((n) => n.replace(/[,;:]/g, ' ')).join(', ')}`).join('; ') || 'No names';
}
/** The opposite of write. */
export const read = (line) => (line === 'No names' ? {} : Object.fromEntries(line.split('; ').map((part) => { const [kind, list] = part.split(': '); return [kind, list.split(', ')]; })));

export const NAMES = {
  names: set([
    ['n-simple', 'Find a person, a place and a company', 'Asha Kulkarni joined Infosys in Pune last March.', ['Asha Kulkarni'], ['Pune'], ['Infosys']],
    ['n-two', 'Keep two people apart', 'Rahul Menon and Sara Thomas will meet the lawyer in Chennai.', ['Rahul Menon', 'Sara Thomas'], ['Chennai']],
    ['n-none', 'Notice that there are no names', 'Please send the signed contract by Monday morning.'],
    ['n-bank', 'Read a place inside a company name', 'The Bank of Baroda opened a branch in Nairobi.', [], ['Nairobi'], ['Bank of Baroda']],
    ['n-sons', 'Read a person inside a company name', 'Mehta and Sons supplied the bricks.', [], [], ['Mehta and Sons']],
    ['n-florence', 'Read a person named like a city', 'Florence Carter lives in Leeds.', ['Florence Carter'], ['Leeds']],
    ['n-initials', 'Keep initials with a name', 'J. K. Nair signed the lease for the flat in Kochi.', ['J. K. Nair'], ['Kochi']],
    ['n-apple', 'Tell a company from a fruit', 'Apple opened an office in Hyderabad, where apples cost more this year.', [], ['Hyderabad'], ['Apple']],
    ['n-hospital', 'Find all three in one line', 'The notice was sent to Ramesh Patil at Green Valley Hospital, Nashik.', ['Ramesh Patil'], ['Nashik'], ['Green Valley Hospital']],
    ['n-court', 'Read the name of a court', 'Justice Meera Iyer heard the case in the Bombay High Court.', ['Meera Iyer'], [], ['Bombay High Court']],
    ['n-lower', 'Read names without capital letters', 'priya shah paid for the tickets to jaipur.', ['priya shah'], ['jaipur']],
    ['n-april', 'Tell a person from a month', 'April Wilson left Oxfam in May.', ['April Wilson'], [], ['Oxfam']],
  ]),
  'hindi names': set([
    ['nh-simple', 'Find a person, a place and a company', 'आशा कुलकर्णी ने पिछले मार्च में पुणे की इन्फोसिस में काम शुरू किया।', ['आशा कुलकर्णी'], ['पुणे'], ['इन्फोसिस']],
    ['nh-two', 'Keep two people apart', 'राहुल मेनन और सारा थॉमस चेन्नई में वकील से मिलेंगे।', ['राहुल मेनन', 'सारा थॉमस'], ['चेन्नई']],
    ['nh-none', 'Notice that there are no names', 'कृपया सोमवार सुबह तक हस्ताक्षर किया हुआ अनुबंध भेजें।'],
    ['nh-bank', 'Read a place inside a company name', 'बैंक ऑफ बड़ौदा ने नैरोबी में नई शाखा खोली।', [], ['नैरोबी'], ['बैंक ऑफ बड़ौदा']],
    ['nh-sons', 'Read a person inside a company name', 'मेहता एंड संस ने ईंटें भेजीं।', [], [], ['मेहता एंड संस']],
    ['nh-jyoti', 'Read a person whose name is also a word', 'ज्योति शर्मा लखनऊ में रहती हैं।', ['ज्योति शर्मा'], ['लखनऊ']],
    ['nh-initials', 'Keep initials with a name', 'जे. के. नायर ने कोच्चि के फ्लैट का किराया दिया।', ['जे. के. नायर'], ['कोच्चि']],
    ['nh-apple', 'Find a company and a place', 'एप्पल ने हैदराबाद में दफ्तर खोला।', [], ['हैदराबाद'], ['एप्पल']],
    ['nh-hospital', 'Find all three in one line', 'नोटिस नासिक के ग्रीन वैली अस्पताल में रमेश पाटिल को भेजा गया।', ['रमेश पाटिल'], ['नासिक'], ['ग्रीन वैली अस्पताल']],
    ['nh-court', 'Read the name of a court', 'न्यायमूर्ति मीरा अय्यर ने मुंबई उच्च न्यायालय में मामला सुना।', ['मीरा अय्यर'], [], ['मुंबई उच्च न्यायालय']],
    ['nh-ticket', 'Find a person and a place', 'प्रिया शाह ने जयपुर के टिकट के पैसे दिए।', ['प्रिया शाह'], ['जयपुर']],
    ['nh-suraj', 'Read a person whose name is also a word', 'सूरज वर्मा ने भारतीय रेल की नौकरी छोड़ दी।', ['सूरज वर्मा'], [], ['भारतीय रेल']],
  ]),
  'marathi names': set([
    ['nm-simple', 'Find a person, a place and a company', 'आशा कुलकर्णी यांनी मार्चमध्ये पुण्यातील इन्फोसिसमध्ये काम सुरू केले.', ['आशा कुलकर्णी'], ['पुण्य'], ['इन्फोसिस']],
    ['nm-two', 'Keep two people apart', 'राहुल मेनन आणि सारा थॉमस चेन्नईत वकिलांना भेटतील.', ['राहुल मेनन', 'सारा थॉमस'], ['चेन्नई']],
    ['nm-none', 'Notice that there are no names', 'कृपया सोमवारी सकाळपर्यंत सही केलेला करार पाठवा.'],
    ['nm-bank', 'Read a place inside a company name', 'बँक ऑफ बडोदाने नैरोबीत नवीन शाखा उघडली.', [], ['नैरोबी'], ['बँक ऑफ बडोदा']],
    ['nm-sons', 'Read a person inside a company name', 'मेहता अँड सन्सने विटा पाठवल्या.', [], [], ['मेहता अँड सन्स']],
    ['nm-jyoti', 'Read a person whose name is also a word', 'ज्योती शिंदे लखनौमध्ये राहतात.', ['ज्योती शिंदे'], ['लखनौ']],
    ['nm-initials', 'Keep initials with a name', 'जे. के. नायर यांनी कोचीतील फ्लॅटचे भाडे दिले.', ['जे. के. नायर'], ['कोची']],
    ['nm-apple', 'Find a company and a place', 'ॲपलने हैदराबादमध्ये कार्यालय उघडले.', [], ['हैदराबाद'], ['ॲपल']],
    ['nm-hospital', 'Find all three in one line', 'नोटीस नाशिकच्या ग्रीन व्हॅली रुग्णालयात रमेश पाटील यांना पाठवली.', ['रमेश पाटील'], ['नाशिक'], ['ग्रीन व्हॅली रुग्णाल']],
    ['nm-court', 'Read the name of a court', 'न्यायमूर्ती मीरा अय्यर यांनी मुंबई उच्च न्यायालयात खटला ऐकला.', ['मीरा अय्यर'], [], ['मुंबई उच्च न्यायाल']],
    ['nm-ticket', 'Find a person and a place', 'प्रिया शाह यांनी जयपूरच्या तिकिटांचे पैसे दिले.', ['प्रिया शाह'], ['जयपूर']],
    ['nm-suraj', 'Read a person whose name is also a word', 'सूरज पवार यांनी भारतीय रेल्वेतील नोकरी सोडली.', ['सूरज पवार'], [], ['भारतीय रेल्वे']],
  ]),
};

// Words a model may fairly include with a name or leave out.
const TITLES = /^(the|justice|dr|mr|mrs|ms|न्यायमूर्ति|न्यायमूर्ती|यांनी|यांना)$/;
const parts = (name) => name.normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w && !TITLES.test(w));
/** Whether a model found every name under the right heading and nothing more. `found` has the same shape as a question's `names`. */
export function allFound(question, found) {
  // A hospital is an organisation at a place, so either heading is fair.
  const isHospital = (n) => /hospital|अस्पताल|रुग्णाल/i.test(n);
  const moved = (found.place ?? []).filter((n) => isHospital(n) && !/,/.test(n));
  if (moved.length) found = { ...found, place: found.place.filter((n) => !moved.includes(n)), organisation: [...(found.organisation ?? []), ...moved] };
  const same = (want, got) => want.length === got.length && want.every((w, i) => (/[\u0900-\u097F]/.test(w) ? got[i].startsWith(w) : got[i] === w));
  return Object.entries(question.names).every(([kind, list]) => {
    const got = [...new Map((found[kind] ?? []).map((n) => [parts(n).join(' '), parts(n)])).values()].filter((n) => n.length);
    return got.length === list.length && list.every((n) => got.some((g) => same(parts(n), g)));
  });
}
