// Order matters: earlier tasks win ties.
// Many current chat models also read images or sound, and are listed under those tags instead.
export const CHAT = ['text-generation', 'image-text-to-text', 'any-to-any'];

export const TASKS = [
  { id: 'speech-to-text', label: 'Turn speech into text', tags: ['automatic-speech-recognition'],
    keywords: ['\\bdictat\\w*\\b.*\\b(into|to|as) (text|words|writing)\\b', '\\b(voice|audio|awaa?z|recording)\\b.*\\bko (text|likh)', '\\b(speech|spoken|voice notes?|voice messages?)\\b.*\\b(to|into)\\b.*\\btext\\b', '\\b(lectures?|youtube|meetings?|interviews?|podcasts?|long) (videos?|recordings?)\\b.*\\b(notes?|summar|text|minutes)', 'summar\\w*\\b.*\\b(youtube|videos?|podcasts?|lectures?)\\b', '(आवाज|रेकॉर्ड|भाषण|ऑडिओ|मुलाखत|बोललेल).*(मजक[ुू]र|लिह|टेक्स्ट|लिखित)', 'transcri', '(speech|voice|talk|lecture|interview|podcast|call)s?\\b.*\\b(in)?to (text|words|writing)\\b', 'dictation', 'subtitle', 'caption video', 'meeting notes', 'voice notes', 'recordings?\\b', 'captions?\\b.*\\bvideo', 'subtitl', '(audio|recording|awaa?z|bol(na|kar|i))\\b.*\\b(likh|text)', '(बोल|ऑडियो|रिकॉर्डिंग|भाषण).*(लिख|टेक्स्ट)'],
    note: 'Test it on your own recordings. Accents and background noise change accuracy.' },
  { id: 'speakers', label: 'Tell speakers apart', tags: ['voice-activity-detection'],
    // The best known ones are filed under speech recognition, and only a tag tells them apart.
    also: { tag: 'automatic-speech-recognition', filter: 'speaker-diarization' },
    keywords: ['diari[sz]', '(identif|separat|label|tell|recogni|split)\\w*\\b.*\\bspeakers?\\b', '\\bwho (is |was )?(speaking|spoke|said)\\b', 'speakers?\\b.*\\b(apart|recording|meeting)'],
    note: 'It marks when each person speaks, not what they say or who they are. You need a speech-to-text model for the words.' },
  { id: 'text-to-speech', label: 'Read text aloud', tags: ['text-to-speech'],
    keywords: ['\\b(hindi|marathi|english|tamil|female|male|indian) voices?\\b (for|over)\\b', '\\bkaha+ni\\w*\\b.*\\bsuna', '\\b(into|to|as) (an? )?(podcasts?|audio ?books?|voice ?overs?)\\b', '(मजकूर|पुस्तक|धडा|लेख|गोष्ट).*(वाचून दाखव|मोठ्याने वाच|आवाजात)', '(text|words|article|book|script|story|blog)s?\\b.*\\b(in)?to (speech|audio|voice)\\b', '\\bdub(bing|s)?\\b', 'read aloud', 'read .*aloud', '(?!.*\\b(image|picture|photo|poster|logo|assistant)s?\\b)(generat|creat|make|clon)\\w*\\b.*\\bvoices?\\b', '^(?!.*\\bwrit).*voice ?over', 'narrat', 'audiobook', 'text\\b.*\\bawaa?z', 'padh ?kar suna', 'पढ़ ?कर सुना', 'आवाज़? में (पढ़|बदल)'],
    note: 'Get permission before copying anyone’s voice.' },
  { id: 'music', label: 'Make music or sounds', tags: ['text-to-audio'],
    keywords: ['ring ?tones?\\b', 'गाण(े|ं|ी)( |$)', '(?!.*\\b(about|lyrics?)\\b)(generat|creat|make|compos|write|produc)\\w*\\b.*\\b(music|songs?|tunes?|jingles?|beats?|sound effects?)\\b', '(music|gaana|gana|sangeet)\\b.*\\bban', 'संगीत', '(^| )गाना'],
    note: 'Check who may use the output. Music models can have extra rules for commercial work.' },
  { id: 'audio-clean', label: 'Clean up or separate audio', tags: ['audio-to-audio'],
    keywords: ['\\b(remov|reduc|clean|fix)\\w*\\b.*\\b(hum|hiss|crackle|echo|tapes?)\\b', '(आवाज़|आवाज|ऑडियो|रिकॉर्डिंग|ऑडिओ).*(शोर|गोंगाट|नॉइज़).*(हटा|निकाल|काढ|कम)', 'clean\\w*\\b.*\\brecordings?\\b', '(enhanc|improv)\\w*\\b.*\\b(audio|sound|recordings?|voice)\\b', '(remov|separat|isolat|delet)\\w*\\b.*\\b(music|vocals?|voices?|noise|echo)\\b', 'background (music|noise|sounds?)\\b.*\\b(from|out)\\b', '(remov|reduc|clean|cancel)\\w*\\b.*\\b(noise|echo|hiss|audio|recording|voice)', 'noise (removal|reduction|cancel)', '(vocals?|awaa?z|shor)\\b.*\\b(alag|hata)', '(noise|echo|hiss)\\b.*\\b(from|in|on)\\b.*\\b(recordings?|audio|calls?|podcasts?|videos?)\\b', 'denois', '(separat|isolat)\\w*\\b.*\\b(voice|vocal|speaker|audio|music|instrument)'],
    note: 'Some models here change a voice or answer speech with speech. Check the model page before you download.' },
  { id: 'sound-classify', label: 'Recognise sounds', tags: ['audio-classification'],
    keywords: ['\\b(detect|spot|block|find)\\w*\\b.*\\b(spam|fake|scam) calls?\\b.*\\brecording', '\\b(detect|hear|tell|identify|find|spot|recogni[sz]e|check)\\w*\\b.*\\b(by|from) (the |their |its )?(sounds?|noises?|coughs?)\\b', '(detect|recogni|identif)\\w*\\b.*\\b(gunshots?|coughs?|alarms?|sirens?|crying|barking|snoring|glass breaking)\\b', '\\b(sounds?|birdsong|noises?)\\b.*\\b(recogni|identif|classif|detect)', '\\b(genres?|instruments?|mood)\\b.*\\b(songs?|music|audio|tracks?)\\b', '\\b(songs?|music|tracks?)\\b.*\\b(genres?|mood)\\b', '(identif|classif|recogni|detect|sort)\\w*\\b.*\\b(sounds?|birdsong|calls|noises?|audio|voices?)\\b', 'emotion\\b.*\\b(voice|speech|calls?)'],
    note: 'Many of these know a fixed list of sounds. Check that yours are on it.' },
  { id: 'video-create', label: 'Create videos', tags: ['text-to-video', 'image-to-video'],
    keywords: ['\\b(make|let)\\b.*\\b(character|photo|picture|cartoon|avatar|face)s?\\b.*\\b(talk|speak|move|dance|sing|walk)\\b', '\\b(animate|bring)\\b.*\\b(characters?|photos?|pictures?|cartoons?|drawings?)\\b.*', 'talking (avatar|head|photo)', 'व्हिड[िी]ओ.*(बनव|तयार)', '(?!.*\\babout\\b)(generat|creat|make|produc|turn)\\w*\\b.*\\b(videos?|clips?|animations?|reels?)\\b', 'text to video', 'image to video', 'animate\\b', '(video|reel)s?\\b.*\\bban', 'वीडियो'],
    note: 'Making video needs far more memory than the model file alone. Most laptops are too slow for it.' },
  { id: 'translation', label: 'Translate text', tags: ['translation'],
    keywords: ['^translate (the |my |these )?(subtitles?|captions?)\\b', 'translat\\w*\\b.*\\b(subtitles?|captions?|transcripts?)\\b', 'bhashantar', 'translat', 'anuvad', 'anuwad', 'tarjuma', 'अनुवाद', 'भाषांतर', 'भाषा.*(बदल|कर)'], note: 'Many translation models cover a single language pair. Check it handles yours, in the right direction.' },
  { id: 'forecast', label: 'Forecast numbers', tags: ['time-series-forecasting'],
    keywords: ['\\banda+[zj]a?\\b', 'अनुमान', 'अंदाज़', 'अंदाज', 'forecast', 'predict (sales|demand|stock|revenue|attendance|price)', 'time series', 'demand planning', '(agle|aane ?wal)\\w*\\b.*\\b(mahin|hafte|saal|sales|bikri)', 'anuma+n', 'पूर्वानुमान', '(बिक्री|मांग).*अनुमान'],
    note: 'Compare it with a simple baseline, such as last year’s figures, before relying on it.' },
  { id: 'table-predict', label: 'Predict from a table', tags: ['tabular-classification', 'tabular-regression'],
    keywords: ['\\b(suggest|estimat|set|decide|work out|guess)\\w*\\b.*\\b(price|value|cost|rent)s?\\b.*\\b(for|of)\\b', 'predict', 'churn', '\\banomal\\w*\\b.*\\b(data|readings?|sensors?|transactions?)\\b', 'fraud\\w*\\b.*\\btransactions?\\b', 'credit scor', 'scor(e|ing)\\b.*\\b(applicants?|leads?|loans?|customers?)\\b',  'risk scor', '^(?!.*\\b(charts?|graphs?|formulas?)\\b).*\\b(from|in) (a |my |our )?(table|spreadsheet|excel|csv)'],
    note: 'You need a table of past examples where the answer is already known.' },
  { id: 'make-3d', label: 'Make 3D models', tags: ['image-to-3d', 'text-to-3d'],
    keywords: ['(generat|creat|make|build|turn|design|convert)\\w*\\b.*\\b3 ?d\\b', '3 ?d (model|asset|object|scan|print|mesh)', '3 ?d\\b.*\\bban'],
    note: 'Most of these need a strong graphics card. Check the shape and scale before printing or making it.' },
  { id: 'image-search', label: 'Find similar images', tags: ['image-feature-extraction'],
    keywords: ['\\b(search|find|group|organi[sz]e)\\w*\\b.*\\b(images?|photos?|pictures?)\\b.*\\b(by|of|library|collection|similar)\\b', '\\b(search|organi[sz]e)\\w*\\b.*\\b(images?|photos?|pictures?)\\b', '(find|search|match|look)\\w*\\b.*\\b(by|from|with|using) (a |an |the |my )?(photo|image|picture)', '(similar|matching|duplicate)\\b.*\\b(images?|photos?|pictures?|designs?|pictures?)', '(images?|photos?|visual) search', 'match\\w*\\b.*\\b(images?|photos?|pictures?|fabrics?|colou?rs?)\\b', 'milt[ie] ?julte?\\w*\\b.*\\bphoto'],
    note: 'This model turns images into searchable numbers. You also need somewhere to store and search them.' },
  { id: 'background', label: 'Remove image backgrounds', tags: ['image-segmentation'],
    keywords: ['(फोटो|तस्वीर|चित्र).*(बैकग्राउंड|पृष्ठभूमि|पार्श्वभूमी|बॅकग्राउंड).*(हटा|निकाल|काढ|बदल)', '(पार्श्वभूमी|बॅकग्राउंड|बैकग्राउंड).*(काढ|हटा)', 'cut out\\b.*\\b(photos?|images?|pictures?)\\b', '(remov|cut|eras|delet|replac)\\w*\\b.*\\bbackgrounds?\\b', '(remov|cut|eras|delet|replac)\\w*\\b.*\\bbackgrounds?\\b.*(photo|image|picture)', 'background (removal|remov)', 'background\\b.*\\bhata'],
    note: 'Check hair, glass and shadows. These are the hardest edges to cut out.' },
  { id: 'image-edit', label: 'Edit images', tags: ['image-to-image'],
    keywords: ['\\b(selfie|portrait)s?\\b.*\\b(to|into|as)\\b', '\\b(show|put|try|see|place)\\w*\\b.*\\b(on|in)\\b.*\\b(a |the |my )?(person|model|customer|photos?|pictures?)\\b.*', 'virtual try ?on', '(पुरान|जुन).*(फोटो|तस्वीर|चित्र).*(ठीक|सुधार|साफ|दुरुस्त)', '(फोटो|तस्वीर|चित्र).*(ठीक कर|सुधार|साफ|दुरुस्त|सुंदर)', '^colou?r\\b.*\\b(photos?|images?|pictures?)\\b', 'black (and|&) white (photos?|images?|pictures?)', 'clean\\w*\\b.*\\b(scans?|photos?|images?|pictures?)\\b', 'make\\b.*\\b(photos?|pictures?|images?) (look|appear|more|clearer|brighter|sharper|professional)', 'make (my |our |the |these )?(old |product |blurry |dark )?(photos?|pictures?|images?) (look|clear|bright|sharp|better)', 'virtual(ly)? stag', '(edit|retouch|restor|enhanc|upscal|sharpen|redesign|restyl|colou?ri[sz])\\w*\\b.*\\b(images?|photos?|pictures?)', '(turn|convert|chang)\\w*\\b.*\\b(sketch|drawing|photo|image|picture)\\w*\\b.*\\b(in)?to\\b.*\\b(images?|photos?|pictures?|renders?|paintings?|drawings?|cartoons?)\\b', '(remov|replac|chang)\\w*\\b.*\\bobjects?\\b.*\\b(photo|image|picture)', '(?!.*\\b(captions?|labels?|tags?|descriptions?|backgrounds?)\\b)(remov|replac|eras)\\w*\\b.*\\b(from|in|on)\\b.*\\b(photos?|images?|pictures?)\\b', '\\b(?!.*\\b(captions?|labels?|tags?|descriptions?|backgrounds?)\\b)(add|put|chang)\\w*\\b.*\\b(in|on|to|into|of)\\b.*\\b(photos?|images?|pictures?)\\b', '(improv|brighten|fix)\\w*\\b.*\\b(images?|photos?|pictures?)', '(photos?|images?|pictures?) (brighter|clearer|sharper)', 'virtual try', '(photo|image|tasveer)s?\\b.*\\b(saaf|sudhar|theek)', '\\b(noise|noisy|grain|blurry|scratches|shadows?)\\b.*\\b(photos?|images?|pictures?)\\b'],
    note: 'Compare the result with the original. Edits can change details you did not ask about.' },
  { id: 'image-create', label: 'Create images', tags: ['text-to-image'],
    keywords: ['\\b(sar(ee|i)|logo|poster|kapd\\w*|kurt\\w*)\\b.*\\bdesign\\b.*\\bban', '(make|creat|draw|design|generat)\\w*\\b.*\\b(cartoons?|characters?|mascots?|stickers?|comics?)\\b', '(चित्र|फोटो|पोस्टर|लोगो|डिझाइन|डिझाईन).*(बनव|तयार|काढ)', '(लोगो|डिज़?ाइन).*बना', '\\b(generate|create|make|design|draw)\\b.*\\b(image|picture|photo|illustration|poster|logo|artwork)', 'text to image', 'illustrat', '\\bdesign\\w*\\b.*\\b(sar(i|ee)s?|dress(es)?|fabrics?|patterns?|jewell?ery|packaging|banners?|flyers?|t shirts?|posters?|mehndi|rangoli|covers?)\\b', '(photo|tasveer|tasvir|image|logo|poster|chitra)s?\\b.*\\bban', '(चित्र|तस्वीर|फोटो|पोस्टर).*(बना|तैयार)'],
    note: 'Check generated images for errors before publishing them.' },
  { id: 'image-detect', label: 'Find objects in images', tags: ['object-detection', 'zero-shot-object-detection'],
    keywords: ['\\b(photo|video|cctv|camera)\\b.*\\bgin(na|ti|ne)\\b', '(संख्या|गिन|मोज).*(फोटो|तस्वीर|चित्र)', 'recogni[sz]\\w*\\b.*\\b(people|persons?|faces?|visitors?)\\b', 'चेहर.*(फोटो|वीडियो|व्हिडिओ|पहचान|ओळख)', '(फोटो|तस्वीर|चित्र|वीडियो|व्हिडिओ).*(गिन|मोज)', 'object detection', 'blur\\w*\\b.*\\b(faces?|plates?)\\b', '(track|count)\\w*\\b.*\\bvideos?\\b', '(detect|find|spot|count|locate|track)\\w*\\b.*\\b(helmets?|faces?|people|persons?|workers|vehicles?|cars?|plates?|animals?|cows?|cattle|sheep|weeds?|footage|cctv|cameras?)\\b', '(count|find|spot|locate)\\w*\\b.*\\b(images?|photos?|pictures?)\\b', 'gin(na|ti|o)?\\b.*\\bphoto', 'photo\\b.*\\bgin', 'detect\\b.*\\b(image|photo|shelf|shelves|camera|object)', 'count\\b.*\\b(items|products|people|objects)', 'shelf', 'shelves'],
    note: 'Most detectors only find the object types they were trained on. Check that list first.' },
  { id: 'image-outline', label: 'Outline parts of an image', tags: ['mask-generation', 'image-segmentation'],
    keywords: ['segment\\w*\\b.*\\b(images?|photos?|pictures?|scans?|x ?rays?|mri|videos?|satellite|aerial|organs?|tumou?rs?|cells?)\\b', '(images?|photos?|pictures?|scans?) segment', '\\b(outlin|trac|mark)\\w*\\b.*\\b(organs?|tumou?rs?|cells?|fields?|buildings?|roads?|lakes?|rivers?|roofs?|leaves|wounds?)\\b.*\\b(in|on|from)\\b.*\\b(images?|photos?|pictures?|scans?|x ?rays?|satellite|aerial|drone|maps?)\\b', '\\b(outlin|trac)\\w*\\b.*\\b(images?|photos?|pictures?|scans?|x ?rays?|satellite|aerial|drone)\\b', '\\bboundar\\w*\\b.*\\b(images?|photos?|pictures?|satellite|aerial|drone|scans?)\\b', '\\b(find|detect)\\w*\\b.*\\bboundar\\w*\\b.*\\b(images?|photos?|satellite|aerial|drone)\\b', '\\b(measure|map)\\w*\\b.*\\b(areas?|roofs?|buildings?|forests?|fields?)\\b.*\\b(images?|photos?|pictures?|satellite|aerial|drone)\\b', '\\b(create|make|draw)\\b.*\\bmasks?\\b.*\\b(images?|photos?|pictures?|objects?)\\b', '(फोटो|तस्वीर|चित्र|स्कैन|स्कॅन).*(रूपरेखा|बाह्यरेखा)'],
    note: 'Look closely at the edges. If you will measure from an outline, check a few by hand first.' },
  { id: 'image-depth', label: 'Judge distance in photos', tags: ['depth-estimation'],
    keywords: ['depth\\b.*\\b(images?|photos?|pictures?|videos?|cameras?|rooms?|scenes?)\\b', '(images?|photos?|pictures?|videos?|cameras?)\\b.*\\bdepth\\b', 'depth (map|estimation)', '(distances?|how far)\\b.*\\b(images?|photos?|pictures?|videos?|cameras?)\\b', '(images?|photos?|pictures?|videos?|cameras?)\\b.*\\b(distances?|how far)\\b', '(gehrai|do+ri)\\b.*\\b(photo|tasveer|camera)\\b', 'photo\\b.*\\b(gehrai|do+ri)\\b', '(फोटो|तस्वीर|चित्र).*(गहराई|दूरी|खोली|अंतर)'],
    note: 'Most of these only tell what is nearer or further. For metres, choose one with "metric" in its name, and check it against a real measurement.' },
  { id: 'image-read', label: 'Understand images or scans', tags: ['image-text-to-text', 'image-to-text'],
    keywords: ['\\b(write|describe|draft|create|make|generate)\\w*\\b.*\\b(text|listings?|descriptions?|reports?|stor(y|ies)|notes?|recipes?)\\b.*\\bfrom\\b.*\\b(photos?|pictures?|images?|scans?|screenshots?)\\b', '\\b(read|scan)\\w*\\b.*\\b(envelopes?|labels?|signs?|meters?|packets?|parcels?)\\b', '\\b(analy[sz]|describ|understand|explain|review|watch)\\w*\\b.*\\b(videos?|footage|clips?)\\b', '\\b(read|digiti[sz]|decipher|transcri)\\w*\\b.*\\b(manuscripts?|letters|diar(y|ies)|inscriptions?|palm leaf)\\b', 'photo\\b.*\\b(text|likha)\\b.*\\b(nika+l|padh)', '(फोटो|तस्वीर|चित्र).*(टेक्स्ट|लिखा|मजकूर).*(निकाल|पढ़|काढ|वाच)', '\\b(captions?|alt text|descriptions?)\\b.*\\b(images?|photos?|pictures?)\\b', '^(?!.*\\b(names?|dates|addresses)\\b).*(extract|copy)\\w*\\b.*\\b(from|in|out of)\\b.*\\b(images?|photos?|pictures?|scans?|pdfs?|screenshots?)\\b', '\\bcalories\\b.*\\b(photos?|images?|pictures?)\\b', '\\b(count|estimate)\\w*\\b.*\\bcalories\\b', '\\b(images?|photos?|pictures?|screenshots?|sketch(es)?|mock ?ups?)\\b.*\\b(in)?to (a )?(\\w+ )?(descriptions?|captions?|code|html|recipes?|tables?|lists?)\\b', '(turn|convert|digiti[sz]e|type)\\w*\\b.*\\bprescriptions?\\b', 'recogni\\w*\\b.*\\b(number|licen[cs]e) plates?\\b', '\\b(bill|raseed|rasid|receipt|pavti)s?\\b.*\\b(nika+l|padh|kadh|wach|vach)', '(बिल|पावती|पावत्या|रसीद).*(निकाल|काढ)', '(बिल|पावती|पावत्या|फोटो|चित्र|हस्ताक्षर|रसीद).*(वाच|पढ़)', 'ocr', '(images?|photos?|pictures?|screenshots?|scans?|handwriting)\\b.*\\b(in)?to (text|words|word|excel)\\b', 'read\\w*\\b.*\\bplates?\\b', 'scann', 'handwrit', 'receipt', '^(?!.*\\b(match|creat|mak|writ|draft|generat|send)).*invoice', '(describe|read|caption|understand)\\b.*\\b(image|photo|picture|diagram|painting|artwork|drawing|chart|graph|floor ?plan|blueprint|map|scan|label|screenshot)', 'questions?\\b.*\\b(image|photo|picture|diagram|chart|screenshot|scan)s?\\b', 'explain\\b.*\\b(chart|graph|diagram|image|photo|picture)s?\\b', '\\b(turn|convert|extract text|read|get)\\w*\\b.*\\bpdfs?\\b', 'pdfs?\\b.*\\b(to|into) (text|word|excel)', '(read|scan|extract|captur|convert)\\w*\\b.*\\b(bills?|cheques?|business cards?|id cards?|forms|menus?|signboards?|number plates?|labels)\\b', 'digiti[sz]', 'captions?\\b.*\\b(to|for)\\b.*\\b(images?|photos?|pictures?)', '(photo|image|tasveer|bill|parchi)\\b.*\\b(padh|samajh)', '(हस्तलिखित|रसीद|बिल|स्कैन)'],
    note: 'Check extracted numbers and names against the original.' },
  { id: 'image-classify', label: 'Sort images', tags: ['image-classification', 'zero-shot-image-classification'],
    keywords: ['\\b(tell|distinguish|separate|identify)\\b.*\\bfrom\\b.*\\b(by|from|in|using) (a |the )?(photos?|pictures?|images?)\\b', '\\bfake\\b.*\\b(by|from|in|using) (a |the )?(photos?|pictures?|images?)\\b', '\\b(assess|check|inspect|judge|grade)\\w*\\b.*\\b(damage|quality|condition|ripeness)\\b.*\\b(photos?|images?|pictures?)\\b', '\\b(fasal|paudh\\w*|patt[aei]\\w*|phool|phal|keed\\w*)\\b.*\\bpe?hcha+n', '(फसल|पौध|पत्त|फूल|फल|कीड़|पिका|पीक|झाड|किड).*(पहचान|ओळख)', 'deep ?fakes?\\b', '\\b(photos?|images?|pictures?)\\b.*\\b(fake|real|genuine|blurry|unsafe)\\b', 'emotions?\\b.*\\bfaces?\\b', '(detect|find|spot)\\w*\\b.*\\b(cracks?|scratches|rust|dents?|defects?|damage)\\b', '\\bsort\\w*\\b.*\\b(waste|garbage|rubbish|fruits?|vegetables?|parts)\\b', 'moderat\\w*\\b.*\\b(images?|photos?|pictures?)\\b', '\\b(un)?ripe\\b', '(tell|identif|recogni)\\w*\\b.*\\b(fruits?|vegetables?|landmarks?|monuments?|coins?|logos?)\\b', '(identif|recogni|name)\\w*\\b.*\\b(pests?|insects?|plants?|leaf|leaves|weeds?|flowers?|trees?|birds?|fish|animals?|species|breeds?|mushrooms?|snakes?|(crop|plant|leaf) diseases?)\\b', '(पहचान|ओळख).*(फोटो|तस्वीर|चित्र)', '(फोटो|चित्र).*ओळख', '(classif|sort|categori[sz]|label|tag)\\w*\\b.*\\b(image|photo|picture)', '(identif|recogni)\\w*\\b.*\\b(images?|photos?|pictures?)', '(detect|find|spot|classif|identif|check|read|analy[sz])\\w*\\b.*\\b(x ?rays?|mris?|ct scans?)\\b', 'diagnos\\w*\\b.*\\b(images?|photos?|pictures?)', '(photo|tasveer)\\b.*\\b(pehcha?n|chhant)', '(फोटो|तस्वीर).*(पहचान|छांट)'],
    note: 'Many image classifiers have fixed labels. Check they match your categories.' },
  { id: 'summarise', label: 'Summarise text', tags: ['summarization', ...CHAT],
    keywords: ['\\bnotes?\\b (in)?to (a |an )?(short )?summar', 'थोडक्यात', 'summar', 'condense', 'shorten', 'key points', 'digest', 'saransh', 'chh?ota kar', 'khulasa', 'सारांश', 'संक्षेप', 'संक्षिप्त'],
    note: 'Summaries can leave out or invent details. Compare them with the source.' },
  { id: 'search', label: 'Search documents by meaning', tags: ['sentence-similarity', 'feature-extraction'],
    keywords: ['group\\w*\\b.*\\bsimilar\\b', '(^(?!.*(नाव|नाम|पता|पते)).*)शोध(ा|णे|ायच|ून|ण्या)', 'shodh(a|ne|ay)', 'search', '\\b(rank|shortlist|screen)\\w*\\b.*\\b(resumes?|cvs?|candidates|applicants|documents|articles)\\b', 'find similar', 'find relevant', 'semantic', 'retriev', 'look ?up', 'duplicate', 'match\\w*\\b.*\\b(to|with)\\b', 'recommend', 'embedding', '(document|file|kaagaz|kagaz)s?\\b.*\\b(khoj|dhoo?nd)', '(^(?!.*(नाव|नाम|पता|पते)).*)खोज', '(^(?!.*(नाव|नाम|पता|पते)).*)ढूंढ', '(^(?!.*(नाव|नाम|पता|पते)).*)ढूँढ'],
    note: 'This model turns text into searchable numbers. You also need somewhere to store and search them.' },
  { id: 'extract', label: 'Pull out names and details', tags: ['token-classification'],
    keywords: ['\\b(name|list|tag)\\w*\\b.*\\b(chemicals?|compounds?|genes?|proteins?|drugs?|medicines?|species)\\b.*\\bin\\b.*\\b(texts?|papers?|articles?|reports?|notes?)\\b', '\\b(find|extract|detect|spot|identify|list|pull|highlight|collect)\\w*\\b.*\\b((company|people|person|customer|client|place|party|family|street|city)s? names?|names?( of)?|names? and addresses)\\b(?!.*\\b(babys?|babies|shop|brand|product|domain|business)\\b)', '(नाव|नावे|नावं)\\S*.*(शोध|काढ)', '(नाम|पते|पता).*(ढूंढ|ढूँढ|खोज|निकाल)', '\\b(naam|pata|address)\\b.*\\b(dhoo?nd|nikal|khoj)', 'extract\\w*\\b.*\\b(names?|dates|addresses)\\b', '\\b(find|extract|detect|spot|recogni[sz]e|identify|list|pull|highlight)\\w*\\b.*\\b(names?|places?|genes?|diseases?|drugs?|medicines?|chemicals?|dates?|addresses)\\b.*\\b(in|from)\\b.*\\b(texts?|papers?|documents?|notes?|letters?|articles?|reports?|emails?|reviews?|books?)\\b', '(नाव|नावे|माहिती|तपशील).*(काढ|शोधून काढ)', '^(?!.*\\b(images?|photos?|pictures?|scans?|pdfs?|screenshots?|videos?|audio|vocals?)\\b).*extract', 'pull out', 'named entit', 'redact', 'anonymi', 'personal data', '\\bpii\\b', '(naam|details?|jaankari)\\b.*\\bnikal', '(नाम|जानकारी|विवरण).*निकाल'],
    note: 'Each model recognises a fixed set of details. Check that yours are included.' },
  { id: 'classify', label: 'Sort or label text', tags: ['text-classification', 'zero-shot-classification'],
    keywords: ['स्पैम|स्पॅम', '(समीक्षा|रिव्यू|अभिप्राय|शिकायत|तक्रार).*(बाँट|बांट|अलग|गट|छाँट)', '\\bba+n?t(na|o)\\b', '(identif|detect|recogni|tell|guess)\\w*\\b.*\\blanguages?\\b.*\\b(texts?|messages?|documents?|reviews?|comments?|emails?)\\b', '\\bwritten by (an? )?(ai|chatgpt|bots?|machines?|computers?|robots?)\\b', '\\bai (written|generated) (texts?|essays?|articles?|content|writing|homework)\\b', 'वेगवेगळ(े|्या).*(कर|गट)', 'वर्गवारी', 'classif', '\\bflag(ging)?\\b', 'categori[sz]', 'sentiment', '\\bsort', '\\blabel', '\\btag\\b', 'spam', 'triage', 'moderat', '^(?!.*\\b(mistakes?|errors?|typos?)\\b).*detect', 'chh?a+nt', 'alag alag kar', 'topics?\\b', 'छांट', 'छाँट', 'वर्गीकरण', 'भावना'],
    note: 'Many classifiers have fixed labels. Check they match your categories.' },
  { id: 'write', label: 'Write, chat or answer questions', tags: CHAT,
    keywords: ['hisa+b', 'हिसाब|हिशो?ब', 'time ?tables?\\b', 'flash ?cards?\\b', 'reports?\\b', 'लिह', 'लिख', 'उत्तर', 'जवाब', '\\blih(a|ine|aych)', 'writ', 'ideas?\\b', 'learn', 'practi[sc]e', 'charts?\\b', 'invoices?\\b', 'name (my|a|our)\\b', 'contracts?\\b', 'orders?\\b', 'customers?\\b', 'analy[sz]', '\\bbugs?\\b', 'debug', 'web ?(site|page|app)', 'program(me)?\\b', 'grad(e|ing)\\b', 'proof ?read', 'simplif', 'presentation', 'slides?\\b',  'check\\b', 'review\\b', 'lyrics?\\b', 'draft', 'chat', 'answer', 'question', 'explain', 'generat', 'creat', 'assistant', 'tutor', 'quiz', 'lesson', 'email', 'descri', 'brainstorm', 'code', 'review', 'reply', 'plan', 'proofread', 'grammar', 'rewrite', 'maths?\\b', 'solve', 'compare', 'screen\\b', 'post', 'advice', 'likh', 'jawaa?b', 'sawaa?l', 'samjha', 'banao', 'banana', 'लिख', 'जवाब', 'सवाल', 'समझा', 'उत्तर', 'बना'],
    note: 'It can state wrong things confidently. Have a person check anything important.' },
];

