import { useEffect, useMemo, useRef, useState } from 'react';
import { deleteEverything, loadSessions, saveSessions } from './storage.js';
import { createDemoSession, createOfflineDraft, demoRequest, detectDemoTemplate, localizeDemo, materializeDraft } from './assistant.js';
import { applyAnswer, applyAssistantResult, createSession, deriveStage, isSensitiveField, maskPrivateText, nextUnansweredField, safeStateForAssistant, skipCurrentField, tokenForField, validateAssistantResult } from './flow.js';
import './finish.css';

const COPY = {
  hi: { name: 'हिन्दी', hello: 'नमस्ते। बताइए, आज क्या लिखना है?', title: 'आपकी बात, आपके शब्दों में', subtitle: 'बोलिए, मैं लिखने में मदद करूँगी।', tap: 'बोलने के लिए छुएँ', letters: 'मेरे पत्र', start: 'शुरू करें', back: 'पीछे', next: 'आगे', done: 'हो गया', listen: 'सुन रही हूँ…', stop: 'बोलना पूरा हुआ', confirm: 'क्या यह सही है?', change: 'कुछ बदलना है?', copy: 'कॉपी करें', print: 'प्रिंट / PDF सेव करें', whatsapp: 'WhatsApp पर भेजें', email: 'ईमेल खोलें', save: 'सेव करें', delete: 'मिटाएँ', cancel: 'रद्द करें', choose: 'अपनी भाषा चुनें', micHelp: 'या नीचे लिखें', keyOff: 'AI key नहीं है · डेमो मोड', low: 'मैं ठीक से समझ नहीं पाई। फिर से बोलें या लिखें।', lang: 'भाषा' },
  te: { name: 'తెలుగు', hello: 'నమస్తే. ఈ రోజు మీరు ఏమి రాయాలనుకుంటున్నారు?', title: 'మీ మాటలు, మీ భాషలో', subtitle: 'చెప్పండి, రాయడంలో నేను సహాయం చేస్తాను.', tap: 'మాట్లాడటానికి తాకండి', letters: 'నా లేఖలు', start: 'ప్రారంభించండి', back: 'వెనక్కి', next: 'తర్వాత', done: 'పూర్తయింది', listen: 'వింటున్నాను…', stop: 'మాట్లాడటం పూర్తయింది', confirm: 'ఇది సరైనదేనా?', change: 'ఏమైనా మార్చాలా?', copy: 'కాపీ చేయండి', print: 'ప్రింట్ / PDF సేవ్', whatsapp: 'WhatsAppలో పంపండి', email: 'ఈమెయిల్ తెరవండి', save: 'సేవ్ చేయండి', delete: 'తొలగించండి', cancel: 'రద్దు', choose: 'మీ భాషను ఎంచుకోండి', micHelp: 'లేదా క్రింద టైప్ చేయండి', keyOff: 'AI key లేదు · డెమో మోడ్', low: 'నాకు సరిగ్గా అర్థం కాలేదు. మళ్లీ చెప్పండి లేదా టైప్ చేయండి.', lang: 'భాష' },
  ta: { name: 'தமிழ்', hello: 'வணக்கம். இன்று என்ன எழுத வேண்டும்?', title: 'உங்கள் சொற்கள், உங்கள் மொழியில்', subtitle: 'சொல்லுங்கள், எழுத நான் உதவுகிறேன்.', tap: 'பேசத் தொடத் தட்டுங்கள்', letters: 'என் கடிதங்கள்', start: 'தொடங்குங்கள்', back: 'பின்னால்', next: 'அடுத்து', done: 'முடிந்தது', listen: 'கேட்கிறேன்…', stop: 'பேசி முடித்தது', confirm: 'இது சரியா?', change: 'ஏதாவது மாற்ற வேண்டுமா?', copy: 'நகலெடு', print: 'அச்சிடு / PDF சேமி', whatsapp: 'WhatsApp-ல் அனுப்பு', email: 'மின்னஞ்சலைத் திற', save: 'சேமி', delete: 'நீக்கு', cancel: 'ரத்து', choose: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்', micHelp: 'அல்லது கீழே தட்டச்சு செய்யவும்', keyOff: 'AI key இல்லை · டெமோ முறை', low: 'சரியாகப் புரியவில்லை. மீண்டும் சொல்லுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.', lang: 'மொழி' },
  en: { name: 'English', hello: 'Hello. What would you like to write today?', title: 'What would you like to write?', subtitle: 'Say it or type it. I will help put it into writing.', tap: 'Tap to speak', letters: 'My letters', start: 'Send request', back: 'Back', next: 'Next', done: 'Done', listen: 'Listening…', stop: 'I am done speaking', confirm: 'Is this correct?', change: 'Would you like to change anything?', copy: 'Copy', print: 'Print / Save PDF', whatsapp: 'Send on WhatsApp', email: 'Open email', save: 'Save', delete: 'Delete', cancel: 'Cancel', choose: 'Choose your language', micHelp: 'Or type below', keyOff: 'AI key not set · Demo mode', low: 'I did not catch that. Please say it again or type it.', lang: 'Language' }
};

const DEMOS = [
  { id: 'pension', lang: 'hi', request: 'Pension office ko batana hai, do mahine se pension nahi aayi.', recipient: 'Pension Office', type: 'letter', fields: { 'PPO number': '' }, question: 'Aapka PPO number kya hai?', draft: 'To,\nThe Pension Officer\n\nSubject: Request regarding non-receipt of pension\n\nRespected Sir/Madam,\nI have not received my pension for the last two months. Kindly look into the matter and help resolve it at the earliest.\n\nYours faithfully,\n[Your name]\nPPO number: [PPO number]' },
  { id: 'birthday', lang: 'te', request: 'నా మనవరాలికి పుట్టినరోజు శుభాకాంక్షలు చెప్పాలి.', recipient: 'మనవరాలు', type: 'whatsapp', fields: { 'Name': '' }, question: 'మీ మనవరాలి పేరు ఏమిటి?', draft: '[Name], నీకు పుట్టినరోజు శుభాకాంక్షలు! నీ జీవితం ఆనందం, ఆరోగ్యం, నవ్వులతో నిండాలి. చాలా ప్రేమతో, నానమ్మ.' },
  { id: 'electricity', lang: 'en', request: 'Hinglish: electricity bill bahut zyada hai, complaint email likho.', recipient: 'Electricity Office', type: 'email', fields: { 'Bill number': '' }, question: 'What is the bill number? You can say it in groups of four.', draft: 'To: [Electricity office email]\nSubject: Request to review my electricity bill\n\nDear Sir/Madam,\nMy recent electricity bill appears to be much higher than expected. Please review the meter reading and bill calculation. My bill number is [Bill number].\n\nThank you,\n[Your name]' }
];

const locale = { hi: 'hi-IN', te: 'te-IN', ta: 'ta-IN', en: 'en-IN' };
const VOICE_COPY = {
  en: { fallback: 'Take your time. Tap “I’m finished” when done; I will also stop after 8 seconds of silence.', waiting: 'Listening for your words…', heard: 'I heard:', error: 'Microphone access was blocked or interrupted. Check browser permission and try again.', finishing: 'Finishing your recording…', talkMore: 'Talk more' },
  hi: { fallback: 'आराम से बोलें। पूरा होने पर “बोलना पूरा हुआ” दबाएँ; 8 सेकंड चुप रहने पर मैं अपने आप रुक जाऊँगी।', waiting: 'आपकी बात सुन रही हूँ…', heard: 'मैंने सुना:', error: 'माइक्रोफ़ोन नहीं चल सका। ब्राउज़र की अनुमति जाँचें और फिर कोशिश करें।', finishing: 'आपकी रिकॉर्डिंग पूरी की जा रही है…', talkMore: 'और बोलें' },
  te: { fallback: 'నెమ్మదిగా మాట్లాడండి. పూర్తయ్యాక “మాట్లాడటం పూర్తయింది” నొక్కండి; 8 సెకన్లు మౌనంగా ఉంటే నేను ఆగుతాను.', waiting: 'మీ మాటలు వింటున్నాను…', heard: 'నేను విన్నది:', error: 'మైక్రోఫోన్ పనిచేయలేదు. బ్రౌజర్ అనుమతిని తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.', finishing: 'మీ రికార్డింగ్‌ను పూర్తి చేస్తున్నాను…', talkMore: 'మరింత మాట్లాడండి' },
  ta: { fallback: 'நிதானமாகப் பேசுங்கள். முடிந்ததும் “பேசி முடிந்தது” என்பதைத் தட்டுங்கள்; 8 விநாடிகள் அமைதியாக இருந்தால் நான் நிறுத்துவேன்.', waiting: 'உங்கள் சொற்களைக் கேட்கிறேன்…', heard: 'நான் கேட்டது:', error: 'மைக்ரோஃபోన్ இயங்கவில்லை. உலாவி அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.', finishing: 'உங்கள் பதிவை முடிக்கிறேன்…', talkMore: 'மேலும் பேசுங்கள்' }
};
const requestPlaceholder = { hi: 'उदाहरण: मेरी पेंशन दो महीने से नहीं आई है', te: 'ఉదాహరణ: రెండు నెలలుగా నా పెన్షన్ రాలేదు', ta: 'எடுத்துக்காட்டு: இரண்டு மாதங்களாக என் ஓய்வூதியம் வரவில்லை', en: 'For example: My pension has not arrived for two months' };
const EXTRA = {
  en: { sample: 'Try a sample', yes: 'Yes, continue', changeWhatsApp: 'Change to WhatsApp', formatStep: 'STEP 1 · FORMAT', detailsStep: 'STEP 2 · DETAILS', draftStep: 'STEP 3 · REVIEW YOUR DRAFT', readyStep: 'STEP 4 · READY', oneQuestion: 'One question at a time', numberHint: 'Speak or type your answer. I will ask one detail at a time.', fillLater: 'Fill this in later', improve: 'Improve with AI', ready: 'Your draft is ready', letterHelp: 'Print this letter, sign it, and take it to the office.', emailHelp: 'Open the email draft and add the recipient address if needed.', whatsappHelp: 'Choose the person you want to message in WhatsApp.', formHelp: 'Print your answers and check them before submitting.', deleteRequest: 'Delete request', deleteAll: 'Delete all letters', savedEmpty: 'Your saved letters and messages will appear here.', voiceUnavailable: 'Voice input is not available in this browser. Typing works below.', toHome: 'Back home' },
  hi: { sample: 'उदाहरण आज़माएँ', yes: 'हाँ, आगे बढ़ें', changeWhatsApp: 'WhatsApp संदेश चुनें', formatStep: 'चरण 1 · प्रारूप', detailsStep: 'चरण 2 · जानकारी', draftStep: 'चरण 3 · मसौदा देखें', readyStep: 'चरण 4 · तैयार', oneQuestion: 'एक बार में एक सवाल', numberHint: 'बोलकर या लिखकर जवाब दें। मैं एक बार में एक जानकारी पूछूँगी।', fillLater: 'यह जानकारी बाद में भरें', improve: 'AI से सुधारें', ready: 'आपका मसौदा तैयार है', letterHelp: 'पत्र प्रिंट करें, हस्ताक्षर करें और दफ़्तर में दें।', emailHelp: 'ईमेल मसौदा खोलें और ज़रूरत हो तो प्राप्तकर्ता का पता जोड़ें।', whatsappHelp: 'WhatsApp में संदेश पाने वाला व्यक्ति चुनें।', formHelp: 'जवाब प्रिंट करें और जमा करने से पहले जाँचें।', deleteRequest: 'यह अनुरोध मिटाएँ', deleteAll: 'सब कुछ मिटाएँ', savedEmpty: 'आपके सेव किए हुए पत्र और संदेश यहाँ दिखेंगे।', voiceUnavailable: 'इस ब्राउज़र में आवाज़ उपलब्ध नहीं है। नीचे लिख सकते हैं।', toHome: 'मुख्य पृष्ठ' },
  te: { sample: 'నమూనా ప్రయత్నించండి', yes: 'అవును, కొనసాగించండి', changeWhatsApp: 'WhatsApp సందేశంగా మార్చండి', formatStep: 'దశ 1 · రూపం', detailsStep: 'దశ 2 · వివరాలు', draftStep: 'దశ 3 · ముసాయిదా చూడండి', readyStep: 'దశ 4 · సిద్ధం', oneQuestion: 'ఒక్కసారి ఒక ప్రశ్న', numberHint: 'మాట్లాడి లేదా టైప్ చేసి సమాధానం ఇవ్వండి. ఒక్కోసారి ఒక్క వివరమే అడుగుతాను.', fillLater: 'దీన్ని తర్వాత నింపండి', improve: 'AIతో మెరుగుపరచండి', ready: 'మీ ముసాయిదా సిద్ధంగా ఉంది', letterHelp: 'లేఖను ప్రింట్ చేసి, సంతకం చేసి కార్యాలయానికి తీసుకెళ్లండి.', emailHelp: 'ఈమెయిల్ ముసాయిదాను తెరిచి, అవసరమైతే గ్రహీత చిరునామా జోడించండి.', whatsappHelp: 'WhatsAppలో సందేశం పంపాల్సిన వ్యక్తిని ఎంచుకోండి.', formHelp: 'జవాబులను ప్రింట్ చేసి సమర్పించే ముందు తనిఖీ చేయండి.', deleteRequest: 'ఈ అభ్యర్థనను తొలగించండి', deleteAll: 'అన్నీ తొలగించండి', savedEmpty: 'మీ సేవ్ చేసిన లేఖలు, సందేశాలు ఇక్కడ కనిపిస్తాయి.', voiceUnavailable: 'ఈ బ్రౌజర్‌లో వాయిస్ అందుబాటులో లేదు. కింద టైప్ చేయవచ్చు.', toHome: 'హోమ్‌కు తిరిగి' },
  ta: { sample: 'மாதிரியை முயற்சிக்கவும்', yes: 'ஆம், தொடரவும்', changeWhatsApp: 'WhatsApp செய்தியாக மாற்றவும்', formatStep: 'படி 1 · வடிவம்', detailsStep: 'படி 2 · விவரங்கள்', draftStep: 'படி 3 · வரைவைப் பார்க்கவும்', readyStep: 'படி 4 · தயார்', oneQuestion: 'ஒரு நேரத்தில் ஒரு கேள்வி', numberHint: 'பேசவோ தட்டச்சு செய்யவோலாம். ஒரே நேரத்தில் ஒரு விவரத்தை மட்டும் கேட்பேன்.', fillLater: 'இதைப் பின்னர் நிரப்பவும்', improve: 'AI மூலம் மேம்படுத்து', ready: 'உங்கள் வரைவு தயார்', letterHelp: 'கடிதத்தை அச்சிட்டு, கையொப்பமிட்டு அலுவலகத்தில் கொடுக்கவும்.', emailHelp: 'மின்னஞ்சல் வரைவைத் திறந்து, தேவைப்பட்டால் பெறுநர் முகவரியைச் சேர்க்கவும்.', whatsappHelp: 'WhatsApp-ல் செய்தி அனுப்ப வேண்டிய நபரைத் தேர்ந்தெடுக்கவும்.', formHelp: 'பதில்களை அச்சிட்டு சமர்ப்பிக்கும் முன் சரிபார்க்கவும்.', deleteRequest: 'இந்த கோரிக்கையை நீக்கு', deleteAll: 'அனைத்தையும் நீக்கு', savedEmpty: 'சேமித்த கடிதங்களும் செய்திகளும் இங்கே தோன்றும்.', voiceUnavailable: 'இந்த உலாவியில் குரல் வசதி இல்லை. கீழே தட்டச்சு செய்யலாம்.', toHome: 'முகப்புக்குத் திரும்பு' }
};
const labelType = (type, language = 'en') => ({ letter: { en: 'Formal letter', hi: 'औपचारिक पत्र', te: 'అధికారిక లేఖ', ta: 'முறையான கடிதம்' }, email: { en: 'Email', hi: 'ईमेल', te: 'ఈమెయిల్', ta: 'மின்னஞ்சல்' }, whatsapp: { en: 'WhatsApp message', hi: 'WhatsApp संदेश', te: 'WhatsApp సందేశం', ta: 'WhatsApp செய்தி' }, form: { en: 'Form answers', hi: 'फ़ॉर्म के जवाब', te: 'ఫారమ్ సమాధానాలు', ta: 'படிவ பதில்கள்' } }[type]?.[language] || 'Letter');
const TEMPLATE_PROMPT = { en: 'Choose a sample flow to try', hi: 'आज़माने के लिए एक उदाहरण चुनें', te: 'ప్రయత్నించడానికి ఒక నమూనాను ఎంచుకోండి', ta: 'முயற்சிக்க ஒரு மாதிரியைத் தேர்ந்தெடுக்கவும்' };
const TEMPLATE_CHANGE = { en: 'Change', hi: 'बदलें', te: 'మార్చండి', ta: 'மாற்று' };
const MODE_SWITCH_COPY = {
  en: { label: 'Writing mode', ai: 'AI writing', demo: 'Demo mode', continueDemo: 'Continue in demo mode' },
  hi: { label: 'लिखने का तरीका', ai: 'AI से लिखें', demo: 'डेमो मोड', continueDemo: 'डेमो मोड में जारी रखें' },
  te: { label: 'రచనా విధానం', ai: 'AI రచన', demo: 'డెమో మోడ్', continueDemo: 'డెమో మోడ్‌లో కొనసాగించండి' },
  ta: { label: 'எழுதும் முறை', ai: 'AI எழுத்து', demo: 'டெமோ முறை', continueDemo: 'டெமோ முறையில் தொடரவும்' }
};
const DEMO_FLOWS = {
  en: { pension: 'Pension letter', whatsapp: 'WhatsApp message', email: 'Email to an office' },
  hi: { pension: 'पेंशन पत्र', whatsapp: 'WhatsApp संदेश', email: 'कार्यालय को ईमेल' },
  te: { pension: 'పెన్షన్ లేఖ', whatsapp: 'WhatsApp సందేశం', email: 'కార్యాలయానికి ఈమెయిల్' },
  ta: { pension: 'ஓய்வூதியக் கடிதம்', whatsapp: 'WhatsApp செய்தி', email: 'அலுவலகத்திற்கு மின்னஞ்சல்' }
};
const DEMO_GUIDANCE = {
  en: {
    pension: 'Describe the pension problem and key details. Example: My pension has not arrived for two months.',
    whatsapp: 'Say the message you want to send. Include the person’s name if you want.',
    email: 'Describe the issue and the points you want included in the email.'
  },
  hi: {
    pension: 'पेंशन की समस्या और ज़रूरी जानकारी बताएँ। उदाहरण: मुझे दो महीने से पेंशन नहीं मिली है।',
    whatsapp: 'जो संदेश भेजना है, वह बताएँ। चाहें तो व्यक्ति का नाम भी बताएँ।',
    email: 'समस्या और ईमेल में शामिल करने वाली ज़रूरी बातें बताएँ।'
  },
  te: {
    pension: 'పెన్షన్ సమస్యను, ముఖ్యమైన వివరాలను చెప్పండి. ఉదాహరణ: రెండు నెలలుగా నాకు పెన్షన్ రాలేదు.',
    whatsapp: 'మీరు పంపాలనుకునే సందేశాన్ని చెప్పండి. కావాలంటే వారి పేరును కూడా చెప్పండి.',
    email: 'సమస్యను, ఈమెయిల్‌లో చేర్చాల్సిన ముఖ్యమైన విషయాలను చెప్పండి.'
  },
  ta: {
    pension: 'ஓய்வூதியப் பிரச்சினையையும் முக்கிய விவரங்களையும் சொல்லுங்கள். எடுத்துக்காட்டு: இரண்டு மாதங்களாக எனக்கு ஓய்வூதியம் வரவில்லை.',
    whatsapp: 'நீங்கள் அனுப்ப விரும்பும் செய்தியைச் சொல்லுங்கள். விரும்பினால் பெயரையும் சொல்லுங்கள்.',
    email: 'பிரச்சினையையும் மின்னஞ்சலில் சேர்க்க வேண்டிய முக்கிய விவரங்களையும் சொல்லுங்கள்.'
  }
};
const DEMO_PLACEHOLDERS = {
  en: { pension: 'Example: My pension has not arrived for two months', whatsapp: 'Example: Happy birthday, Anita. Wishing you a lovely year.', email: 'Example: My electricity bill is much higher than usual' },
  hi: { pension: 'उदाहरण: मुझे दो महीने से पेंशन नहीं मिली है', whatsapp: 'उदाहरण: अनीता, जन्मदिन की बहुत शुभकामनाएँ', email: 'उदाहरण: मेरा बिजली का बिल बहुत ज़्यादा आया है' },
  te: { pension: 'ఉదాహరణ: రెండు నెలలుగా నాకు పెన్షన్ రాలేదు', whatsapp: 'ఉదాహరణ: అనిత, పుట్టినరోజు శుభాకాంక్షలు', email: 'ఉదాహరణ: నా విద్యుత్ బిల్లు చాలా ఎక్కువగా వచ్చింది' },
  ta: { pension: 'எடுத்துக்காட்டு: இரண்டு மாதங்களாக எனக்கு ஓய்வூதியம் வரவில்லை', whatsapp: 'எடுத்துக்காட்டு: அனிதா, இனிய பிறந்தநாள் வாழ்த்துகள்', email: 'எடுத்துக்காட்டு: என் மின்சாரக் கட்டணம் மிகவும் அதிகமாக வந்துள்ளது' }
};
const FLOW_TEXT = {
  en: { aiReady: 'Writing assistant ready', demoMode: 'Choose a sample to see how it works', demoUnavailable: 'Writing help is unavailable right now. Your text is still here. Try again or choose a sample.', retry: 'Retry', answerPlaceholder: 'Type your answer', confirmField: 'Please check this detail', confirmValue: (field, value) => `${field}: ${value}`, confirmQuestion: 'Is this correct?', yes: 'Yes, correct', no: 'No, change it', skip: 'Fill this in later', copied: 'Copied', copyFailed: 'Select and copy the draft text', storageError: 'Private storage could not be opened on this browser.', savedError: 'Could not save this request securely.', deleteOne: 'Delete this saved request permanently?', deleteAll: 'Delete all saved requests permanently?', deletedAll: 'All saved requests were deleted.', footer: 'Your words, ready when you are.', answerSecret: 'Never share an OTP, PIN, CVV, or password. That detail was discarded.', aiFailure: 'The writing assistant did not respond. Your request is still here. Try again.', aiInvalid: 'The reply was unclear. Your request is still here. Please try again.', waiting: 'Preparing the next step...' },
  hi: { aiReady: 'AI सहायक तैयार है · निजी जानकारी इसी डिवाइस पर रहती है', demoMode: 'डेमो मोड · कोई उदाहरण आज़माएँ', demoUnavailable: 'AI उपलब्ध नहीं है। कोई उदाहरण आज़माएँ; आपका लिखा हुआ यहीं है।', retry: 'फिर से कोशिश करें', answerPlaceholder: 'अपना जवाब लिखें', confirmField: 'कृपया इस जानकारी को जाँचें', confirmValue: (field, value) => `${field}: ${value}`, confirmQuestion: 'क्या यह सही है?', yes: 'हाँ, सही है', no: 'नहीं, बदलें', skip: 'यह जानकारी बाद में भरें', copied: 'कॉपी हो गया', copyFailed: 'मसौदे का पाठ चुनकर कॉपी करें', storageError: 'इस ब्राउज़र में निजी स्टोरेज नहीं खुल सका।', savedError: 'यह अनुरोध सुरक्षित रूप से सेव नहीं हो सका।', deleteOne: 'क्या यह सेव किया हुआ अनुरोध हमेशा के लिए मिटाएँ?', deleteAll: 'क्या सभी सेव किए अनुरोध हमेशा के लिए मिटाएँ?', deletedAll: 'सभी सेव किए अनुरोध मिटा दिए गए।', footer: 'हर व्यक्ति की बात को जगह देने के लिए बनाया गया।', answerSecret: 'OTP, PIN, CVV या पासवर्ड साझा न करें। वह जानकारी हटा दी गई है।', aiFailure: 'लेखन सहायक से संपर्क नहीं हो सका। आपका अनुरोध सुरक्षित है। फिर से कोशिश करें।', aiInvalid: 'सहायक का जवाब स्पष्ट नहीं था। आपका अनुरोध सुरक्षित है। फिर से कोशिश करें।', waiting: 'एक क्षण, मैं सोच रही हूँ…' },
  te: { aiReady: 'AI సహాయకుడు సిద్ధంగా ఉన్నాడు · వ్యక్తిగత వివరాలు ఈ పరికరంలోనే ఉంటాయి', demoMode: 'డెమో మోడ్ · ఒక నమూనా అభ్యర్థన ప్రయత్నించండి', demoUnavailable: 'AI అమర్చలేదు. ఒక నమూనా ప్రయత్నించండి; మీరు టైప్ చేసినది ఇక్కడే ఉంది.', retry: 'మళ్లీ ప్రయత్నించండి', answerPlaceholder: 'మీ సమాధానాన్ని టైప్ చేయండి', confirmField: 'దయచేసి ఈ వివరాన్ని తనిఖీ చేయండి', confirmValue: (field, value) => `${field}: ${value}`, confirmQuestion: 'ఇది సరైనదేనా?', yes: 'అవును, సరైనది', no: 'కాదు, మార్చాలి', skip: 'దీన్ని తర్వాత నింపండి', copied: 'కాపీ అయింది', copyFailed: 'ముసాయిదా పాఠ్యాన్ని ఎంచుకుని కాపీ చేయండి', storageError: 'ఈ బ్రౌజర్‌లో వ్యక్తిగత నిల్వను తెరవలేకపోయాం.', savedError: 'ఈ అభ్యర్థనను సురక్షితంగా సేవ్ చేయలేకపోయాం.', deleteOne: 'ఈ సేవ్ చేసిన అభ్యర్థనను శాశ్వతంగా తొలగించాలా?', deleteAll: 'సేవ్ చేసిన అన్ని అభ్యర్థనలను శాశ్వతంగా తొలగించాలా?', deletedAll: 'సేవ్ చేసిన అన్ని అభ్యర్థనలు తొలగించబడ్డాయి.', footer: 'ప్రతి ఒక్కరి మాటకు విలువనిచ్చేలా రూపొందించబడింది.', answerSecret: 'OTP, PIN, CVV లేదా పాస్‌వర్డ్‌ను పంచుకోవద్దు. ఆ వివరాన్ని తొలగించాం.', aiFailure: 'రచనా సహాయకుడిని చేరుకోలేకపోయాం. మీ అభ్యర్థన భద్రంగా ఉంది. మళ్లీ ప్రయత్నించండి.', aiInvalid: 'సహాయకుడి సమాధానం స్పష్టంగా లేదు. మీ అభ్యర్థన భద్రంగా ఉంది. మళ్లీ ప్రయత్నించండి.', waiting: 'ఒక్క క్షణం, ఆలోచిస్తున్నాను…' },
  ta: { aiReady: 'AI உதவியாளர் தயார் · தனிப்பட்ட விவரங்கள் இந்தச் சாதனத்தில் மட்டுமே இருக்கும்', demoMode: 'டெமோ முறை · மாதிரி கோரிக்கையை முயற்சிக்கவும்', demoUnavailable: 'AI அமைக்கப்படவில்லை. மாதிரி கோரிக்கையை முயற்சிக்கவும்; உங்கள் உரை இங்கே உள்ளது.', retry: 'மீண்டும் முயற்சிக்கவும்', answerPlaceholder: 'உங்கள் பதிலைத் தட்டச்சு செய்யவும்', confirmField: 'இந்த விவரத்தைச் சரிபார்க்கவும்', confirmValue: (field, value) => `${field}: ${value}`, confirmQuestion: 'இது சரியா?', yes: 'ஆம், சரி', no: 'இல்லை, மாற்றவும்', skip: 'இதைப் பின்னர் நிரப்பவும்', copied: 'நகலெடுக்கப்பட்டது', copyFailed: 'வரைவைத் தேர்ந்தெடுத்து நகலெடுக்கவும்', storageError: 'இந்த உலாவியில் தனிப்பட்ட சேமிப்பிடத்தைத் திறக்க முடியவில்லை.', savedError: 'இந்தக் கோரிக்கையைப் பாதுகாப்பாகச் சேமிக்க முடியவில்லை.', deleteOne: 'சேமித்த இந்தக் கோரிக்கையை நிரந்தரமாக நீக்கவா?', deleteAll: 'சேமித்த எல்லா கோரிக்கைகளையும் நிரந்தரமாக நீக்கவா?', deletedAll: 'சேமித்த எல்லா கோரிக்கைகளும் நீக்கப்பட்டன.', footer: 'ஒவ்வொருவரின் குரலுக்கும் உதவியாக உருவாக்கப்பட்டது.', answerSecret: 'OTP, PIN, CVV அல்லது கடவுச்சொல்லைப் பகிர வேண்டாம். அந்த விவரம் நீக்கப்பட்டது.', aiFailure: 'எழுத்து உதவியாளரைத் தொடர்புகொள்ள முடியவில்லை. உங்கள் கோரிக்கை பாதுகாப்பாக உள்ளது. மீண்டும் முயற்சிக்கவும்.', aiInvalid: 'உதவியாளரின் பதில் தெளிவாக இல்லை. உங்கள் கோரிக்கை பாதுகாப்பாக உள்ளது. மீண்டும் முயற்சிக்கவும்.', waiting: 'ஒரு நிமிடம், யோசிக்கிறேன்…' }
};
const TURN_PROMPTS = {
  en: { accept: 'Yes, this format is right. Continue by asking only for a necessary detail that is still missing.', change: (type) => `Use ${labelType(type, 'en')} for this same request. Preserve what I already told you and ask only for a necessary missing detail.`, answer: (field, token) => `The answer for ${field} is ${token}. Keep this private value on my device and continue using the conversation context.`, revise: 'Please revise the current draft according to my latest request. Keep all facts and placeholders accurate.', switch: 'Use English for all assistant replies and for the complete draft. Preserve the current meaning, facts, and private placeholders.' },
  hi: { accept: 'हाँ, यह प्रारूप सही है। अब केवल वही ज़रूरी जानकारी पूछें जो अभी नहीं मिली है।', change: (type) => `इसी अनुरोध के लिए ${labelType(type, 'hi')} का उपयोग करें। पहले दी गई जानकारी बनाए रखें और केवल ज़रूरी छूटी हुई जानकारी पूछें।`, answer: (field, token) => `${field} का उत्तर ${token} है। यह निजी जानकारी मेरे डिवाइस पर ही रखें और बातचीत के संदर्भ के अनुसार आगे बढ़ें।`, revise: 'मेरे नवीनतम अनुरोध के अनुसार इस मसौदे को सुधारें। सभी तथ्य और निजी संकेत सही रखें।', switch: 'सभी जवाब और पूरा मसौदा हिन्दी में दें। मौजूदा अर्थ, तथ्य और निजी संकेत बनाए रखें।' },
  te: { accept: 'అవును, ఈ రూపం సరైనది. ఇంకా అవసరమైన వివరాలు మాత్రమే అడిగి కొనసాగించండి.', change: (type) => `ఇదే అభ్యర్థనకు ${labelType(type, 'te')} ఉపయోగించండి. నేను ఇప్పటికే చెప్పిన వివరాలను అలాగే ఉంచి, అవసరమైన మిగిలిన వివరాలను మాత్రమే అడగండి.`, answer: (field, token) => `${field} సమాధానం ${token}. ఈ వ్యక్తిగత వివరాన్ని నా పరికరంలోనే ఉంచి, సంభాషణ సందర్భంతో కొనసాగించండి.`, revise: 'నా తాజా అభ్యర్థన ప్రకారం ఈ ముసాయిదాను సవరించండి. అన్ని వాస్తవాలు, వ్యక్తిగత సూచికలను సరిగ్గా ఉంచండి.', switch: 'అన్ని సమాధానాలు, మొత్తం ముసాయిదా తెలుగులో ఇవ్వండి. ప్రస్తుత అర్థం, వాస్తవాలు, వ్యక్తిగత సూచికలను అలాగే ఉంచండి.' },
  ta: { accept: 'ஆம், இந்த வடிவம் சரி. இன்னும் தேவையான விடுபட்ட விவரங்களை மட்டும் கேட்டு தொடருங்கள்.', change: (type) => `இந்தக் கோரிக்கைக்கு ${labelType(type, 'ta')} பயன்படுத்துங்கள். நான் ஏற்கெனவே கூறிய விவரங்களைப் பாதுகாத்து, தேவையான விடுபட்ட விவரங்களை மட்டும் கேளுங்கள்.`, answer: (field, token) => `${field} பதில் ${token}. இந்தத் தனிப்பட்ட விவரத்தை என் சாதனத்திலேயே வைத்து, உரையாடலின் சூழலுடன் தொடருங்கள்.`, revise: 'எனது சமீபத்திய கோரிக்கைக்கு ஏற்ப இந்த வரைவைத் திருத்துங்கள். எல்லா உண்மைகளையும் தனிப்பட்ட குறியீடுகளையும் சரியாகப் பாதுகாக்கவும்.', switch: 'எல்லா பதில்களையும் முழு வரைவையும் தமிழில் வழங்குங்கள். தற்போதைய பொருள், உண்மைகள், தனிப்பட்ட குறியீடுகளைப் பாதுகாக்கவும்.' }
};
const API_ERRORS = {
  en: { AI_RATE_LIMIT: 'Too many requests. Please wait a moment and try again.', AI_TIMEOUT: 'The writing assistant took too long to respond. Your request is safe; please retry.', AI_NOT_CONFIGURED: 'The AI key is not configured. Your request is still here.', AI_INVALID_RESPONSE: 'The writing assistant sent an unclear response. Your request is safe; please retry.' },
  hi: { AI_RATE_LIMIT: 'बहुत अधिक अनुरोध हुए हैं। कृपया थोड़ी देर बाद फिर कोशिश करें।', AI_TIMEOUT: 'लेखन सहायक का जवाब आने में अधिक समय लगा। आपका अनुरोध सुरक्षित है; फिर कोशिश करें।', AI_NOT_CONFIGURED: 'AI key सेट नहीं है। आपका अनुरोध यहीं सुरक्षित है।', AI_INVALID_RESPONSE: 'लेखन सहायक का जवाब स्पष्ट नहीं था। आपका अनुरोध सुरक्षित है; फिर कोशिश करें।' },
  te: { AI_RATE_LIMIT: 'చాలా అభ్యర్థనలు వచ్చాయి. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.', AI_TIMEOUT: 'రచనా సహాయకుడి సమాధానం ఆలస్యమైంది. మీ అభ్యర్థన భద్రంగా ఉంది; మళ్లీ ప్రయత్నించండి.', AI_NOT_CONFIGURED: 'AI key అమర్చలేదు. మీ అభ్యర్థన ఇక్కడే ఉంది.', AI_INVALID_RESPONSE: 'రచనా సహాయకుడి సమాధానం స్పష్టంగా లేదు. మీ అభ్యర్థన భద్రంగా ఉంది; మళ్లీ ప్రయత్నించండి.' },
  ta: { AI_RATE_LIMIT: 'பல கோரிக்கைகள் வந்துள்ளன. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.', AI_TIMEOUT: 'எழுத்து உதவியாளரின் பதில் தாமதமானது. உங்கள் கோரிக்கை பாதுகாப்பாக உள்ளது; மீண்டும் முயற்சிக்கவும்.', AI_NOT_CONFIGURED: 'AI key அமைக்கப்படவில்லை. உங்கள் கோரிக்கை இங்கே பாதுகாப்பாக உள்ளது.', AI_INVALID_RESPONSE: 'எழுத்து உதவியாளரின் பதில் தெளிவாக இல்லை. உங்கள் கோரிக்கை பாதுகாப்பாக உள்ளது; மீண்டும் முயற்சிக்கவும்.' }
};
const SESSION_TEXT = {
  en: { expired: 'This request was unopened for 30 days. Private details were removed. Please provide them again.', formatConfirm: { letter: 'You want to write a formal letter, correct?', email: 'You want to write an email, correct?', whatsapp: 'You want to write a WhatsApp message, correct?' }, fieldPrompt: 'Please share this detail:', draftLabel: 'Draft text' },
  hi: { expired: 'यह अनुरोध 30 दिनों तक नहीं खोला गया। निजी जानकारी हटा दी गई है। कृपया उसे फिर से दें।', formatConfirm: { letter: 'आप एक औपचारिक पत्र लिखना चाहते हैं, सही है?', email: 'आप एक ईमेल लिखना चाहते हैं, सही है?', whatsapp: 'आप WhatsApp संदेश लिखना चाहते हैं, सही है?' }, fieldPrompt: 'कृपया यह जानकारी दें:', draftLabel: 'मसौदे का पाठ' },
  te: { expired: 'ఈ అభ్యర్థనను 30 రోజులుగా తెరవలేదు. వ్యక్తిగత వివరాలు తొలగించబడ్డాయి. దయచేసి వాటిని మళ్లీ ఇవ్వండి.', formatConfirm: { letter: 'మీరు అధికారిక లేఖ రాయాలనుకుంటున్నారు, అవునా?', email: 'మీరు ఈమెయిల్ రాయాలనుకుంటున్నారు, అవునా?', whatsapp: 'మీరు WhatsApp సందేశం రాయాలనుకుంటున్నారు, అవునా?' }, fieldPrompt: 'దయచేసి ఈ వివరాన్ని చెప్పండి:', draftLabel: 'ముసాయిదా పాఠ్యం' },
  ta: { expired: 'இந்தக் கோரிக்கை 30 நாட்களாகத் திறக்கப்படவில்லை. தனிப்பட்ட விவரங்கள் நீக்கப்பட்டன. அவற்றை மீண்டும் வழங்கவும்.', formatConfirm: { letter: 'நீங்கள் ஒரு முறையான கடிதம் எழுத விரும்புகிறீர்கள், சரிதானே?', email: 'நீங்கள் ஒரு மின்னஞ்சல் எழுத விரும்புகிறீர்கள், சரிதானே?', whatsapp: 'நீங்கள் WhatsApp செய்தி எழுத விரும்புகிறீர்கள், சரிதானே?' }, fieldPrompt: 'இந்த விவரத்தைத் தெரிவிக்கவும்:', draftLabel: 'வரைவு உரை' }
};
const ACTION_STATUS = {
  en: { start: 'Preparing your next step…', answer: 'Using your answer…', revise: 'Updating your draft…', retry: 'Trying again…', continue: 'Preparing the next step…', loading: 'Loading your saved requests…', checking: 'Checking writing options…', save: 'Saving on this device…', saved: 'Saved on this device', saveError: 'Could not save on this device', copying: 'Copying…', deleting: 'Deleting…' },
  hi: { start: 'अगला कदम तैयार हो रहा है…', answer: 'आपका जवाब जोड़ा जा रहा है…', revise: 'मसौदा बदला जा रहा है…', retry: 'फिर से कोशिश हो रही है…', continue: 'अगला कदम तैयार हो रहा है…', loading: 'सेव किए अनुरोध खुल रहे हैं…', checking: 'लिखने के विकल्प देखे जा रहे हैं…', save: 'इस डिवाइस पर सेव हो रहा है…', saved: 'इस डिवाइस पर सेव है', saveError: 'इस डिवाइस पर सेव नहीं हो पाया', copying: 'कॉपी हो रहा है…', deleting: 'मिटाया जा रहा है…' },
  te: { start: 'తర్వాతి దశ సిద్ధమవుతోంది…', answer: 'మీ సమాధానం జోడిస్తోంది…', revise: 'ముసాయిదాను మారుస్తోంది…', retry: 'మళ్లీ ప్రయత్నిస్తోంది…', continue: 'తర్వాతి దశ సిద్ధమవుతోంది…', loading: 'సేవ్ చేసిన అభ్యర్థనలు తెరుస్తోంది…', checking: 'రచనా ఎంపికలను చూస్తోంది…', save: 'ఈ పరికరంలో సేవ్ అవుతోంది…', saved: 'ఈ పరికరంలో సేవ్ అయింది', saveError: 'ఈ పరికరంలో సేవ్ కాలేదు', copying: 'కాపీ అవుతోంది…', deleting: 'తొలగిస్తోంది…' },
  ta: { start: 'அடுத்த படி தயாராகிறது…', answer: 'உங்கள் பதில் சேர்க்கப்படுகிறது…', revise: 'வரைவு புதுப்பிக்கப்படுகிறது…', retry: 'மீண்டும் முயற்சிக்கிறது…', continue: 'அடுத்த படி தயாராகிறது…', loading: 'சேமித்த கோரிக்கைகள் திறக்கப்படுகின்றன…', checking: 'எழுதும் விருப்பங்கள் சரிபார்க்கப்படுகின்றன…', save: 'இந்தச் சாதனத்தில் சேமிக்கப்படுகிறது…', saved: 'இந்தச் சாதனத்தில் சேமிக்கப்பட்டது', saveError: 'இந்தச் சாதனத்தில் சேமிக்க முடியவில்லை', copying: 'நகலெடுக்கப்படுகிறது…', deleting: 'நீக்கப்படுகிறது…' }
};
const freshSession = (demo) => {
  const { id: _demoId, createdAt: _createdAt, updatedAt: _updatedAt, ...details } = demo;
  return createSession({
    text: demo.request || '',
    language: demo.lang || 'en',
    id: crypto.randomUUID(),
    initial: { ...details, demoKind: demo.id, transcript: demo.request || '', stage: 'confirm', formatConfirmed: false, answers: {}, privateValues: {}, draft: demo.draft }
  });
};
const containsSecret = (text) => /\b(?:otp|one[ -]?time password|pin|cvv|cvc|password|upi pin)\b/i.test(text)
  || /पासवर्ड|ओटीपी|पिन|கடவுச்சொல்|ஒருமுறை கடவுச்சொல்|பின்|ரகசிய எண்|పాస్‌వర్డ్|ఒటిపి|పిన్|రహస్య సంఖ్య/i.test(text);
const isAffirmative = (text) => /^(?:yes|yeah|haan)\b/i.test(text.trim()) || /^(?:हाँ|हां|जी|ठीक|అవును|సరే|ஆம்|ஆமா|சரி)/u.test(text.trim());
const DEMO_NOTE = {
  en: 'Demo mode (no AI key): say or type a pension, birthday or electricity bill request. The sample asks a short follow-up.',
  hi: 'डेमो मोड (AI key नहीं): पेंशन, जन्मदिन या बिजली बिल के बारे में बोलें या लिखें। उदाहरण एक छोटा सवाल पूछेगा।',
  te: 'డెమో మోడ్ (AI key లేదు): పెన్షన్, పుట్టినరోజు లేదా కరెంట్ బిల్లు గురించి చెప్పండి లేదా టైప్ చేయండి. నమూనా ఒక చిన్న ప్రశ్న అడుగుతుంది.',
  ta: 'டெமோ முறை (AI key இல்லை): ஓய்வூதியம், பிறந்தநாள் அல்லது மின்கட்டணம் பற்றி பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள். மாதிரி ஒரு சிறிய கேள்வி கேட்கும்.'
};
const READBACK_LABEL = { en: 'Your answer', hi: 'आपका जवाब', te: 'మీ సమాధానం', ta: 'உங்கள் பதில்' };
const DEMO_LABELS = {
  en: ['Pension letter', 'Birthday message', 'Bill complaint'],
  hi: ['पेंशन पत्र', 'जन्मदिन संदेश', 'बिजली बिल शिकायत'],
  te: ['పెన్షన్ లేఖ', 'పుట్టినరోజు సందేశం', 'విద్యుత్ బిల్లు ఫిర్యాదు'],
  ta: ['ஓய்வூதியக் கடிதம்', 'பிறந்தநாள் வாழ்த்து', 'மின்கட்டணப் புகார்']
};

// Speech engines may return Devanagari, Telugu or Tamil digits; readback and masking need ASCII digits.
const normalizeDigits = (text) => String(text || '').replace(/[०-९౦-౯௦-௯]/g, (digit) => {
  const code = digit.charCodeAt(0);
  return String(code - (code >= 0x0C66 ? 0x0C66 : code >= 0x0BE6 ? 0x0BE6 : 0x0966));
});

function groupedReadback(value) {
  return String(value || '').replace(/\d[\d -]{5,}\d/g, (run) => {
    const digits = run.replace(/\D/g, '');
    return digits.length >= 7 ? digits.match(/.{1,4}/g).join(' ') : run;
  });
}

const localDraft = (session) => materializeDraft(session?.draft, session?.fields, session?.privateValues);

function emailCompose(session) {
  const draft = localDraft(session);
  const lines = draft.split('\n');
  const subjectIndex = lines.findIndex((line) => /^(subject|विषय|பொருள்|విషయం)\s*:/i.test(line.trim()));
  const recipientLine = lines.find((line) => /^(to|प्रति|பெறுநர்|కు)\s*:/i.test(line.trim())) || '';
  const recipientFromDraft = recipientLine.split(':').slice(1).join(':').trim();
  const recipient = session.recipient_email || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientFromDraft) ? recipientFromDraft : '');
  const subject = subjectIndex >= 0 ? lines[subjectIndex].replace(/^[^:]+:\s*/, '') : '';
  const body = lines.filter((line, index) => index !== subjectIndex && !/^(to|प्रति|பெறுநர்|కు)\s*:/i.test(line.trim())).join('\n').trim();
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function displayFieldName(field, language) {
  const value = String(field || '');
  const labels = [
    [/ppo/i, ['PPO number', 'PPO नंबर', 'PPO నంబర్', 'PPO எண்']],
    [/aadhaar|aadhar/i, ['Aadhaar number', 'आधार नंबर', 'ఆధార్ నంబర్', 'ஆதார் எண்']],
    [/pan/i, ['PAN number', 'PAN नंबर', 'PAN నంబర్', 'PAN எண்']],
    [/bill/i, ['Bill number', 'बिल नंबर', 'బిల్లు నంబర్', 'மின் கட்டண எண்']],
    [/account/i, ['Account number', 'खाता नंबर', 'ఖాతా నంబర్', 'கணக்கு எண்']],
    [/name|नाम|పేరు|பெயர்/i, ['Name', 'नाम', 'పేరు', 'பெயர்']],
    [/recipient|प्राप्तकर्ता|గ్రహీత|பெறுநர்/i, ['Recipient', 'प्राप्तकर्ता', 'గ్రహీత', 'பெறுநர்']],
    [/phone|mobile|फ़ोन|தொலைபேசி|ఫోన్/i, ['Phone number', 'फ़ोन नंबर', 'ఫోన్ నంబర్', 'தொலைபேசி எண்']],
    [/address|पता|చిరునామా|முகவரி/i, ['Address', 'पता', 'చిరునామా', 'முகவரி']],
    [/email|ईमेल|மின்னஞ்சல்|ఈమెయిల్/i, ['Email address', 'ईमेल पता', 'ఈమెయిల్ చిరునామా', 'மின்னஞ்சல் முகவரி']],
    [/date|तारीख|தேதி|తేదీ/i, ['Date', 'तारीख', 'తేదీ', 'தேதி']],
    [/amount|राशि|தொகை|మొత్తం/i, ['Amount', 'राशि', 'మొత్తం', 'தொகை']]
  ];
  const match = labels.find(([pattern]) => pattern.test(value));
  if (match) return match[1][({ en: 0, hi: 1, te: 2, ta: 3 })[language] ?? 0];
  return value;
}

