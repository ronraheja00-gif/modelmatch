// Shared by the browser and the server. Order matters: earlier tasks win ties.
export const TASKS = [
  { id: 'speech-to-text', label: 'Turn speech into text', tags: ['automatic-speech-recognition'],
    keywords: ['transcri', 'speech to text', 'dictation', 'subtitle', 'caption video', 'meeting notes', 'voice notes', 'recordings?\\b'],
    note: 'Test it on your own recordings. Accents and background noise change accuracy.' },
  { id: 'text-to-speech', label: 'Read text aloud', tags: ['text-to-speech'],
    keywords: ['text to speech', 'read aloud', 'read .*aloud', 'voice ?over', 'narrat', 'audiobook'],
    note: 'Get permission before copying anyone’s voice.' },
  { id: 'translation', label: 'Translate text', tags: ['translation'],
    keywords: ['translat'], note: 'Many translation models cover a single language pair. Check it handles yours, in the right direction.' },
  { id: 'forecast', label: 'Forecast numbers', tags: ['time-series-forecasting'],
    keywords: ['forecast', 'predict (sales|demand|stock|revenue|attendance|price)', 'time series', 'demand planning'],
    note: 'Compare it with a simple baseline, such as last year’s figures, before relying on it.' },
  { id: 'image-create', label: 'Create images', tags: ['text-to-image'],
    keywords: ['(generate|create|make|design|draw)\\b.*\\b(image|picture|photo|illustration|poster|logo|artwork)', 'text to image', 'illustrat'],
    note: 'Check generated images for errors before publishing them.' },
  { id: 'image-detect', label: 'Find objects in images', tags: ['object-detection'],
    keywords: ['object detection', 'detect\\b.*\\b(image|photo|shelf|shelves|camera|object)', 'count\\b.*\\b(items|products|people|objects)', 'shelf', 'shelves'],
    note: 'Detectors only find the object types they were trained on. Check that list first.' },
  { id: 'image-read', label: 'Understand images or scans', tags: ['image-text-to-text', 'image-to-text'],
    keywords: ['ocr', 'scann', 'handwrit', 'receipt', 'invoice', '(describe|read|caption|understand)\\b.*\\b(image|photo|picture|diagram)'],
    note: 'Check extracted numbers and names against the original.' },
  { id: 'image-classify', label: 'Sort images', tags: ['image-classification', 'zero-shot-image-classification'],
    keywords: ['(classif|sort|categori[sz]|label|tag)\\w*\\b.*\\b(image|photo|picture)'],
    note: 'Many image classifiers have fixed labels. Check they match your categories.' },
  { id: 'summarise', label: 'Summarise text', tags: ['summarization', 'text-generation'],
    keywords: ['summar', 'condense', 'shorten', 'key points', 'digest'],
    note: 'Summaries can leave out or invent details. Compare them with the source.' },
  { id: 'search', label: 'Search documents by meaning', tags: ['sentence-similarity', 'feature-extraction'],
    keywords: ['search', 'find similar', 'find relevant', 'semantic', 'retriev', 'look ?up', 'duplicate', 'recommend', 'embedding'],
    note: 'This model turns text into searchable numbers. You also need somewhere to store and search them.' },
  { id: 'extract', label: 'Pull out names and details', tags: ['token-classification'],
    keywords: ['extract', 'pull out', 'named entit', 'redact', 'anonymi', 'personal data', '\\bpii\\b'],
    note: 'Each model recognises a fixed set of details. Check that yours are included.' },
  { id: 'classify', label: 'Sort or label text', tags: ['text-classification', 'zero-shot-classification'],
    keywords: ['classif', 'categori[sz]', 'sentiment', '\\bsort', '\\blabel', '\\btag\\b', 'spam', 'triage', 'moderat', 'detect'],
    note: 'Many classifiers have fixed labels. Check they match your categories.' },
  { id: 'write', label: 'Write, chat or answer questions', tags: ['text-generation'],
    keywords: ['writ', 'draft', 'chat', 'answer', 'question', 'explain', 'generat', 'creat', 'assistant', 'tutor', 'quiz', 'lesson', 'email', 'descri', 'brainstorm', 'code', 'review', 'reply', 'plan'],
    note: 'It can state wrong things confidently. Have a person check anything important.' },
];

export const taskById = (id) => TASKS.find((t) => t.id === id);

/** Read a goal with keyword rules. `sure` is false when nothing matched. */
export function detectTask(goal) {
  const text = String(goal ?? '').toLowerCase().replace(/-/g, ' ');
  let best = null;
  for (const task of TASKS) {
    const hits = task.keywords.filter((k) => new RegExp(k.startsWith('\\b') || k.startsWith('(') ? k : `\\b${k}`).test(text)).length;
    // "write" keywords are broad, so any specific task beats them.
    const score = task.id === 'write' ? Math.min(hits, 1) * 0.5 : hits;
    if (score > (best?.score ?? 0)) best = { task, score };
  }
  return best ? { task: best.task, sure: true } : { task: taskById('write'), sure: false };
}

const LANGUAGES = {
  hindi: 'hi', marathi: 'mr', gujarati: 'gu', tamil: 'ta', telugu: 'te', bengali: 'bn', bangla: 'bn', thai: 'th', hebrew: 'he', persian: 'fa', greek: 'el', czech: 'cs', swedish: 'sv', kannada: 'kn', malayalam: 'ml',
  punjabi: 'pa', urdu: 'ur', spanish: 'es', french: 'fr', german: 'de', portuguese: 'pt', italian: 'it', dutch: 'nl',
  arabic: 'ar', chinese: 'zh', japanese: 'ja', korean: 'ko', russian: 'ru', turkish: 'tr', vietnamese: 'vi',
  indonesian: 'id', swahili: 'sw', polish: 'pl', ukrainian: 'uk',
};
export function detectLanguage(goal) {
  const words = String(goal ?? '').toLowerCase().match(/[a-z]+/g) ?? [];
  const name = words.find((w) => Object.hasOwn(LANGUAGES, w));
  return name ? { name: name[0].toUpperCase() + name.slice(1), code: LANGUAGES[name] } : null;
}
