// What a goal is about, read from a fixed list. Only the search word in this file is ever sent to Hugging Face, never the goal.
// `goal` finds the subject in a person's words, `search` is sent, `model` finds it in a model's name or tags.
// `tasks` limits a subject to tasks where a specialist model makes a real difference.
const LABELS = ['classify', 'extract', 'image-classify', 'image-detect', 'sound-classify'];
export const SUBJECTS = [
  { name: 'sentiment', goal: /sentiment|positive or negative|feeling|\breviews?\b/, search: 'sentiment', model: /sentiment|sst-?2/, tasks: ['classify'] },
  { name: 'emotion', goal: /emotion|\bmood/, search: 'emotion', model: /emotion/, tasks: ['classify', 'sound-classify'] },
  { name: 'spam', goal: /spam|\bjunk/, search: 'spam', model: /spam/, tasks: ['classify'] },
  { name: 'phishing', goal: /phish|scam/, search: 'phishing', model: /phish/, tasks: ['classify'] },
  { name: 'toxic comments', goal: /toxic|abus|hate|moderat|harass/, search: 'toxic', model: /toxic|hate/, tasks: ['classify'] },
  { name: 'AI-written text', goal: /(ai|chatgpt|machine).?(written|generated)|plagiar/, search: 'ai-text-detector', model: /ai-?(text|content|generated).*detect/, tasks: ['classify'] },
  { name: 'news', goal: /\bnews\b/, search: 'news', model: /\bnews/, tasks: ['classify'] },
  { name: 'résumés', goal: /resume|résumé|\bcvs?\b|candidate/, search: 'resume', model: /resume|\bcv\b/, tasks: ['classify', 'extract'] },
  { name: 'personal details', goal: /personal (data|detail|info)|\bpii\b|redact|anonymi|privacy/, search: 'pii', model: /pii|privacy-filter|deid|de-identif|personal-info/, tasks: ['extract'] },
  { name: 'medicines', goal: /drug|medicine|medication|prescription/, search: 'pharma', model: /pharma|drug|chemical|medication/, tasks: ['extract', 'classify'] },
  { name: 'diseases', goal: /\bdiseases?\b|symptom|diagnos|illness/, search: 'disease', model: /disease|symptom|diagnos/, tasks: ['extract', 'classify'] },
  { name: 'sound effects', goal: /sound effects?|\bsfx\b/, search: 'sfx', model: /sfx|sound-effect/, tasks: ['music'] },
  { name: 'singing', goal: /\bsing|vocal|lyric/, search: 'singing', model: /sing(er|ing)|vocal/, tasks: ['music'] },
  { name: 'invoices', goal: /invoice|receipt|\bbills?\b/, search: 'invoice', model: /invoice|receipt/, tasks: ['extract'] },
  { name: 'reading text in images', goal: /\bocr\b|scan|invoice|receipt|digiti[sz]|\bforms?\b/, search: 'ocr', model: /ocr|surya/, tasks: ['image-read'] },
  { name: 'handwriting', goal: /handwrit|हस्तलिखित/, search: 'handwritten', model: /handwrit/, tasks: ['image-read'] },
  { name: 'removing noise', goal: /noise|clean|hiss|echo/, search: 'enhancement', model: /enhanc|denois|noise|speech-?restor|[-_]dns/, tasks: ['audio-clean'] },
  { name: 'separating voices or instruments', goal: /separat|isolat|vocals?|instrument/, search: 'separation', model: /separat|isolat|demix|demucs/, tasks: ['audio-clean'] },
  { name: 'removing backgrounds', goal: /background/, search: 'rmbg', model: /rmbg|birefnet|background|matting|u-?2-?net/, tasks: ['background'] },
  { name: 'telling speakers apart', goal: /./, search: 'diarization', model: /diari|speaker|pyannote.segmentation/, tasks: ['speakers'] },
  { name: 'making 3D shapes', goal: /./, search: '3d', model: /(?<!to-)3d(?!-(recon|vision|scene))|trellis|triposr|mesh/, tasks: ['make-3d'] },
  { name: 'faces', goal: /\bfaces?\b|facial/, search: 'face', model: /(^|[^a-z])face(?!book)|retinaface/, tasks: LABELS },
  { name: 'helmets', goal: /helmet|hard ?hat|safety gear|\bppe\b/, search: 'helmet', model: /helmet|hard-?hat|\bppe\b/, tasks: LABELS },
  { name: 'people', goal: /\b(people|persons?|pedestrian|workers|crowd|visitors)\b/, search: 'person', model: /\bperson\b|people|pedestrian|crowd/, tasks: ['image-detect'] },
  { name: 'vehicles', goal: /vehicle|\bcars?\b|traffic|truck|parking/, search: 'vehicle', model: /vehicle|traffic|\bcar\b/, tasks: LABELS },
  { name: 'number plates', goal: /(number|licen[sc]e).?plates?/, search: 'license-plate', model: /licen[sc]e-?plate|anpr|alpr/, tasks: ['image-detect'] },
  { name: 'plants', goal: /plant|leaf|leaves|crop|flower/, search: 'plant', model: /plant|leaf|flower|crop/, tasks: LABELS },
  { name: 'fish', goal: /\bfish/, search: 'fish', model: /fish/, tasks: LABELS },
  { name: 'birds', goal: /\bbirds?\b|birdsong/, search: 'bird', model: /bird/, tasks: LABELS },
  { name: 'food', goal: /\bfood|\bdish(es)?\b|\bmeals?\b/, search: 'food', model: /food/, tasks: LABELS },
  { name: 'skin', goal: /\bskin\b|\bmole\b|acne/, search: 'skin', model: /skin|melanoma|acne/, tasks: LABELS },
  { name: 'X-rays', goal: /x-? ?rays?\b/, search: 'xray', model: /x-?ray/, tasks: LABELS },
  { name: 'defects', goal: /defect|crack|scratch|faulty/, search: 'defect', model: /defect|crack/, tasks: LABELS },
  { name: 'tables', goal: /\btables?\b|spreadsheet/, search: 'table', model: /table-|-table/, tasks: ['image-detect'] },
  { name: 'waste', goal: /\bwaste\b|garbage|recycl|\btrash\b/, search: 'waste', model: /waste|garbage|trash/, tasks: LABELS },
  { name: 'code', goal: /\bcod(e|ing)\b|python|javascript|\bsql\b|\bbugs?\b|programm|script\b/, search: 'coder', model: /cod(er|ing)\b|\bcode\b|codestral|starcoder/, tasks: ['write'] },
  { name: 'maths', goal: /\bmaths?\b|mathemat|algebra|equation|calculus/, search: 'math', model: /math/, tasks: ['write'] },
];
// Narrow purposes that a model's name gives away. They count against a model unless the goal asks for them.
const NARROW = [/smart-turn|silero|[-_]vad\b/, /depth|vggt|\/da3|\/pi3|map-anything|[dm][ua]st3r/, /sentiment|sst-?2|emotion/, /spam|phish/, /deid|de-identif|[-_]pii/, /usernames?/, /toxic|hate-?speech/, /prompt-injection|jailbreak/, /punctuation|\bsat-/, /table-transformer/, /language-detection|langdetect/,
  /bird/, /\bfish/, /food/, /skin|xray|x-ray|medical|clinical|tumou?r|disease/, /helmet|license-plate/, /ai-(generated-)?(text|image).*detect|deepfake/, /age-gender|gender|\bage\b/, /resume/, /finan|fin(bert|twit)|stock/, /clothes|fashion/];

export function findSubjects(goal, taskId) {
  const text = String(goal ?? '').toLowerCase();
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
