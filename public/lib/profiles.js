// Shared by the browser and the server.
export const PROFILES = [
  { id: 'retail', label: 'Retail', aliases: ['retail', 'shop', 'stores?\\b', 'e-?commerce', 'merchandis', 'supermarket', 'grocery'],
    terms: ['ecommerce', 'product', 'retail'],
    examples: ['Sort customer reviews by sentiment', 'Write product descriptions', 'Forecast weekly sales'],
    caution: 'Remove customer names, addresses and payment details before testing.' },
  { id: 'education', label: 'Education', aliases: ['educat', 'teach', 'school', 'universit', 'college', 'tutor', 'classroom'],
    terms: ['education', 'math', 'student'],
    examples: ['Draft lesson plans and quizzes', 'Transcribe recorded lectures', 'Summarise long readings'],
    caution: 'Protect student records, and do not use a model alone to grade or judge students.' },
  { id: 'law', label: 'Law', aliases: ['law\\b', 'lawyer', 'legal', 'attorney', 'solicitor', 'barrister', 'paralegal', 'litigat'],
    terms: ['legal', 'law'],
    examples: ['Search case files by meaning', 'Summarise contracts', 'Redact personal details from documents'],
    caution: 'Check every citation and clause against the source. Client files may be privileged.' },
];
const OTHER_TERMS = [
  [/health|medic|clinic|hospital|nurs|pharma/, ['medical', 'clinical'], 'Do not use a model alone for diagnosis or treatment decisions. Protect patient records.'],
  [/financ|bank|account|invest|insur/, ['finance', 'financial'], 'Check every figure. Do not use a model alone for credit or investment decisions.'],
  [/farm|agri|crop/, ['agriculture', 'plant'], null],
  [/software|developer|programm|\bit\b/, ['code'], null],
];
const STOP = new Set(['and', 'the', 'for', 'of', 'in', 'a', 'an', 'my', 'work', 'business', 'industry', 'company', 'services', 'service', 'management']);

export function resolveField(field) {
  const text = String(field ?? '').trim().toLowerCase();
  for (const p of PROFILES) if (p.aliases.some((a) => new RegExp(`\\b${a}`).test(text))) return p;
  const known = OTHER_TERMS.find(([re]) => re.test(text));
  const words = (text.match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 2 && !STOP.has(w));
  return { id: 'other', label: String(field ?? '').trim(), examples: [], terms: known ? known[1] : words.slice(0, 2),
    caution: known?.[2] ?? 'Remove private details before testing, and have someone who knows the field check the output.' };
}
