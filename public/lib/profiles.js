export const PROFILES = [
  { id: 'retail', label: 'Retail', aliases: ['retail', 'shop', 'stores?\\b', 'e-?commerce', 'merchandis', 'supermarket', 'grocery', 'duka+n', 'kira+na', 'दुकान', 'खुदरा', 'किराना', 'किराणा', 'व्यापार'],
    terms: ['ecommerce', 'product', 'retail'],
    examples: ['Sort customer reviews by sentiment', 'Write product descriptions', 'Forecast weekly sales'],
    caution: 'Remove customer names, addresses and payment details before testing.' },
  { id: 'education', label: 'Education', aliases: ['educat', 'teach', 'school', 'universit', 'college', 'tutor', 'classroom', 'shiksh', 'shikshan', 'sha+la\\b', 'padha+i', 'शिक्ष', 'स्कूल', 'शाळ', 'विद्यालय', 'कॉलेज', 'महाविद्यालय', 'पढ़ाई'],
    terms: ['education', 'tutor'],
    examples: ['Draft lesson plans and quizzes', 'Transcribe recorded lectures', 'Summarise long readings'],
    caution: 'Protect student records, and do not use a model alone to grade or judge students.' },
  { id: 'law', label: 'Law', aliases: ['law\\b', 'lawyer', 'legal', 'attorney', 'solicitor', 'barrister', 'paralegal', 'litigat', 'kanoon', 'kanun', 'vaki+l', 'ka+yda', 'कानून', 'क़ानून', 'वकील', 'वकिल', 'कायद', 'न्याय'],
    terms: ['legal', 'law'],
    examples: ['Search case files by meaning', 'Summarise contracts', 'Redact personal details from documents'],
    caution: 'Check every citation and clause against the source. Client files may be privileged.' },
  { id: 'healthcare', label: 'Healthcare', aliases: ['health', 'medic', 'clinic', 'hospital', 'nurs(e|ing)', 'pharma', 'doctor', 'dentist', 'swa+sthya', 'a+rogya', 'स्वास्थ्य', 'चिकित्सा', 'अस्पताल', 'डॉक्टर', 'आरोग्य', 'वैद्यकीय', 'दवाखान', 'रुग्णालय'],
    terms: ['medical', 'clinical'],
    examples: ['Summarise patient notes', 'Transcribe dictated notes', 'Draft letters to patients'],
    caution: 'Do not use a model alone for diagnosis or treatment decisions. Protect patient records.' },
  { id: 'finance', label: 'Finance', aliases: ['financ', 'bank', 'account', 'invest', 'insur', 'bookkeep', 'audit', 'tax\\b', 'hisa+b', 'वित्त', 'बैंक', 'बँक', 'लेखा', 'हिसाब', 'हिशोब', 'बीमा', 'विमा'],
    terms: ['finance', 'financial', 'finbert', 'fintwit'],
    examples: ['Read invoices and receipts', 'Sort transactions by type', 'Summarise financial reports'],
    caution: 'Check every figure. Do not use a model alone for credit or investment decisions.' },
  { id: 'software', label: 'Software', aliases: ['software', 'developer', 'programm', 'coding', 'web dev', 'it\\b', 'devops', 'engineering team', 'सॉफ्टवे', 'प्रोग्राम'],
    terms: ['code', 'coder'],
    examples: ['Write Python code', 'Explain code to a new developer', 'Search documentation by meaning'],
    caution: 'Read and test any code before you use it. Keep passwords and keys out of what you paste.' },
];
const OTHER_TERMS = [
  [/farm|agri|crop|\bkheti|\bsheti|krishi|खेती|शेती|कृषि|कृषी|किसान/, ['agriculture', 'plant'], null],
];
const STOP = new Set(['and', 'the', 'for', 'of', 'in', 'a', 'an', 'my', 'work', 'business', 'industry', 'company', 'services', 'service', 'management']);

export function resolveField(field) {
  const text = String(field ?? '').trim().normalize('NFC').toLowerCase();
  for (const p of PROFILES) if (p.aliases.some((a) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${a}`, 'u').test(text))) return p;
  const known = OTHER_TERMS.find(([re]) => re.test(text));
  const words = (text.match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 2 && !STOP.has(w));
  return { id: 'other', label: String(field ?? '').trim(), examples: [], terms: known ? known[1] : words.slice(0, 2),
    caution: known?.[2] ?? 'Remove private details before testing, and have someone who knows the field check the output.' };
}