function useSpeech(language, onText) {
  const recognition = useRef(null);
  const onTextRef = useRef(onText);
  const captureActive = useRef(false);
  const finishPending = useRef(false);
  const stableTranscript = useRef('');
  const transcriptRef = useRef('');
  const silenceTimer = useRef(null);
  const restartTimer = useRef(null);
  const finishTimer = useRef(null);
  const [listening, setListening] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [supported, setSupported] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recognitionError, setRecognitionError] = useState('');
  const [voices, setVoices] = useState([]);
  const [voicesReady, setVoicesReady] = useState(false);
  onTextRef.current = onText;
  useEffect(() => {
    setSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    const synthesis = window.speechSynthesis;
    if (!synthesis) { setVoicesReady(true); return undefined; }
    const refreshVoices = () => {
      const available = synthesis.getVoices();
      setVoices(available);
      if (available.length) setVoicesReady(true);
    };
    refreshVoices();
    synthesis.addEventListener?.('voiceschanged', refreshVoices);
    const readyTimer = window.setTimeout(() => setVoicesReady(true), 1500);
    return () => {
      synthesis.removeEventListener?.('voiceschanged', refreshVoices);
      window.clearTimeout(readyTimer);
    };
  }, []);
  const clearTimers = () => {
    window.clearTimeout(silenceTimer.current);
    window.clearTimeout(restartTimer.current);
    window.clearTimeout(finishTimer.current);
  };
  const commitTranscript = () => {
    if (!finishPending.current) return;
    finishPending.current = false;
    captureActive.current = false;
    clearTimers();
    setListening(false);
    setFinishing(false);
    const finalText = transcriptRef.current.trim();
    if (finalText) onTextRef.current(finalText);
  };
  const stopCapture = () => {
    if (!captureActive.current || finishPending.current) return;
    finishPending.current = true;
    window.clearTimeout(silenceTimer.current);
    window.clearTimeout(restartTimer.current);
    setListening(false);
    setFinishing(true);
    try { recognition.current?.stop(); } catch { commitTranscript(); return; }
    // Some browsers delay or omit `end` after stop; don't leave the session stuck.
    finishTimer.current = window.setTimeout(commitTranscript, 1500);
  };
  const cancelCapture = () => {
    captureActive.current = false;
    finishPending.current = false;
    clearTimers();
    try { recognition.current?.abort(); } catch { /* already closed */ }
    setListening(false);
    setFinishing(false);
  };
  const armSilenceFallback = () => {
    window.clearTimeout(silenceTimer.current);
    if (!captureActive.current || finishPending.current) return;
    silenceTimer.current = window.setTimeout(stopCapture, 8_000);
  };
  const start = () => {
    const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Engine || captureActive.current) return;
    clearTimers();
    transcriptRef.current = '';
    stableTranscript.current = '';
    finishPending.current = false;
    setTranscript('');
    setRecognitionError('');
    setFinishing(false);
    const speech = new Engine(); recognition.current = speech;
    captureActive.current = true;
    speech.lang = locale[language] || locale.en;
    speech.continuous = true;
    speech.interimResults = true;
    speech.onresult = (event) => {
      let complete = '';
      let interim = '';
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) complete += `${result[0].transcript} `;
        else interim += `${result[0].transcript} `;
      }
      const nextTranscript = [stableTranscript.current, complete, interim].filter(Boolean).join(' ').trim();
      transcriptRef.current = nextTranscript;
      setTranscript(nextTranscript);
      armSilenceFallback();
    };
    speech.onspeechstart = () => {
      armSilenceFallback();
    };
    speech.onspeechend = () => {
      armSilenceFallback();
    };
    speech.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      captureActive.current = false;
      clearTimers();
      setListening(false);
      setFinishing(false);
      setRecognitionError(event.error || 'recognition');
    };
    speech.onend = () => {
      if (finishPending.current) { commitTranscript(); return; }
      if (!captureActive.current) { setListening(false); return; }
      // Recognition engines may close a continuous session during a long pause.
      stableTranscript.current = transcriptRef.current;
      restartTimer.current = window.setTimeout(() => {
        if (!captureActive.current || recognition.current !== speech) return;
        try { speech.start(); }
        catch {
          captureActive.current = false;
          clearTimers();
          setListening(false);
          setFinishing(false);
          setRecognitionError('recognition');
        }
      }, 150);
    };
    try {
      speech.start();
      setListening(true);
      // Start the same auto-finish path immediately; speech results reset it.
      armSilenceFallback();
    }
    catch {
      captureActive.current = false;
      setListening(false);
      setFinishing(false);
      setRecognitionError('recognition');
    }
  };
  useEffect(() => () => {
    captureActive.current = false;
    finishPending.current = false;
    clearTimers();
    try { recognition.current?.abort(); } catch { /* already closed */ }
  }, []);
  const stop = stopCapture;
  const normalizedLocale = (locale[language] || locale.en).toLowerCase();
  const voiceAvailable = voices.some((voice) => matchesLanguageVoice(voice, language, normalizedLocale));
  return { start, stop, cancel: cancelCapture, listening, finishing, supported, transcript, recognitionError, voices, voicesReady, voiceAvailable };
}

