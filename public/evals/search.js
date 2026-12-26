// Test of models that search by meaning. Each question is compared with all the passages of its set.
// The model is right when the passage that answers the question is among the first three it ranks.
// Every question has a near miss: a passage that shares its words but not its meaning.
const set = (rows) => rows.map(([id, skill, ask, right, miss]) => ({ id, skill, ask, right, miss }));

export const SEARCH = {
  search: set([
    ['money-back', 'Match a question to a policy', 'How do I get my money back?', 'Refunds are paid to your original card within five working days.', 'Money can be added to your gift card at any till.'],
    ['end-lease', 'Match plain words to legal ones', 'Can I leave the flat before the contract ends?', 'The tenant may terminate the agreement early by giving two months’ written notice.', 'The flat must be left clean, with all contracts for gas and power in the tenant’s name.'],
    ['car-wont-start', 'Match a problem to a fix', 'My car will not start in the morning', 'A flat battery is the usual cause when an engine fails to turn over after a cold night.', 'Morning traffic starts early, so leave the car at the station.'],
    ['heart-attack', 'Match everyday words to medical ones', 'signs of a heart attack', 'Symptoms of myocardial infarction include chest pain, sweating and shortness of breath.', 'The heart of the attack was led by two young strikers.'],
    ['not-working', 'Read a negative', 'headphones without a wire', 'These Bluetooth earbuds connect to your phone through the air.', 'These headphones come with a two-metre wire.'],
    ['python-loop', 'Tell two meanings apart', 'python error in a loop', 'An IndexError inside a for statement means the list is shorter than expected.', 'The python lay in a loop around the branch.'],
    ['photosynthesis', 'Match a question to a lesson', 'How do plants make their food?', 'In photosynthesis, leaves use sunlight to turn water and carbon dioxide into sugar.', 'The canteen makes food from plants on Mondays.'],
    ['angry-guest', 'Match a feeling', 'guests who were unhappy with their room', 'We asked to move because the bedroom was dirty and noisy.', 'Guests were happy to find room for everyone at the table.'],
    ['pay-rise', 'Match a workplace question', 'asking the boss for a higher salary', 'Prepare examples of your results before you discuss a pay increase with your manager.', 'The boss asked for higher shelves in the store room.'],
    ['bank-river', 'Tell two meanings apart', 'fishing from the bank', 'Anglers may cast from either side of the river between dawn and dusk.', 'The bank has warned customers about phishing emails.'],
    ['cheap-travel', 'Match a goal', 'low-cost ways to get to Paris', 'Overnight coaches to the French capital cost far less than the train.', 'Plaster of Paris is a low-cost way to make moulds.'],
    ['cancel-sub', 'Match a request to a step', 'stop my monthly plan', 'To end your subscription, open Settings and choose Close membership.', 'The monthly plan of the building shows every bus stop.'],
  ]),
  'hindi search': set([
    ['h-refund', 'Match a question to a policy', 'मेरे पैसे वापस कैसे मिलेंगे?', 'रिफंड पाँच कार्य दिवसों में आपके खाते में भेज दिया जाता है।', 'पैसे गिनने की मशीन काउंटर पर रखी है।'],
    ['h-late', 'Match a complaint', 'सामान अभी तक नहीं आया', 'अगर डिलीवरी में देरी हो, तो ऑर्डर नंबर के साथ हमें लिखें।', 'दुकान में नया सामान कल आया है।'],
    ['h-weather', 'Match a question to a forecast', 'क्या कल छाता ले जाना चाहिए?', 'मौसम विभाग ने मंगलवार को भारी बारिश की चेतावनी दी है।', 'छाते की मरम्मत कल तक हो जाएगी।'],
    ['h-fever', 'Match a health topic', 'बच्चे का शरीर गरम है', 'तेज़ बुखार होने पर डॉक्टर से मिलें और पानी पिलाते रहें।', 'बच्चे ने गरम दूध पिया और सो गया।'],
    ['h-job', 'Match a goal', 'नौकरी के लिए क्या भेजना होगा?', 'आवेदन के साथ अपना बायोडाटा और दो फोटो लगाएँ।', 'नौकर ने चिट्ठी डाकघर में दे दी।'],
    ['h-crop', 'Match a farming question', 'गेहूँ की बुवाई का सही समय', 'रबी की यह फसल नवंबर के पहले पखवाड़े में बोना सबसे अच्छा है।', 'गेहूँ का आटा सही दाम पर मिलता है।'],
    ['h-train', 'Match a travel question', 'रेलगाड़ी का टिकट रद्द करना है', 'यात्रा से चार घंटे पहले तक आरक्षण निरस्त किया जा सकता है।', 'टिकट संग्रह में पुरानी रेलगाड़ी के चित्र हैं।'],
    ['h-exam', 'Match a school question', 'परीक्षा में कम अंक आए तो क्या करें?', 'छात्र पुनर्मूल्यांकन के लिए दस दिन के भीतर फॉर्म भर सकते हैं।', 'परीक्षा कक्ष में कम रोशनी है।'],
    ['h-en-hours', 'Find an English answer from Hindi', 'दुकान कब खुलती है?', 'Our store is open from 10 am to 8 pm, Monday to Saturday.', 'The new shop has a wide blue door.'],
    ['h-en-size', 'Find an English answer from Hindi', 'जूते छोटे हैं, बदलना है', 'Shoes can be exchanged for another size within 14 days.', 'Small shoe boxes are stacked near the door.'],
    ['h-roman-pay', 'Read Hindi in English letters', 'payment kaise karein?', 'आप यूपीआई, कार्ड या नकद से भुगतान कर सकते हैं।', 'केक कैसे बनाएँ, यह वीडियो में देखें।'],
    ['h-roman-lost', 'Read Hindi in English letters', 'password bhool gaya hoon', 'नया पासवर्ड बनाने के लिए लॉगिन पेज पर रीसेट दबाएँ।', 'वह रास्ता भूल गया और देर से पहुँचा।'],
  ]),
  'marathi search': set([
    ['ms-refund', 'Match a question to a policy', 'माझे पैसे परत कसे मिळतील?', 'रिफंड पाच कामकाजाच्या दिवसांत तुमच्या खात्यात जमा होतो.', 'पैसे मोजण्याचे यंत्र काउंटरवर ठेवले आहे.'],
    ['ms-late', 'Match a complaint', 'सामान अजून आले नाही', 'डिलिव्हरीला उशीर झाल्यास ऑर्डर क्रमांकासह आम्हाला लिहा.', 'दुकानात नवीन सामान काल आले आहे.'],
    ['ms-weather', 'Match a question to a forecast', 'उद्या छत्री न्यावी का?', 'हवामान विभागाने मंगळवारी मुसळधार पावसाचा इशारा दिला आहे.', 'छत्रीची दुरुस्ती उद्यापर्यंत होईल.'],
    ['ms-fever', 'Match a health topic', 'बाळाचे अंग गरम आहे', 'जास्त ताप असल्यास डॉक्टरांना दाखवा आणि पाणी पाजत राहा.', 'बाळाने गरम दूध प्यायले आणि ते झोपले.'],
    ['ms-job', 'Match a goal', 'नोकरीसाठी काय पाठवावे लागेल?', 'अर्जासोबत तुमचा बायोडाटा आणि दोन फोटो जोडा.', 'नोकराने पत्र पोस्टात टाकले.'],
    ['ms-crop', 'Match a farming question', 'कांद्याची लागवड कधी करावी?', 'या रब्बी पिकाची रोपे डिसेंबरमध्ये शेतात लावणे चांगले.', 'कांद्याची भजी गरम असताना छान लागतात.'],
    ['ms-train', 'Match a travel question', 'रेल्वेचे तिकीट रद्द करायचे आहे', 'प्रवासाच्या चार तास आधीपर्यंत आरक्षण मागे घेता येते.', 'तिकीट संग्रहात जुन्या रेल्वेची चित्रे आहेत.'],
    ['ms-exam', 'Match a school question', 'परीक्षेत कमी गुण मिळाले तर काय करावे?', 'विद्यार्थी दहा दिवसांत फेरतपासणीसाठी अर्ज करू शकतात.', 'परीक्षेच्या खोलीत प्रकाश कमी आहे.'],
    ['ms-en-hours', 'Find an English answer from Marathi', 'दुकान किती वाजता उघडते?', 'Our store is open from 10 am to 8 pm, Monday to Saturday.', 'The new shop has a wide blue door.'],
    ['ms-en-size', 'Find an English answer from Marathi', 'बूट लहान आहेत, बदलायचे आहेत', 'Shoes can be exchanged for another size within 14 days.', 'Small shoe boxes are stacked near the door.'],
    ['ms-roman-pay', 'Read Marathi in English letters', 'paise kase bharayche?', 'तुम्ही यूपीआय, कार्ड किंवा रोखीने पैसे देऊ शकता.', 'केक कसा बनवायचा ते या व्हिडिओत पहा.'],
    ['ms-roman-lost', 'Read Marathi in English letters', 'password visarlo', 'नवीन पासवर्ड तयार करण्यासाठी लॉगिन पानावर रीसेट दाबा.', 'तो रस्ता विसरला आणि उशिरा पोहोचला.'],
  ]),
};