export const taskById = (id) => TASKS.find((t) => t.id === id);

const pattern = (k) => new RegExp(/^(\\b|\()/.test(k) || /[^\x00-\x7f]/.test(k) ? k : `\\b${k}`);
const MATCHERS = TASKS.map((task) => ({ task, tests: task.keywords.map(pattern) }));

/** Read a goal with keyword rules, in English, Hindi or Hindi typed in English letters. `sure` is false when nothing matched. */
export function detectTask(goal) {
  const text = String(goal ?? '').normalize('NFC').toLowerCase().replace(/-/g, ' ');
  let best = null;
  for (const { task, tests } of MATCHERS) {
    const hits = tests.filter((re) => re.test(text)).length;
    // "write" keywords are broad, so any specific task beats them.
    const score = task.id === 'write' ? Math.min(hits, 1) * 0.5 : hits;
    if (score > (best?.score ?? 0)) best = { task, score };
  }
  if (best) return { task: best.task, sure: true };
  // A guess, which the results page says so: a model that sees is more use for pictures than one that only reads.
  return { task: taskById(/\b(photos?|pictures?|images?|videos?|screenshots?|scans?)\b|फोटो|तस्वीर|चित्र/.test(text) ? 'image-read' : 'write'), sure: false };
}

const LANGUAGES = {
  hindi: 'hi', marathi: 'mr', gujarati: 'gu', tamil: 'ta', telugu: 'te', bengali: 'bn', bangla: 'bn', thai: 'th', hebrew: 'he', persian: 'fa', greek: 'el', czech: 'cs', swedish: 'sv', kannada: 'kn', malayalam: 'ml',
  punjabi: 'pa', urdu: 'ur', spanish: 'es', french: 'fr', german: 'de', portuguese: 'pt', italian: 'it', dutch: 'nl',
  arabic: 'ar', chinese: 'zh', japanese: 'ja', korean: 'ko', russian: 'ru', turkish: 'tr', vietnamese: 'vi',
  indonesian: 'id', swahili: 'sw', polish: 'pl', ukrainian: 'uk', finnish: 'fi', danish: 'da', norwegian: 'no', hungarian: 'hu', romanian: 'ro', nepali: 'ne', assamese: 'as', odia: 'or', sanskrit: 'sa',
  'हिंदी': 'hi', 'हिन्दी': 'hi', 'मराठी': 'mr', 'गुजराती': 'gu', 'तमिल': 'ta', 'तेलुगु': 'te', 'बंगाली': 'bn', 'पंजाबी': 'pa', 'उर्दू': 'ur', 'संस्कृत': 'sa', 'अंग्रेजी': 'en', 'अंग्रेज़ी': 'en', 'हिंदीत': 'hi', 'हिंदीतून': 'hi', 'मराठीत': 'mr', 'मराठीतून': 'mr', 'इंग्रजी': 'en', 'इंग्रजीत': 'en', 'इंग्रजीतून': 'en', 'इंग्लिश': 'en', hinglish: 'hi', angrezi: 'en', english: 'en',
};
const NAMES = new Map(Object.entries(LANGUAGES).filter(([w]) => /^[a-z]+$/.test(w) && w !== 'bangla' && w !== 'hinglish' && w !== 'angrezi').map(([w, code]) => [code, w[0].toUpperCase() + w.slice(1)]));
export const languageName = (code) => NAMES.get(code) ?? code;
const words = (text) => String(text ?? '').normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
const named = (text) => words(text).filter((w) => Object.hasOwn(LANGUAGES, w)).map((w) => LANGUAGES[w]);

// Letters, words and endings that Marathi has and Hindi does not.
const MARATHI = /ळ|(^|\s)(आणि|आहे|आहेत|मला|माझ्?[ाीे]|तयार करा|(?!(नीच|बगीच|चाच))\S+[ाी]च[ाीे]|बनवा|दाखवा|वाचा|लिहा|शोधा|ओळखा|काढा|सांगा|द्या)(\s|$)|(च्या|ांना|मध्ये|साठी|ांच[ाीे]|ायच[ाीे]|ायचं|ातून|ीतून|िणे|णे)(\s|$)/;

/** The first language named, other than English. A goal typed in Devanagari letters counts as Marathi or Hindi. */
export function detectLanguage(goal) {
  const own = named(goal).find((c) => c !== 'en');
  const code = own ?? (/[\u0900-\u097F]{2}/.test(goal ?? '') ? (MARATHI.test(goal) ? 'mr' : 'hi') : null);
  return code ? { name: languageName(code), code, named: Boolean(own) } : null;
}

/** Hindi typed in English letters. Two of these small words are needed, because some are English or Marathi words too. */
export const isHinglish = (goal) => (String(goal ?? '').toLowerCase().match(/\b(ki|ka|ke|ko|se|mein|hai|hain|karna|karni|badalna|likhna|wali|wala)\b/g) ?? []).length > 1;

/** Which way to translate, or null when the goal does not say. One named language is paired with English. */
export function detectPair(goal) {
  const text = words(goal).join(' ');
  const codes = [...new Set(named(goal))];
  if (!codes.length || codes.length > 2) return null;
  const at = (code, before) => Object.keys(LANGUAGES).some((w) => LANGUAGES[w] === code && new RegExp(`(^| )(${before}) ${w}( |$)`).test(text));
  const [a, b] = codes;
  if (!b) {
    if (a === 'en') return null;
    // "into Hindi" or "Hindi mein" is the target. "from Hindi" or "Hindi letters" is the source.
    const target = at(a, 'to|into|in') || Object.keys(LANGUAGES).some((w) => LANGUAGES[w] === a && new RegExp(`(^| )${w} (mein|me|mai|में)( |$)`).test(text));
    return target ? { from: 'en', to: a } : { from: a, to: 'en' };
  }
  // "into English from German" is the only common order that puts the target first.
  return at(a, 'to|into') && at(b, 'from') ? { from: b, to: a } : { from: a, to: b };
}