function matchesLanguageVoice(voice, language, normalizedLocale = (locale[language] || locale.en).toLowerCase()) {
  const tag = voice.lang?.replace('_', '-').toLowerCase();
  return tag === normalizedLocale || tag === language || tag?.startsWith(`${language}-`);
}

function speak(text, language, voices) {
  if (!('speechSynthesis' in window) || !text) return;
  const voice = voices.find((candidate) => matchesLanguageVoice(candidate, language));
  if (!voice) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text); utterance.lang = locale[language] || locale.en; utterance.rate = 0.85;
  utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
  return true;
}

function SpeechFeedback({ speech, language }) {
  const voiceCopy = VOICE_COPY[language] || VOICE_COPY.en;
  return <div className="speech-feedback">
    {speech.listening && <div className="speech-capture" role="status" aria-live="polite">
      <p>{voiceCopy.fallback}</p>
      <p className="speech-transcript">{speech.transcript ? `${voiceCopy.heard} ${speech.transcript}` : voiceCopy.waiting}</p>
    </div>}
    {speech.finishing && <p className="support-note" role="status">{voiceCopy.finishing}</p>}
    {speech.recognitionError && <p className="support-note" role="alert">{voiceCopy.error}</p>}
    {!speech.supported && <p className="support-note">{(EXTRA[language] || EXTRA.en).voiceUnavailable}</p>}
  </div>;
}

