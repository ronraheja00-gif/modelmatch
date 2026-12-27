// What a goal is about, read from a fixed list. Only the search word in this file is ever sent to Hugging Face, never the goal.
// `goal` finds the subject in a person's words, in English, Hindi or Marathi, `search` is sent, `model` finds it in a model's name or tags.
// `tasks` limits a subject to tasks where a specialist model makes a real difference.
const LABELS = ['classify', 'extract', 'image-classify', 'image-detect', 'sound-classify'];
export const SUBJECTS = [
  { name: 'sentiment', goal: /sentiment|positive or negative|feeling|\breviews?\b|भावना|रिव्यू|समीक्षा|अभिप्राय/, search: 'sentiment', model: /sentiment|sst-?2/, tasks: ['classify'] },
  { name: 'emotion', goal: /emotion|\bmood|\b(angry|upset|frustrated|stressed)\b.*\b(callers?|voices?|recordings?|calls?)\b/, search: 'emotion', model: /emotion/, tasks: ['classify', 'sound-classify'] },
  { name: 'spam', goal: /spam|\bjunk|\bscam|\bfraud\w* (messages?|emails?|texts?|sms|calls?)|स्पैम|स्पॅम/, search: 'spam', model: /spam|phish|scam|fraud/, tasks: ['classify'] },
  { name: 'phishing', goal: /phish|scam/, search: 'phishing', model: /phish/, tasks: ['classify'] },
  { name: 'toxic comments', goal: /toxic|abus|hate|moderat|harass/, search: 'toxic', model: /toxic|hate/, tasks: ['classify'] },
  { name: 'AI-written text', goal: /(ai|chatgpt|machine).?(written|generated)|written by (an? )?(ai|chatgpt|machine|bot|computer)|plagiar/, search: 'ai-text-detector', model: /ai-?(text|content|generated).*detect/, tasks: ['classify'] },
  { name: 'news', goal: /\bnews\b|समाचार|बातम|बातमी/, search: 'news', model: /\bnews/, tasks: ['classify'] },
  { name: 'résumés', goal: /resume|résumé|\bcvs?\b|candidate|बायोडाटा|रिज्यूमे/, search: 'resume', model: /resume|\bcv\b/, tasks: ['classify', 'extract'] },
  { name: 'personal details', goal: /personal (data|detail|info)|\bpii\b|redact|anonymi|privacy/, search: 'pii', model: /pii|privacy-filter|deid|de-identif|personal-info/, tasks: ['extract'] },
  { name: 'medicines', goal: /drug|medicine|medication|prescription|दवा(?!खान)|औषध|\bdawa/, search: 'pharma', model: /pharma|drug|chemical|medication/, tasks: ['extract', 'classify'] },
  { name: 'genes', goal: /\bgenes?\b|genom|protein/, search: 'genomic', model: /genom|\bgene\b|protein/, tasks: ['extract', 'classify'] },
  { name: 'chemicals', goal: /chemical|compound|molecul/, search: 'chemical', model: /chem/, tasks: ['extract', 'classify'] },
  { name: 'languages', goal: /\blanguages?\b/, search: 'language-detection', model: /language-?(detect|id)|langdetect|lang-?id|voxlingua|\blid\b/, tasks: ['classify', 'sound-classify'] },
  { name: 'pests', goal: /\bpests?\b|insect/, search: 'pest', model: /pest|insect/, tasks: LABELS },
  { name: 'music genres', goal: /genre/, search: 'music-genre', model: /genre|gtzan/, tasks: ['sound-classify'] },
  { name: 'diseases', goal: /\bdiseases?\b|symptom|diagnos|illness|रोग|बीमारी|आजार|\bbima?ari/, search: 'disease', model: /disease|symptom|diagnos/, tasks: ['extract', 'classify'] },
  { name: 'sound effects', goal: /sound effects?|\bsfx\b/, search: 'sfx', model: /sfx|sound-effect/, tasks: ['music'] },
  { name: 'singing', goal: /\bsing|vocal|lyric/, search: 'singing', model: /sing(er|ing)|vocal/, tasks: ['music'] },
  { name: 'invoices', goal: /invoice|receipt|\bbills?\b|(^|\s)बिल(ों|े|ा\S*)?(\s|$)|पावत|रसीद|चालान/, search: 'invoice', model: /invoice|receipt/, tasks: ['extract'] },
  { name: 'reading text in images', goal: /\bocr\b|scan|invoice|receipt|digiti[sz]|\bforms?\b|(^|\s)बिल(ों|े|ा\S*)?(\s|$)|पावत|रसीद|स्कैन|स्कॅन/, search: 'ocr', model: /ocr|surya/, tasks: ['image-read'] },
  { name: 'handwriting', goal: /handwrit|हस्तलिखित|हस्ताक्षर|हस्तलेख|लिखावट/, search: 'handwritten', model: /handwrit/, tasks: ['image-read'] },
  { name: 'removing noise', goal: /noise|clean|hiss|echo/, search: 'enhancement', model: /enhanc|denois|noise|speech-?restor|[-_]dns/, tasks: ['audio-clean'] },
  { name: 'changing voices', goal: /\b(chang|convert|swap|turn)\w*\b.*\bvoices?\b.*\b(to|into|like)\b|voice (changer|conversion|swap)|\bvoices?\b.*\bsounds? (younger|older|deeper|higher|like)\b/, search: 'vc', model: /vc(\b|[-_\d])|voice-?(conversion|changer)/, tasks: ['audio-clean'] },
  { name: 'separating voices or instruments', goal: /separat|isolat|vocals?|instrument|\b(drums?|guitars?|bass|piano|tabla|harmonium|flute)\b/, search: 'separation', model: /separat|isolat|demix|demucs/, tasks: ['audio-clean'] },
  { name: 'removing backgrounds', goal: /./, search: 'rmbg', model: /rmbg|birefnet|background|matting|u-?2-?net/, tasks: ['background'] },
  { name: 'telling speakers apart', goal: /./, search: 'diarization', model: /diari|speaker|pyannote.segmentation/, tasks: ['speakers'] },
  { name: 'medical scans', goal: /\b(organs?|tumou?rs?|x-?rays?|mri|ct|lesions?|wounds?|patients?|ultrasound)\b/, search: 'medsam', model: /med-?sam|medical|tumou?r|organ|lesion|polyp|ultrasound|[-_](ct|mri)\b/, tasks: ['image-outline'] },
  { name: 'photos from above', goal: /satellite|aerial|drone|\broofs?\b|\bfields? (area|bound)/, search: 'satellite', model: /satellite|aerial|building|land-?cover|roof/, tasks: ['image-outline'] },
  { name: 'share prices', goal: /\b(stocks?|shares?|crypto|bitcoin|forex|currency|gold|market) ?(price|market|rate|chart|value)s?\b|\b(nifty|sensex|bitcoin|crypto|forex|trading|candlesticks?)\b/, search: 'kronos', model: /kronos|candlestick|k-line|stock|crypto/, tasks: ['forecast'] },
  { name: 'streets', goal: /\b(streets?|roads?|traffic|driving|lanes?)\b/, search: 'cityscapes', model: /cityscapes|mapillary|\broad/, tasks: ['image-outline'] },
  { name: 'distances in metres', goal: /distance|how far|met(re|er)s?\b|\bfeet\b|measur|दूरी|अंतर/, search: 'metric', model: /metric|depth-?pro|zoedepth/, tasks: ['image-depth'] },
  { name: 'making 3D shapes', goal: /./, search: '3d', model: /(?<!to-)3d(?!-(recon|vision|scene))|trellis|triposr|mesh/, tasks: ['make-3d'] },
  { name: 'fake pictures', goal: /deep ?fake|\bfake (photos?|images?|pictures?|videos?|faces?)\b|\b(photos?|images?|pictures?|videos?|faces?)\b (is|are|was|were) (fake|real|genuine)/, search: 'deepfake', model: /deep-?fake|ai-image.*detect|(fake|synthetic)/, tasks: LABELS },
  { name: 'emotions in faces', goal: /emotions?\b.*\bface|facial (emotion|expression)/, search: 'expression', model: /emotion|expression/, tasks: ['image-classify'] },
  { name: 'facial expressions', goal: /emotions?\b.*\bface|facial (emotion|expression)/, search: 'emotion', model: /emotion|expression/, tasks: ['image-classify'] },
  { name: 'faces', goal: /\bfaces?\b|facial|चेहर/, search: 'face', model: /(^|[^a-z])face(?!book)|retinaface/, tasks: LABELS },
  { name: 'helmets', goal: /helmet|hard ?hat|safety gear|\bppe\b|हेलमेट|हेल्मेट/, search: 'helmet', model: /helmet|hard-?hat|\bppe\b/, tasks: LABELS },
  { name: 'people', goal: /\b(people|persons?|pedestrian|workers|crowd|visitors)\b|(^|\s)लोग|(^|\s)लोक(ां|\s|$)|व्यक्ति|मजदूर|कामगार/, search: 'person', model: /\bperson\b|people|pedestrian|crowd/, tasks: ['image-detect'] },
  { name: 'vehicles', goal: /vehicle|\bcars?\b|traffic|truck|parking|गाड़ी|गाड़ियां|गाडी|गाड्य|वाहन/, search: 'vehicle', model: /vehicle|traffic|\bcar\b/, tasks: LABELS },
  { name: 'number plates', goal: /(number|licen[sc]e).?plates?|(नंबर|नम्बर) ?प्लेट/, search: 'license-plate', model: /licen[sc]e-?plate|anpr|alpr/, tasks: ['image-detect'] },
  { name: 'plants', goal: /plant|leaf|leaves|crop|flower|\bfasal|\bpaudh|पौध|फसल|पत्ते|पत्ती|(^|\s)पीक|(^|\s)पिका|(^|\s)झाड|(^|\s)फूल/, search: 'plant', model: /plant|leaf|flower|crop/, tasks: LABELS },
  { name: 'fish', goal: /\bfish|मछली|मछलि|मासे/, search: 'fish', model: /fish/, tasks: LABELS },
  { name: 'birds', goal: /\bbirds?\b|birdsong|पक्षी|पक्ष्य|चिड़िया/, search: 'bird', model: /bird/, tasks: LABELS },
  { name: 'food', goal: /\bfood|\bdish(es)?\b|\bmeals?\b|खाद्य|व्यंजन/, search: 'food', model: /food/, tasks: LABELS },
  { name: 'skin', goal: /\bskin\b|\bmole\b|acne|त्वचा|त्वचे/, search: 'skin', model: /skin|melanoma|acne/, tasks: LABELS },
  { name: 'X-rays', goal: /x-? ?rays?\b|pneumonia|एक्स ?-?रे/, search: 'xray', model: /x-?ray|pneumonia|\bcxr/, tasks: LABELS },
  { name: 'defects', goal: /defect|crack|scratch|dent|rust|damage|faulty|खराबी|दरार|दोष/, search: 'defect', model: /defect|crack/, tasks: LABELS },
  { name: 'tables', goal: /\btables?\b|spreadsheet/, search: 'table', model: /table-|-table/, tasks: ['image-detect'] },
  { name: 'waste', goal: /\bwaste\b|garbage|recycl|\btrash\b/, search: 'waste', model: /waste|garbage|trash/, tasks: LABELS },
  { name: 'code', goal: /\bcod(e|ing)\b|python|javascript|\bsql\b|\bbugs?\b|programm|(?<!\b(film|movie|play|drama|video|youtube|podcast|radio|sales|call|reel|a|the) )script\b/, search: 'coder', model: /cod(er|ing)\b|\bcode\b|codestral|starcoder/, tasks: ['write'] },
  { name: 'maths', goal: /\bmaths?\b|mathemat|algebra|equation|calculus|गणित/, search: 'math', model: /math/, tasks: ['write'] },
];
// Narrow purposes that a model's name gives away. They count against a model unless the goal asks for them.
const NARROW = [/smart-turn|silero|[-_]vad\b/, /depth|vggt|\/da3|\/pi3|map-anything|[dm][ua]st3r/, /sentiment|sst-?2|emotion/, /spam|phish/, /deid|de-identif|[-_]pii/, /usernames?/, /toxic|hate-?speech/, /prompt-injection|jailbreak/, /punctuat|\bsat-/, /table-transformer/, /language-(detection|id)|langdetect|lang-?id|voxlingua/,
  /bird/, /\bfish/, /food/, /skin|xray|x-ray|medical|clinical|tumou?r|disease/, /helmet|license-plate/, /ai-(generated-)?(text|image).*detect|deepfake/, /age-gender|gender|\bage\b/, /resume/, /finan|fin(bert|twit)|stock/, /clothes|fashion/,
  /crypto/, /aesthetic/, /genomic|pharma|protein|oncolog|cancer|chemical/, /llmlingua/, /kronos|candlestick/, /openmed-ner|anatomy|species|organism/, /key-?phrase/, /[/-](wtp|sat|sbd|lid)-|pos-?p?-tag|cadence/, /rmbg|birefnet|matting|modnet|\bben2\b/, /face-?pars|human-?pars/, /cityscapes|mapillary/, /voicemail|[-_]vm[-_]|accent|adult-child|[-_]amd$/, /face-?mask/];

export function findSubjects(goal, taskId) {
  const text = String(goal ?? '').normalize('NFC').toLowerCase();
  return SUBJECTS.filter((s) => s.tasks.includes(taskId) && s.goal.test(text)).slice(0, 2);
}
/** True when a model on the right subject is also tied to another, such as sentiment in financial tweets. */
export function alsoAbout(id, subjects, terms) {
  const rest = subjects.reduce((name, s) => name.replace(new RegExp(s.model, 'g'), ''), id.toLowerCase());
  return !terms.some((t) => t && rest.includes(t)) && NARROW.some((re) => re.test(rest));
}
/** True when a model is built for a narrow purpose that neither the goal nor the field mentions. */
export function offTopic(id, subjects, terms) {
  const name = id.toLowerCase();
  if (subjects.some((s) => s.model.test(name)) || terms.some((t) => t && name.includes(t))) return false;
  return NARROW.some((re) => re.test(name));
}