function expirePrivateData(session) {
  let draft = session.draft || '';
  const fields = Object.fromEntries(Object.entries(session.fields || {}).map(([name, value]) => {
    if (value && value !== '[Please provide again]') draft = draft.replaceAll(value, `[${name}]`);
    return [name, '[Please provide again]'];
  }));
  for (const value of Object.values(session.privateValues || {})) if (value) draft = draft.replaceAll(value, '[private detail]');
  return {
    ...session,
    fields,
    answers: {},
    privateValues: {},
    pendingFieldConfirmation: null,
    draft,
    request: maskPrivateText(session.request || '').text,
    transcript: maskPrivateText(session.transcript || '').text,
    expired: true
  };
}

export default function App() {
  const [language, setLanguage] = useState(localStorage.getItem('akshara-language') || '');
  const [sessions, setSessions] = useState([]);
  const [storageReady, setStorageReady] = useState(false);
  const [active, setActive] = useState(null);
  const [typed, setTyped] = useState('');
  const [toast, setToast] = useState('');
  const [aiMode, setAiMode] = useState('loading');
  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiAction, setAiAction] = useState('start');
  const [actionBusy, setActionBusy] = useState('');
  const [persistenceStatus, setPersistenceStatus] = useState('saved');
  const [aiError, setAiError] = useState('');
  const [fieldInput, setFieldInput] = useState('');
  const [pendingRetry, setPendingRetry] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const lastSpoken = useRef('');
  const suppressAutoSpeech = useRef(false);
  const requestLock = useRef(false);
  const t = COPY[language] || COPY.en;
  const x = EXTRA[language] || EXTRA.en;
  const ui = FLOW_TEXT[language] || FLOW_TEXT.en;
  const statusCopy = ACTION_STATUS[language] || ACTION_STATUS.en;
  const toastText = ui[toast] || toast;
  const speech = useSpeech(language || 'hi', (text) => processVoice(text));
  const speechCaptureActive = speech.listening || speech.finishing;
  const sorted = useMemo(() => [...sessions].sort((a, b) => b.updatedAt - a.updatedAt), [sessions]);

  useEffect(() => { fetch('/api/status').then((response) => response.ok ? response.json() : Promise.reject()).then((data) => { const configured = data.provider === 'groq'; setAiConfigured(configured); setAiMode(configured ? 'groq' : 'demo'); }).catch(() => { setAiConfigured(false); setAiMode('demo'); }); }, []);
  useEffect(() => {
    loadSessions().then((saved) => setSessions(saved)).catch(() => setToast('storageError')).finally(() => setStorageReady(true));
  }, []);
  useEffect(() => {
    if (!storageReady) return;
    const today = Date.now();
    setSessions((current) => current.map((session) => today - session.updatedAt > 30 * 86400000 && session.fields && !session.expired ? expirePrivateData(session) : session));
  }, [storageReady]);
  useEffect(() => {
    if (!storageReady) return undefined;
    let current = true;
    const timer = window.setTimeout(() => {
      setPersistenceStatus('saving');
      saveSessions(sessions).then(() => {
        if (current) setPersistenceStatus('saved');
      }).catch(() => {
        if (current) setPersistenceStatus('error');
      });
    }, 220);
    return () => { current = false; window.clearTimeout(timer); };
  }, [sessions, storageReady]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => { if (language) localStorage.setItem('akshara-language', language); }, [language]);
  useEffect(() => { if (!suppressAutoSpeech.current && language && !active) speak((COPY[language] || COPY.en).hello, language, speech.voices); }, [language, active?.id, speech.voices]);
  useEffect(() => {
    if (suppressAutoSpeech.current) return;
    if (!active) { lastSpoken.current = ''; return; }
    if (!speech.voiceAvailable) return;
    const messages = {
      hi: { confirm: `यह प्रारूप ठीक रहेगा? ${active.type_reason || ''}`, confirmField: `${FLOW_TEXT.hi.confirmField}. ${(active.pendingFieldConfirmation?.field ? displayFieldName(active.pendingFieldConfirmation.field, 'hi') : READBACK_LABEL.hi)}: ${groupedReadback(active.pendingFieldConfirmation?.value || '')}`, draft: 'आपका मसौदा तैयार है। कुछ बदलना है?', finish: 'आपका मसौदा तैयार है।' },
      te: { confirm: `ఈ రూపం సరిపోతుందా? ${active.type_reason || ''}`, confirmField: `${FLOW_TEXT.te.confirmField}. ${(active.pendingFieldConfirmation?.field ? displayFieldName(active.pendingFieldConfirmation.field, 'te') : READBACK_LABEL.te)}: ${groupedReadback(active.pendingFieldConfirmation?.value || '')}`, draft: 'మీ ముసాయిదా సిద్ధంగా ఉంది. ఏమైనా మార్చాలా?', finish: 'మీ ముసాయిదా సిద్ధంగా ఉంది.' },
      ta: { confirm: `இந்த வடிவம் சரியா? ${active.type_reason || ''}`, confirmField: `${FLOW_TEXT.ta.confirmField}. ${(active.pendingFieldConfirmation?.field ? displayFieldName(active.pendingFieldConfirmation.field, 'ta') : READBACK_LABEL.ta)}: ${groupedReadback(active.pendingFieldConfirmation?.value || '')}`, draft: 'உங்கள் வரைவு தயார். ஏதாவது மாற்ற வேண்டுமா?', finish: 'உங்கள் வரைவு தயார்.' },
      en: { confirm: `Is this format right? ${active.type_reason || ''}`, confirmField: `${FLOW_TEXT.en.confirmField}. ${(active.pendingFieldConfirmation?.field ? displayFieldName(active.pendingFieldConfirmation.field, 'en') : READBACK_LABEL.en)}: ${groupedReadback(active.pendingFieldConfirmation?.value || '')}`, draft: 'Your draft is ready. Would you like to change anything?', finish: 'Your draft is ready.' }
    };
    const phrase = active.stage === 'questions' ? active.question : (messages[language] || messages.en)[active.stage];
    const key = `${active.id}:${active.stage}:${phrase || ''}`;
    if (phrase && key !== lastSpoken.current && speak(phrase, language, speech.voices)) lastSpoken.current = key;
  }, [active?.id, active?.stage, active?.question, active?.type_reason, active?.pendingFieldConfirmation, language, speech.voices, speech.voiceAvailable]);

  function updateSession(next) {
    const updated = { ...next, updatedAt: Date.now() };
    setActive(updated); setSessions((all) => [updated, ...all.filter((item) => item.id !== updated.id)]);
  }

  async function sendAssistantTurn(message, session = null, initialOverride, languageOverride = language, statusAction = '') {
    if (requestLock.current) return;
    requestLock.current = true;
    const turnLanguage = languageOverride;
    const initial = initialOverride ?? !session;
    setAiAction(statusAction || (initial ? 'start' : session?.stage === 'questions' ? 'answer' : 'continue'));
    setAiBusy(true); setAiError('');
    const base = session || {
      id: crypto.randomUUID(), createdAt: Date.now(), updatedAt: Date.now(), lang: turnLanguage, type: 'letter',
      request: message, transcript: message, fields: {}, answers: {}, missing: [], deferredFields: [],
      formatConfirmed: false, stage: 'confirm', privateValues: {}
    };
    const safe = safeStateForAssistant(base);
    const safeMessage = maskPrivateText(message, safe.privateValues);
    const privateValues = safeMessage.privateValues;
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: turnLanguage, message: safeMessage.text, state: { ...safe.state, phase: initial ? 'start' : safe.state.phase, format_confirmed: Boolean(base.formatConfirmed) } })
      });
      const data = await response.json();
      if (!response.ok) {
        const localized = API_ERRORS[turnLanguage] || API_ERRORS.en;
        const messageText = localized[data.code] || (FLOW_TEXT[turnLanguage] || FLOW_TEXT.en).aiFailure;
        const error = new Error(messageText);
        error.code = data.code;
        throw error;
      }
      const result = validateAssistantResult(data.result);
      const updatedBase = {
        ...base,
        lang: turnLanguage,
        transcript: [base.transcript, initial ? '' : message].filter(Boolean).join('\n'),
        privateValues,
        retryMessage: '',
        retryInitial: false,
        recipient_email: result.recipient_email || base.recipient_email || ''
      };
      const transition = applyAssistantResult(updatedBase, result, { initial });
      const updated = { ...transition, draft: materializeDraft(transition.draft, transition.fields, privateValues) };
      updateSession(updated);
      setTyped(''); setFieldInput(''); setPendingRetry(null); setAiError('');
    } catch (error) {
      const currentCopy = FLOW_TEXT[turnLanguage] || FLOW_TEXT.en;
      const messageText = error.code ? error.message : currentCopy.aiInvalid;
      setAiError(messageText || currentCopy.aiFailure);
      const retrySession = { ...base, privateValues, retryMessage: safeMessage.text, retryInitial: initial, stage: initial ? 'retry' : base.stage, updatedAt: Date.now() };
      setPendingRetry({ message: safeMessage.text, session: retrySession, initial });
      updateSession(retrySession);
    } finally { requestLock.current = false; setAiBusy(false); }
  }

  function processVoice(rawText) {
    const text = normalizeDigits(rawText);
    setTyped(text);
    if (containsSecret(text)) { setTyped(''); setToast('answerSecret'); return; }
    if (!active) { createFromText(text); return; }
    if (active.stage === 'draft') {
      updateSession({ ...active, draft: [localDraft(active), text].filter(Boolean).join('\n'), transcript: [active.transcript, text].filter(Boolean).join('\n') });
      return;
    }
    if (active.stage === 'confirmField') {
      const normalized = text.toLowerCase();
      if (isAffirmative(normalized)) confirmSensitiveAnswer();
      else correctSensitiveAnswer();
      return;
    }
    if (active.stage === 'confirm') {
      const requestedType = Object.entries({ whatsapp: /whatsapp|வாட்ஸ்அப்|వాట్సాప్/i, email: /email|மின்னஞ்சல்|ఈమెయిల్|ईमेल/i, form: /form|படிவம்|ఫారమ్|फ़ॉर्म/i, letter: /letter|கடிதம்|లేఖ|पत्र/i }).find(([, pattern]) => pattern.test(text))?.[0];
      if (requestedType) { changeType(requestedType); return; }
      if (isAffirmative(text)) { acceptType(active.type); return; }
      if (aiMode === 'groq') sendAssistantTurn(text, active);
      return;
    }
    if (active.stage === 'questions') { submitAnswer(text, 'voice'); return; }
    if (active.stage === 'draft' && aiMode === 'groq') sendAssistantTurn(text, active);
  }
  function selectMode(nextMode) {
    if (nextMode === 'groq' && !aiConfigured) return;
    setAiMode(nextMode);
    setActive(null);
    setSelectedTemplate('');
    setAiError('');
    setPendingRetry(null);
  }
  function continueInDemo() {
    const request = active?.request || active?.transcript || typed;
    setAiMode('demo');
    setActive(null);
    setSelectedTemplate('');
    setTyped(request || '');
    setAiError('');
    setPendingRetry(null);
  }
  function createFromText(text) {
    if (containsSecret(text)) { setTyped(''); setToast('answerSecret'); return; }
    if (aiMode === 'groq') { setTyped(text); sendAssistantTurn(text, null, undefined, language, 'start'); return; }
    const template = selectedTemplate || detectDemoTemplate(text);
    if (template) {
      const session = createDemoSession(text, language, template);
      updateSession(session);
      setSelectedTemplate(''); setTyped('');
      return;
    }
    setTyped(text);
    setToast('demoUnavailable');
  }
  function beginDemo(demo) {
    const localized = localizeDemo(demo, language);
    const session = { ...freshSession(localized), type: selectedTemplate || localized.type, formatConfirmed: true, stage: 'draft' };
    updateSession({ ...session, draft: selectedTemplate ? createOfflineDraft(session) : localized.draft }); setTyped(''); setAiError(''); setPendingRetry(null); setSelectedTemplate('');
  }
  function acceptType(type) {
    const next = { ...active, type, formatConfirmed: true };
    if (active.question || nextUnansweredField(next)) { updateSession({ ...next, stage: 'questions' }); return; }
    if (next.draft) { updateSession({ ...next, stage: 'draft' }); return; }
    const prompt = (TURN_PROMPTS[language] || TURN_PROMPTS.en).accept;
    const ready = { ...next, stage: 'questions' };
    updateSession(ready);
    if (aiMode === 'groq') sendAssistantTurn(prompt, ready, undefined, language, 'continue');
    else updateSession({ ...ready, draft: createOfflineDraft(ready), stage: 'draft' });
  }
  function changeType(type) {
    const next = { ...active, type, formatConfirmed: true, stage: 'questions', question: '', missing: [] };
    if (aiMode === 'groq') { updateSession(next); sendAssistantTurn((TURN_PROMPTS[language] || TURN_PROMPTS.en).change(type), next, undefined, language, 'continue'); return; }
    const stage = deriveStage(next);
    const draft = stage === 'draft' ? createOfflineDraft(next) : '';
    updateSession({ ...next, draft, stage });
  }
  function submitAnswer(value, source = 'typed') {
    const answer = normalizeDigits(value).trim();
    if (!answer) return;
    if (containsSecret(answer)) { setFieldInput(''); setTyped(''); setToast('answerSecret'); return; }
    if (aiMode === 'groq' && source !== 'confirmed' && /\d{4,}/.test(answer.replace(/[\s-]/g, ''))) {
      // One combined answer may hold several details, so read it back as a whole.
      updateSession({ ...active, stage: 'confirmField', pendingFieldConfirmation: { field: '', value: answer, source, ai: true } });
      setFieldInput(''); setTyped('');
      return;
    }
    if (aiMode === 'groq') {
      const answerSession = {
        ...active,
        fields: {},
        answers: {},
        missing: [],
        deferredFields: [],
        question: '',
        questionField: '',
        stage: 'draft'
      };
      setFieldInput(''); setTyped('');
      sendAssistantTurn(answer, answerSession, undefined, language, 'answer');
      return;
    }
    const field = nextUnansweredField(active);
    if (!field) return;
    const sensitive = !active.skipSensitiveConfirmation && isSensitiveField(field, answer, active.sensitive);
    const next = applyAnswer(active, answer);
    const nextWithDraft = { ...next, draft: materializeDraft(next.draft || (aiMode === 'groq' ? '' : createOfflineDraft(next)), next.fields, next.privateValues || {}) };
    if (sensitive) {
      nextWithDraft.pendingFieldConfirmation = { field, value: answer, source };
      nextWithDraft.stage = 'confirmField';
      updateSession(nextWithDraft);
      setFieldInput(''); setTyped('');
      return;
    }
    updateSession({ ...nextWithDraft, stage: deriveStage(nextWithDraft) });
    setFieldInput(''); setTyped('');
    if (aiMode === 'groq') sendAssistantTurn(answer, nextWithDraft);
  }
  function confirmSensitiveAnswer() {
    const pending = active?.pendingFieldConfirmation;
    if (!pending) return;
    if (pending.ai) {
      const restored = { ...active, pendingFieldConfirmation: null, stage: 'questions' };
      setActive(restored);
      sendAssistantTurn(pending.value, { ...restored, fields: {}, answers: {}, missing: [], deferredFields: [], question: '', questionField: '', stage: 'draft' }, undefined, language, 'answer');
      return;
    }
    const token = tokenForField(pending.field);
    const next = { ...active, pendingFieldConfirmation: null, stage: 'questions' };
    next.privateValues = { ...(next.privateValues || {}), [token]: pending.value };
    next.fields = { ...(next.fields || {}), [pending.field]: pending.value };
    next.answers = { ...(next.answers || {}), [pending.field]: pending.value };
    next.question = '';
    updateSession({ ...next, stage: deriveStage(next) });
    if (aiMode === 'groq') sendAssistantTurn((TURN_PROMPTS[language] || TURN_PROMPTS.en).answer(displayFieldName(pending.field, language), token), next);
  }
  function correctSensitiveAnswer() {
    const pending = active?.pendingFieldConfirmation;
    if (!pending) return;
    if (pending.ai) {
      updateSession({ ...active, pendingFieldConfirmation: null, stage: 'questions' });
      setFieldInput(pending.value); setTyped(pending.value);
      return;
    }
    const next = { ...active, pendingFieldConfirmation: null, stage: 'questions', question: active.question || '' };
    next.answers = { ...(active.answers || {}) };
    delete next.answers[pending.field];
    next.fields = { ...(next.fields || {}), [pending.field]: '' };
    next.missing = [...new Set([...(next.missing || []), pending.field])];
    if (pending.value) next.draft = (next.draft || '').replaceAll(pending.value, `[${pending.field}]`);
    const privateValues = { ...(active.privateValues || {}) };
    for (const [token, value] of Object.entries(privateValues)) if (value === pending.value) delete privateValues[token];
    next.privateValues = privateValues;
    next.request = (active.request || '').replaceAll(pending.value, '');
    next.transcript = (active.transcript || '').replaceAll(pending.value, '');
    updateSession(next);
    setFieldInput(''); setTyped('');
  }
  function skipAnswer() {
    const next = skipCurrentField(active);
    const draft = materializeDraft(next.draft || (aiMode === 'groq' ? '' : createOfflineDraft(next)), next.fields, next.privateValues || {});
    updateSession({ ...next, draft, stage: deriveStage({ ...next, draft }) });
    if (aiMode === 'groq') sendAssistantTurn((TURN_PROMPTS[language] || TURN_PROMPTS.en).accept, { ...next, draft }, undefined, language, 'continue');
  }
  function retryAssistant() {
    if (!pendingRetry) return;
    sendAssistantTurn(pendingRetry.message, pendingRetry.session, pendingRetry.initial, language, 'retry');
  }
  async function askGroq() {
    sendAssistantTurn((TURN_PROMPTS[language] || TURN_PROMPTS.en).revise, { ...active, stage: 'draft' }, undefined, language, 'revise');
  }
  async function copyDraft() {
    setActionBusy('copy');
    try { await navigator.clipboard.writeText(localDraft(active)); setToast('copied'); } catch { setToast('copyFailed'); }
    finally { setActionBusy(''); }
  }
  function deleteSession(id) {
    if (!window.confirm(ui.deleteOne)) return;
    setSessions((all) => all.filter((session) => session.id !== id)); if (active?.id === id) setActive(null);
  }
  async function deleteAll() {
    if (!window.confirm(ui.deleteAll)) return;
    setActionBusy('deleteAll');
    try { await deleteEverything(); setSessions([]); setActive(null); setToast('deletedAll'); }
    catch { setPersistenceStatus('error'); setToast('savedError'); }
    finally { setActionBusy(''); }
  }
  function openSession(session) {
    const restored = { ...session, formatConfirmed: session.formatConfirmed ?? session.stage !== 'confirm', stage: session.stage === 'finish' ? 'draft' : session.stage };
    const stage = session.pendingFieldConfirmation ? 'confirmField' : (session.expired ? 'questions' : deriveStage(restored));
    const pending = session.retryMessage ? { message: session.retryMessage, session, initial: Boolean(session.retryInitial) } : null;
    setActive({ ...restored, stage: session.stage === 'retry' ? 'retry' : stage }); setPendingRetry(pending); setAiError(pending ? (FLOW_TEXT[language] || FLOW_TEXT.en).aiFailure : ''); setFieldInput(''); setTyped('');
  }
  function changeLanguage(nextLanguage) {
    if (!COPY[nextLanguage] || nextLanguage === language) return;
    window.speechSynthesis?.cancel();
    speech.cancel();
    suppressAutoSpeech.current = true;
    window.setTimeout(() => { suppressAutoSpeech.current = false; }, 250);
    setLanguage(nextLanguage);
    if (!active) return;
    const next = { ...active, lang: nextLanguage };
    if (aiMode === 'groq' && !['confirmField', 'retry'].includes(active.stage)) {
      updateSession(next);
      sendAssistantTurn((TURN_PROMPTS[nextLanguage] || TURN_PROMPTS.en).switch, next, false, nextLanguage);
      return;
    }
    if (aiMode !== 'groq' && active.demoKind) {
      const demo = DEMOS.find((item) => item.id === active.demoKind);
      const localized = localizeDemo(demo, nextLanguage);
      const oldKeys = Object.keys(active.fields || {});
      const newKeys = Object.keys(localized.fields || {});
      const keyMap = Object.fromEntries(oldKeys.map((key, index) => [key, newKeys[index] || key]));
      const fields = Object.fromEntries(oldKeys.map((key) => [keyMap[key], active.fields[key]]));
      const answers = Object.fromEntries(Object.entries(active.answers || {}).map(([key, value]) => [keyMap[key] || key, value]));
      const local = {
        ...next,
        ...localized,
        id: active.id,
        createdAt: active.createdAt,
        type: active.type,
        formatConfirmed: active.formatConfirmed,
        fields,
        answers,
        missing: (active.missing || []).map((key) => keyMap[key] || key),
        deferredFields: (active.deferredFields || []).map((key) => keyMap[key] || key),
        questionField: keyMap[active.questionField] || active.questionField,
        pendingFieldConfirmation: active.pendingFieldConfirmation ? { ...active.pendingFieldConfirmation, field: keyMap[active.pendingFieldConfirmation.field] || active.pendingFieldConfirmation.field } : null,
        transcript: localized.request,
        draft: active.type === localized.type ? materializeDraft(localized.draft, fields, active.privateValues || {}) : createOfflineDraft({ ...localized, type: active.type, fields }),
        stage: active.stage
      };
      updateSession(local);
      setAiError(''); setPendingRetry(null);
      return;
    }
    updateSession(next);
    if (active.stage === 'retry') {
      setAiError((FLOW_TEXT[nextLanguage] || FLOW_TEXT.en).aiFailure);
      setPendingRetry(active.retryMessage ? { message: active.retryMessage, session: next, initial: Boolean(active.retryInitial) } : pendingRetry);
    }
  }
  const beginRequest = () => { if (aiMode === 'loading') return; if (typed.trim()) createFromText(typed.trim()); else speech.start(); };

  if (!language) return <main className="welcome"><div className="brand">अक्षर <span>Akshara</span></div><div className="welcome-card"><div className="sun-mark">अ</div><h1>अपनी भाषा चुनें<br /><span>Choose your language</span></h1><div className="language-grid">{Object.entries(COPY).map(([code, copy]) => <button key={code} className="language-choice" onClick={() => setLanguage(code)}><strong>{copy.name}</strong>{code !== 'en' && <span>{({ hi: 'Hindi', te: 'Telugu', ta: 'Tamil' })[code]}</span>}</button>)}</div><p className="welcome-note">You can change this later.</p></div></main>;

  return <main className="app-shell">
    <header className="topbar"><div className="brand">अक्षर</div><label className="language-select"><select aria-label={t.lang} value={language} onChange={(event) => changeLanguage(event.target.value)} disabled={aiBusy}>{Object.entries(COPY).map(([code, copy]) => <option key={code} value={code}>{copy.name}</option>)}</select></label></header>
    {aiMode === 'loading' && !active && <div className="action-status mode-loading" role="status"><span className="button-spinner" aria-hidden="true"/>{statusCopy.checking}</div>}
    {!speechCaptureActive && aiConfigured && !active && <div className="mode-bar"><div className="mode-switch" role="group" aria-label={(MODE_SWITCH_COPY[language] || MODE_SWITCH_COPY.en).label}>{['groq', 'demo'].map((mode) => <button key={mode} type="button" className={aiMode === mode ? 'selected' : ''} aria-pressed={aiMode === mode} onClick={() => selectMode(mode)} disabled={aiBusy}>{(MODE_SWITCH_COPY[language] || MODE_SWITCH_COPY.en)[mode === 'groq' ? 'ai' : 'demo']}</button>)}</div></div>}
    {!active ? <>
      <section className="hero"><p className="eyebrow">{t.hello}</p><h1>{t.title}</h1><p className="hero-copy">{t.subtitle}</p>
        {aiMode === 'demo' && !selectedTemplate && <div className="template-picker"><h2>{TEMPLATE_PROMPT[language] || TEMPLATE_PROMPT.en}</h2><div className="template-grid">{['pension', 'whatsapp', 'email'].map((type) => <button className="template-choice" key={type} onClick={() => { setActive(null); setAiError(''); setSelectedTemplate(type); setTyped(demoRequest(type, language)); }}><span>{type === 'pension' ? '✉️' : type === 'email' ? '📧' : '💬'}</span>{(DEMO_FLOWS[language] || DEMO_FLOWS.en)[type]}</button>)}</div></div>}
        {aiMode !== 'loading' && <>
        {selectedTemplate && <>
          <p className="selected-template">{(DEMO_FLOWS[language] || DEMO_FLOWS.en)[selectedTemplate]} <button className="text-button" onClick={() => { setSelectedTemplate(''); setTyped(''); }}>{TEMPLATE_CHANGE[language] || TEMPLATE_CHANGE.en}</button></p>
          <p className="support-note demo-guidance">{(DEMO_GUIDANCE[language] || DEMO_GUIDANCE.en)[selectedTemplate]}</p>
        </>}
        <button className={`mic-button ${speech.listening ? 'listening' : ''}`} onClick={() => speechCaptureActive ? speech.stop() : speech.start()} disabled={aiBusy} aria-label={speechCaptureActive ? t.stop : t.tap} aria-pressed={speech.listening}><span className="mic-icon">{speechCaptureActive ? (speech.finishing ? '…' : '✓') : '🎙'}</span><span>{speech.finishing ? (VOICE_COPY[language] || VOICE_COPY.en).finishing : speech.listening ? t.stop : t.tap}</span></button>
        <SpeechFeedback speech={speech} language={language}/>
        {!speechCaptureActive && <>
          <div className="or-divider"><span />{t.micHelp}<span /></div>
          <form className="request-form" onSubmit={(event) => { event.preventDefault(); beginRequest(); }} aria-busy={aiBusy}><input value={typed} onChange={(event) => { setTyped(event.target.value); setAiError(''); setPendingRetry(null); }} placeholder={selectedTemplate ? (DEMO_PLACEHOLDERS[language] || DEMO_PLACEHOLDERS.en)[selectedTemplate] : requestPlaceholder[language]} aria-label={selectedTemplate ? (DEMO_FLOWS[language] || DEMO_FLOWS.en)[selectedTemplate] : t.title} disabled={aiBusy}/><button className={`send-button ${aiBusy ? 'is-loading' : ''}`} type="submit" aria-label={aiBusy ? statusCopy[aiAction] || statusCopy.start : t.start} disabled={aiBusy}>{aiBusy ? <span className="button-spinner" aria-hidden="true"/> : '➜'}</button></form>
          {aiBusy && <div className="action-status" role="status" aria-live="polite"><span className="button-spinner" aria-hidden="true"/>{statusCopy[aiAction] || statusCopy.start}</div>}
          {aiError && <div className="error-block" role="alert"><p className="error-note">{aiError}</p>{pendingRetry && <button className="secondary-button" onClick={retryAssistant} disabled={aiBusy}>{ui.retry}</button>}{aiConfigured && <button className="secondary-button" onClick={continueInDemo} disabled={aiBusy}>{(MODE_SWITCH_COPY[language] || MODE_SWITCH_COPY.en).continueDemo}</button>}</div>}
          {aiMode !== 'groq' && <p className="support-note">{DEMO_NOTE[language] || DEMO_NOTE.en}</p>}
        </>}
        </>}
      </section>
      {!speechCaptureActive && <section className="saved-section"><details className="saved-details"><summary className="section-heading"><h2>{t.letters}</h2><span>{storageReady ? sorted.length : '...'}</span></summary>{sorted.length ? <div className="saved-list">{sorted.map((session) => <article className="saved-card" key={session.id}><button className="saved-open" onClick={() => openSession(session)}><span className="saved-icon">{session.type === 'whatsapp' ? '💬' : '📄'}</span><span><strong>{session.recipient || ui.newRequest}</strong><small>{labelType(session.type, language)} · {new Date(session.updatedAt).toLocaleDateString(locale[language] || 'en-IN')}</small></span></button><button className="icon-button" onClick={() => deleteSession(session.id)} aria-label={t.delete}><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M19 7l-1 13H6L5 7M10 11v5M14 11v5"/></svg></button></article>)}</div> : <div className="empty-saved"><p>{storageReady ? x.savedEmpty : statusCopy.loading}</p></div>}</details>{sorted.length > 0 && <button className="text-button delete-all" onClick={deleteAll} disabled={actionBusy === 'deleteAll'} aria-label={x.deleteAll}>{actionBusy === 'deleteAll' ? <><span className="button-spinner" aria-hidden="true"/>{statusCopy.deleting}</> : x.deleteAll}</button>}</section>}
    </> : <section className="flow-panel">
      <button className="back-link" onClick={() => setActive(null)} disabled={aiBusy}>← {t.back}</button>
      <div className="progress-track" role="progressbar" aria-label={x.detailsStep} aria-valuemin={1} aria-valuemax={4} aria-valuenow={active.stage === 'confirm' ? 1 : ['questions', 'confirmField'].includes(active.stage) ? 2 : active.stage === 'draft' ? 3 : 4}><span style={{ width: active.stage === 'confirm' ? '25%' : ['questions', 'confirmField'].includes(active.stage) ? '48%' : active.stage === 'draft' ? '76%' : '100%' }} /></div>
      {active.expired && <div className="notice">{(SESSION_TEXT[language] || SESSION_TEXT.en).expired}</div>}
      {aiBusy && <div className="action-status" role="status" aria-live="polite"><span className="button-spinner" aria-hidden="true"/>{statusCopy[aiAction] || statusCopy.start}</div>}
      {aiError && <div className="error-block" role="alert"><p className="error-note">{aiError}</p>{pendingRetry && <button className="secondary-button" onClick={retryAssistant} disabled={aiBusy}>{ui.retry}</button>}{aiConfigured && <button className="secondary-button" onClick={continueInDemo} disabled={aiBusy}>{(MODE_SWITCH_COPY[language] || MODE_SWITCH_COPY.en).continueDemo}</button>}</div>}
      {active.stage === 'retry' && <div className="flow-card"><span className="step-icon">↻</span><p className="eyebrow">{ui.retry}</p><p className="flow-copy">{ui.aiFailure}</p></div>}
      {active.stage === 'confirm' && <div className="flow-card"><span className="step-icon">✍️</span><p className="eyebrow">{x.formatStep}</p><h1>{labelType(active.type, language)}</h1><p className="flow-copy">{((SESSION_TEXT[language] || SESSION_TEXT.en).formatConfirm || SESSION_TEXT.en.formatConfirm)[active.type] || SESSION_TEXT.en.formatConfirm.letter}</p><div className="button-row"><button className="primary-button" onClick={() => acceptType(active.type)} disabled={aiBusy}>✓ {x.yes}</button><button className="secondary-button" onClick={() => sendAssistantTurn(active.request || active.transcript || '', active, true)} disabled={aiBusy}>↻ {x.retry}</button></div><div className="format-options">{['letter', 'email', 'whatsapp'].map((type) => <button key={type} onClick={() => changeType(type)} disabled={aiBusy}>{labelType(type, language)}</button>)}</div></div>}
      {active.stage === 'questions' && <div className="flow-card"><span className="step-icon">❓</span><p className="eyebrow">{x.detailsStep}</p><div className="progress-label">{x.oneQuestion}</div><h1>{active.question || `${(SESSION_TEXT[language] || SESSION_TEXT.en).fieldPrompt} ${displayFieldName(nextUnansweredField(active), language)}`}</h1>{!speechCaptureActive && <p className="flow-copy">{x.numberHint}</p>}<button className={`mic-button small ${speech.listening ? 'listening' : ''}`} onClick={() => speechCaptureActive ? speech.stop() : speech.start()} disabled={aiBusy || speech.finishing}>{speech.finishing ? (VOICE_COPY[language] || VOICE_COPY.en).finishing : speech.listening ? `✓ ${t.stop}` : `🎙 ${t.tap}`}</button><SpeechFeedback speech={speech} language={language}/>{!speechCaptureActive && <><form className="request-form answer-form" onSubmit={(event) => { event.preventDefault(); submitAnswer(fieldInput || typed); }}><input value={fieldInput || typed} onChange={(event) => { setFieldInput(event.target.value); setTyped(event.target.value); setAiError(''); setPendingRetry(null); }} placeholder={ui.answerPlaceholder}/><button className="send-button" type="submit" aria-label={t.next} disabled={aiBusy}>➜</button></form><button className="text-button" onClick={skipAnswer} disabled={aiBusy}>{ui.skip}</button></>}</div>}
      {active.stage === 'confirmField' && <div className="flow-card"><span className="step-icon">🔢</span><p className="eyebrow">{x.detailsStep}</p><h1>{ui.confirmField}</h1><p className="request-quote">{ui.confirmValue(active.pendingFieldConfirmation?.field ? displayFieldName(active.pendingFieldConfirmation.field, language) : (READBACK_LABEL[language] || READBACK_LABEL.en), groupedReadback(active.pendingFieldConfirmation?.value || ''))}</p><p className="prompt-line">{ui.confirmQuestion}</p><div className="button-row"><button className="primary-button" onClick={confirmSensitiveAnswer} disabled={aiBusy}>✓ {ui.yes}</button><button className="secondary-button" onClick={correctSensitiveAnswer} disabled={aiBusy}>{ui.no}</button></div></div>}
      {active.stage === 'draft' && <div className="flow-card draft-card"><span className="step-icon">📄</span><p className="eyebrow">{x.draftStep}</p><div className="draft-type">{labelType(active.type, language)}</div><textarea className="draft-editor" value={active.draft || ''} onChange={(event) => updateSession({ ...active, draft: event.target.value })} aria-label={(SESSION_TEXT[language] || SESSION_TEXT.en).draftLabel}/><p className="flow-copy">{t.change}</p><button className="text-button talk-more" onClick={() => speechCaptureActive ? speech.stop() : speech.start()} disabled={speech.finishing}>{speechCaptureActive ? `✓ ${t.stop}` : `🎙 ${(VOICE_COPY[language] || VOICE_COPY.en).talkMore}`}</button><SpeechFeedback speech={speech} language={language}/><div className="button-row"><button className="primary-button" onClick={() => updateSession({ ...active, stage: 'finish' })}>{t.next} →</button><button className="secondary-button" onClick={copyDraft} disabled={actionBusy === 'copy'}>{actionBusy === 'copy' ? statusCopy.copying : t.copy}</button></div></div>}
      {active.stage === 'finish' && <div className="flow-card"><span className="step-icon">🌼</span><p className="eyebrow">{x.readyStep}</p><h1>{x.ready}</h1><p className="flow-copy">{active.type === 'letter' ? x.letterHelp : active.type === 'email' ? x.emailHelp : active.type === 'whatsapp' ? x.whatsappHelp : x.formHelp}</p><div className="draft-type finish-type">{labelType(active.type, language)}</div><pre className="finish-preview">{localDraft(active)}</pre><div className="button-row vertical"><button className="primary-button" onClick={() => active.type === 'whatsapp' ? window.open(`https://wa.me/?text=${encodeURIComponent(localDraft(active))}`, '_blank', 'noopener,noreferrer') : active.type === 'email' ? window.location.href = emailCompose(active) : window.print()}>{active.type === 'whatsapp' ? t.whatsapp : active.type === 'email' ? t.email : t.print}</button><button className="secondary-button" onClick={copyDraft} disabled={actionBusy === 'copy'}>{actionBusy === 'copy' ? statusCopy.copying : t.copy}</button></div><button className="text-button" onClick={() => { setActive(null); setTyped(''); setPendingRetry(null); }}>{t.done} · {x.toHome}</button></div>}
      <button className="delete-active" onClick={() => deleteSession(active.id)}>⌫ {x.deleteRequest}</button>
    </section>}
    {toast && <div role="status" aria-live="polite" className="toast">{toastText}<button type="button" aria-label={t.cancel} onClick={() => setToast('')}>×</button></div>}
    <footer className="footer-note" role="status" aria-live="polite">{actionBusy === 'copy' ? statusCopy.copying : actionBusy === 'deleteAll' ? statusCopy.deleting : storageReady ? statusCopy[persistenceStatus === 'saving' ? 'save' : persistenceStatus === 'error' ? 'saveError' : 'saved'] : statusCopy.loading}</footer>
  </main>;
}
