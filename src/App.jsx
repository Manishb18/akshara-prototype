import { useEffect, useMemo, useRef, useState } from 'react';
import { deleteEverything, loadSessions, saveSessions } from './storage.js';
import { createLocalSession, localizeDemo, materializeDraft } from './assistant.js';
import './finish.css';

const COPY = {
  hi: { name: 'हिन्दी', hello: 'नमस्ते। बताइए, आज क्या लिखना है?', title: 'आपकी बात, आपके शब्दों में', subtitle: 'बोलिए, मैं लिखने में मदद करूँगी।', tap: 'बोलने के लिए छुएँ', letters: 'मेरे पत्र', start: 'शुरू करें', back: 'पीछे', next: 'आगे', done: 'हो गया', listen: 'सुन रही हूँ…', stop: 'बोलना पूरा हुआ', confirm: 'क्या यह सही है?', change: 'कुछ बदलना है?', copy: 'कॉपी करें', print: 'प्रिंट / PDF सेव करें', whatsapp: 'WhatsApp पर भेजें', email: 'ईमेल खोलें', save: 'सेव करें', delete: 'मिटाएँ', cancel: 'रद्द करें', choose: 'अपनी भाषा चुनें', micHelp: 'या नीचे लिखें', keyOff: 'AI key नहीं है · डेमो मोड', low: 'मैं ठीक से समझ नहीं पाई। फिर से बोलें या लिखें।', lang: 'भाषा' },
  te: { name: 'తెలుగు', hello: 'నమస్తే. ఈ రోజు మీరు ఏమి రాయాలనుకుంటున్నారు?', title: 'మీ మాటలు, మీ భాషలో', subtitle: 'చెప్పండి, రాయడంలో నేను సహాయం చేస్తాను.', tap: 'మాట్లాడటానికి తాకండి', letters: 'నా లేఖలు', start: 'ప్రారంభించండి', back: 'వెనక్కి', next: 'తర్వాత', done: 'పూర్తయింది', listen: 'వింటున్నాను…', stop: 'మాట్లాడటం పూర్తయింది', confirm: 'ఇది సరైనదేనా?', change: 'ఏమైనా మార్చాలా?', copy: 'కాపీ చేయండి', print: 'ప్రింట్ / PDF సేవ్', whatsapp: 'WhatsAppలో పంపండి', email: 'ఈమెయిల్ తెరవండి', save: 'సేవ్ చేయండి', delete: 'తొలగించండి', cancel: 'రద్దు', choose: 'మీ భాషను ఎంచుకోండి', micHelp: 'లేదా క్రింద టైప్ చేయండి', keyOff: 'AI key లేదు · డెమో మోడ్', low: 'నాకు సరిగ్గా అర్థం కాలేదు. మళ్లీ చెప్పండి లేదా టైప్ చేయండి.', lang: 'భాష' },
  ta: { name: 'தமிழ்', hello: 'வணக்கம். இன்று என்ன எழுத வேண்டும்?', title: 'உங்கள் சொற்கள், உங்கள் மொழியில்', subtitle: 'சொல்லுங்கள், எழுத நான் உதவுகிறேன்.', tap: 'பேசத் தொடத் தட்டுங்கள்', letters: 'என் கடிதங்கள்', start: 'தொடங்குங்கள்', back: 'பின்னால்', next: 'அடுத்து', done: 'முடிந்தது', listen: 'கேட்கிறேன்…', stop: 'பேசி முடித்தது', confirm: 'இது சரியா?', change: 'ஏதாவது மாற்ற வேண்டுமா?', copy: 'நகலெடு', print: 'அச்சிடு / PDF சேமி', whatsapp: 'WhatsApp-ல் அனுப்பு', email: 'மின்னஞ்சலைத் திற', save: 'சேமி', delete: 'நீக்கு', cancel: 'ரத்து', choose: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்', micHelp: 'அல்லது கீழே தட்டச்சு செய்யவும்', keyOff: 'AI key இல்லை · டெமோ முறை', low: 'சரியாகப் புரியவில்லை. மீண்டும் சொல்லுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.', lang: 'மொழி' },
  en: { name: 'English', hello: 'Hello. What would you like to write today?', title: 'Your words, in your language', subtitle: 'Tell me what you need. I will help you write it.', tap: 'Tap to speak', letters: 'My letters', start: 'Get started', back: 'Back', next: 'Next', done: 'Done', listen: 'Listening…', stop: 'I am done speaking', confirm: 'Is this correct?', change: 'Would you like to change anything?', copy: 'Copy', print: 'Print / Save PDF', whatsapp: 'Send on WhatsApp', email: 'Open email', save: 'Save', delete: 'Delete', cancel: 'Cancel', choose: 'Choose your language', micHelp: 'Or type below', keyOff: 'AI key not set · Demo mode', low: 'I did not catch that. Please say it again or type it.', lang: 'Language' }
};

const DEMOS = [
  { id: 'pension', lang: 'hi', request: 'Pension office ko batana hai, do mahine se pension nahi aayi.', recipient: 'Pension Office', type: 'letter', fields: { 'PPO number': '' }, question: 'Aapka PPO number kya hai?', draft: 'To,\nThe Pension Officer\n\nSubject: Request regarding non-receipt of pension\n\nRespected Sir/Madam,\nI have not received my pension for the last two months. Kindly look into the matter and help resolve it at the earliest.\n\nYours faithfully,\n[Your name]\nPPO number: [PPO number]' },
  { id: 'birthday', lang: 'te', request: 'నా మనవరాలికి పుట్టినరోజు శుభాకాంక్షలు చెప్పాలి.', recipient: 'మనవరాలు', type: 'whatsapp', fields: { 'Name': '' }, question: 'మీ మనవరాలి పేరు ఏమిటి?', draft: '[Name], నీకు పుట్టినరోజు శుభాకాంక్షలు! నీ జీవితం ఆనందం, ఆరోగ్యం, నవ్వులతో నిండాలి. చాలా ప్రేమతో, నానమ్మ.' },
  { id: 'electricity', lang: 'en', request: 'Hinglish: electricity bill bahut zyada hai, complaint email likho.', recipient: 'Electricity Office', type: 'email', fields: { 'Bill number': '' }, question: 'What is the bill number? You can say it in groups of four.', draft: 'To: [Electricity office email]\nSubject: Request to review my electricity bill\n\nDear Sir/Madam,\nMy recent electricity bill appears to be much higher than expected. Please review the meter reading and bill calculation. My bill number is [Bill number].\n\nThank you,\n[Your name]' }
];

const locale = { hi: 'hi-IN', te: 'te-IN', ta: 'ta-IN', en: 'en-IN' };
const requestPlaceholder = { hi: 'उदाहरण: पेंशन कार्यालय को पत्र लिखना है', te: 'ఉదాహరణ: పెన్షన్ కార్యాలయానికి లేఖ రాయాలి', ta: 'எடுத்துக்காட்டு: ஓய்வூதிய அலுவலகத்துக்கு கடிதம் எழுத வேண்டும்', en: 'For example: I need to write to the pension office' };
const EXTRA = {
  en: { sample: 'Try a sample', yes: 'Yes, continue', changeWhatsApp: 'Change to WhatsApp', formatStep: 'STEP 1 · FORMAT', detailsStep: 'STEP 2 · DETAILS', draftStep: 'STEP 3 · REVIEW YOUR DRAFT', readyStep: 'STEP 4 · READY', oneQuestion: 'One question at a time', numberHint: 'Say the number slowly. I will read it back to you.', fillLater: 'Fill this in later', improve: 'Improve with Groq AI', ready: 'Your draft is ready', letterHelp: 'Print this letter, sign it, and take it to the office.', emailHelp: 'Copy your draft into an email and add the recipient address.', whatsappHelp: 'Choose the person you want to message in WhatsApp.', formHelp: 'Print your answers and check them before submitting.', deleteRequest: 'Delete request', deleteAll: 'Delete everything', savedEmpty: 'Your saved letters and messages will appear here.', voiceUnavailable: 'Voice input is not available in this browser. Typing works below.', toHome: 'Back home' },
  hi: { sample: 'उदाहरण आज़माएँ', yes: 'हाँ, आगे बढ़ें', changeWhatsApp: 'WhatsApp संदेश चुनें', formatStep: 'चरण 1 · प्रारूप', detailsStep: 'चरण 2 · जानकारी', draftStep: 'चरण 3 · मसौदा देखें', readyStep: 'चरण 4 · तैयार', oneQuestion: 'एक बार में एक सवाल', numberHint: 'नंबर धीरे बोलें। मैं दोहराकर सुनाऊँगी।', fillLater: 'यह जानकारी बाद में भरें', improve: 'Groq AI से सुधारें', ready: 'आपका मसौदा तैयार है', letterHelp: 'पत्र प्रिंट करें, हस्ताक्षर करें और दफ़्तर में दें।', emailHelp: 'मसौदा कॉपी करके ईमेल में डालें और प्राप्तकर्ता जोड़ें।', whatsappHelp: 'WhatsApp में संदेश पाने वाला व्यक्ति चुनें।', formHelp: 'जवाब प्रिंट करें और जमा करने से पहले जाँचें।', deleteRequest: 'यह अनुरोध मिटाएँ', deleteAll: 'सब कुछ मिटाएँ', savedEmpty: 'आपके सेव किए हुए पत्र और संदेश यहाँ दिखेंगे।', voiceUnavailable: 'इस ब्राउज़र में आवाज़ उपलब्ध नहीं है। नीचे लिख सकते हैं।', toHome: 'मुख्य पृष्ठ' },
  te: { sample: 'నమూనా ప్రయత్నించండి', yes: 'అవును, కొనసాగించండి', changeWhatsApp: 'WhatsApp సందేశంగా మార్చండి', formatStep: 'దశ 1 · రూపం', detailsStep: 'దశ 2 · వివరాలు', draftStep: 'దశ 3 · ముసాయిదా చూడండి', readyStep: 'దశ 4 · సిద్ధం', oneQuestion: 'ఒక్కసారి ఒక ప్రశ్న', numberHint: 'సంఖ్యను నెమ్మదిగా చెప్పండి. నేను మళ్లీ చదివి వినిపిస్తాను.', fillLater: 'దీన్ని తర్వాత నింపండి', improve: 'Groq AIతో మెరుగుపరచండి', ready: 'మీ ముసాయిదా సిద్ధంగా ఉంది', letterHelp: 'లేఖను ప్రింట్ చేసి, సంతకం చేసి కార్యాలయానికి తీసుకెళ్లండి.', emailHelp: 'ముసాయిదాను ఈమెయిల్‌లో కాపీ చేసి, గ్రహీతను జోడించండి.', whatsappHelp: 'WhatsAppలో సందేశం పంపాల్సిన వ్యక్తిని ఎంచుకోండి.', formHelp: 'జవాబులను ప్రింట్ చేసి సమర్పించే ముందు తనిఖీ చేయండి.', deleteRequest: 'ఈ అభ్యర్థనను తొలగించండి', deleteAll: 'అన్నీ తొలగించండి', savedEmpty: 'మీ సేవ్ చేసిన లేఖలు, సందేశాలు ఇక్కడ కనిపిస్తాయి.', voiceUnavailable: 'ఈ బ్రౌజర్‌లో వాయిస్ అందుబాటులో లేదు. కింద టైప్ చేయవచ్చు.', toHome: 'హోమ్‌కు తిరిగి' },
  ta: { sample: 'மாதிரியை முயற்சிக்கவும்', yes: 'ஆம், தொடரவும்', changeWhatsApp: 'WhatsApp செய்தியாக மாற்றவும்', formatStep: 'படி 1 · வடிவம்', detailsStep: 'படி 2 · விவரங்கள்', draftStep: 'படி 3 · வரைவைப் பார்க்கவும்', readyStep: 'படி 4 · தயார்', oneQuestion: 'ஒரு நேரத்தில் ஒரு கேள்வி', numberHint: 'எண்ணை மெதுவாகச் சொல்லுங்கள். நான் மீண்டும் வாசிக்கிறேன்.', fillLater: 'இதைப் பின்னர் நிரப்பவும்', improve: 'Groq AI மூலம் மேம்படுத்து', ready: 'உங்கள் வரைவு தயார்', letterHelp: 'கடிதத்தை அச்சிட்டு, கையொப்பமிட்டு அலுவலகத்தில் கொடுக்கவும்.', emailHelp: 'வரைவை மின்னஞ்சலில் நகலெடுத்து பெறுநரைச் சேர்க்கவும்.', whatsappHelp: 'WhatsApp-ல் செய்தி அனுப்ப வேண்டிய நபரைத் தேர்ந்தெடுக்கவும்.', formHelp: 'பதில்களை அச்சிட்டு சமர்ப்பிக்கும் முன் சரிபார்க்கவும்.', deleteRequest: 'இந்த கோரிக்கையை நீக்கு', deleteAll: 'அனைத்தையும் நீக்கு', savedEmpty: 'சேமித்த கடிதங்களும் செய்திகளும் இங்கே தோன்றும்.', voiceUnavailable: 'இந்த உலாவியில் குரல் வசதி இல்லை. கீழே தட்டச்சு செய்யலாம்.', toHome: 'முகப்புக்குத் திரும்பு' }
};
const labelType = (type, language = 'en') => ({ letter: { en: 'Formal letter', hi: 'औपचारिक पत्र', te: 'అధికారిక లేఖ', ta: 'முறையான கடிதம்' }, email: { en: 'Email', hi: 'ईमेल', te: 'ఈమెయిల్', ta: 'மின்னஞ்சல்' }, whatsapp: { en: 'WhatsApp message', hi: 'WhatsApp संदेश', te: 'WhatsApp సందేశం', ta: 'WhatsApp செய்தி' }, form: { en: 'Form answers', hi: 'फ़ॉर्म के जवाब', te: 'ఫారమ్ సమాధానాలు', ta: 'படிவ பதில்கள்' } }[type]?.[language] || 'Letter');
const freshSession = (demo) => ({ id: crypto.randomUUID(), createdAt: Date.now(), updatedAt: Date.now(), ...demo, transcript: '', stage: 'confirm', answers: {}, draft: demo.draft });
const containsSecret = (text) => /\b(otp|one[ -]?time password|pin|cvv|cvc|password|पासवर्ड|ओटीपी|பின்|கடவுச்சொல்|పిన్|పాస్‌వర్డ్)\b/i.test(text);

function useSpeech(language, onText) {
  const recognition = useRef(null);
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => { setSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)); }, []);
  const start = () => {
    const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Engine) return;
    const speech = new Engine(); recognition.current = speech;
    speech.lang = locale[language]; speech.continuous = false; speech.interimResults = false;
    speech.onresult = (event) => onText(event.results[0][0].transcript);
    speech.onerror = () => setListening(false); speech.onend = () => setListening(false);
    speech.start(); setListening(true);
  };
  const stop = () => { recognition.current?.stop(); setListening(false); };
  return { start, stop, listening, supported };
}

function speak(text, language) {
  if (!('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text); utterance.lang = locale[language]; utterance.rate = 0.85;
  const voices = window.speechSynthesis.getVoices();
  utterance.voice = voices.find((voice) => voice.lang.toLowerCase() === locale[language].toLowerCase() && /female|heera|kalpana|lekha/i.test(voice.name)) || voices.find((voice) => voice.lang.toLowerCase().startsWith(language));
  window.speechSynthesis.speak(utterance);
}

function redact(text) {
  return text.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '{{PAN}}').replace(/\b\d{12}\b/g, '{{AADHAAR}}').replace(/\b(?:\d[ -]?){8,18}\b/g, '{{NUMBER}}');
}

function expirePrivateData(session) {
  let draft = session.draft || '';
  const fields = Object.fromEntries(Object.entries(session.fields || {}).map(([name, value]) => {
    if (value && value !== '[Please provide again]') draft = draft.replaceAll(value, `[${name}]`);
    return [name, '[Please provide again]'];
  }));
  return { ...session, fields, answers: {}, draft, request: redact(session.request || ''), transcript: redact(session.transcript || ''), expired: true };
}

export default function App() {
  const [language, setLanguage] = useState(localStorage.getItem('akshara-language') || '');
  const [sessions, setSessions] = useState([]);
  const [storageReady, setStorageReady] = useState(false);
  const [active, setActive] = useState(null);
  const [typed, setTyped] = useState('');
  const [toast, setToast] = useState('');
  const [aiMode, setAiMode] = useState('demo');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [fieldInput, setFieldInput] = useState('');
  const lastSpoken = useRef('');
  const t = COPY[language] || COPY.en;
  const x = EXTRA[language] || EXTRA.en;
  const speech = useSpeech(language || 'hi', (text) => processVoice(text));
  const sorted = useMemo(() => [...sessions].sort((a, b) => b.updatedAt - a.updatedAt), [sessions]);

  useEffect(() => { fetch('/api/status').then((r) => r.json()).then((data) => setAiMode(data.provider || 'demo')).catch(() => setAiMode('demo')); }, []);
  useEffect(() => {
    loadSessions().then((saved) => setSessions(saved)).catch(() => setToast('Private storage could not be opened on this browser.')).finally(() => setStorageReady(true));
  }, []);
  useEffect(() => {
    if (!storageReady) return;
    const today = Date.now();
    setSessions((current) => current.map((session) => today - session.updatedAt > 30 * 86400000 && session.fields && !session.expired ? expirePrivateData(session) : session));
  }, [storageReady]);
  useEffect(() => { if (storageReady) saveSessions(sessions).catch(() => setToast('Could not save this request securely.')); }, [sessions, storageReady]);
  useEffect(() => { if (language) localStorage.setItem('akshara-language', language); }, [language]);
  useEffect(() => { if (language && !active) speak((COPY[language] || COPY.en).hello, language); }, [language]);
  useEffect(() => {
    if (!active) { lastSpoken.current = ''; return; }
    const messages = {
      hi: { confirm: 'यह प्रारूप ठीक रहेगा? ' + (active.type_reason || ''), draft: 'आपका मसौदा तैयार है। ' + COPY.hi.change, finish: 'आपका पत्र तैयार है।' },
      te: { confirm: 'ఈ రూపం సరిపోతుందా? ' + (active.type_reason || ''), draft: 'మీ ముసాయిదా సిద్ధంగా ఉంది. ' + COPY.te.change, finish: 'మీ పత్రం సిద్ధంగా ఉంది.' },
      ta: { confirm: 'இந்த வடிவம் சரியா? ' + (active.type_reason || ''), draft: 'உங்கள் வரைவு தயார். ' + COPY.ta.change, finish: 'உங்கள் ஆவணம் தயார்.' },
      en: { confirm: 'Is this format right? ' + (active.type_reason || ''), draft: 'Your draft is ready. ' + COPY.en.change, finish: 'Your document is ready.' }
    };
    const phrase = active.stage === 'questions' ? active.question : (messages[language] || messages.en)[active.stage];
    const key = `${active.id}:${active.stage}:${phrase || ''}`;
    if (phrase && key !== lastSpoken.current) { lastSpoken.current = key; speak(phrase, language); }
  }, [active?.id, active?.stage, active?.question, active?.type_reason, language]);

  function updateSession(next) {
    const updated = { ...next, updatedAt: Date.now() };
    setActive(updated); setSessions((all) => [updated, ...all.filter((item) => item.id !== updated.id)]);
  }

  function localAnswer(session, text) {
    const field = Object.keys(session.fields || {}).find((key) => !session.answers?.[key]);
    if (!field) return { ...session, draft: text, stage: 'draft' };
    const fields = { ...session.fields, [field]: text };
    return { ...session, fields, answers: { ...session.answers, [field]: text }, draft: materializeDraft(session.draft, fields), stage: 'draft' };
  }

  function fallbackTurn(session, message) {
    if (session.stage === 'questions') return localAnswer(session, message);
    if (session.stage === 'confirm') {
      const requestedType = ['whatsapp', 'email', 'form', 'letter'].find((type) => message.toLowerCase().includes(type));
      const next = requestedType ? { ...session, type: requestedType } : session;
      return { ...next, stage: next.question || Object.keys(next.fields || {}).length ? 'questions' : 'draft' };
    }
    if (session.stage === 'draft' && /polite|vinamra|வினய|మర్యాద/i.test(message)) {
      return { ...session, draft: session.draft.replace('Kindly look into the matter', 'I would be grateful if you could kindly look into the matter') };
    }
    return session;
  }

  async function sendAssistantTurn(message, session = null) {
    setAiBusy(true); setAiError('');
    const safeFields = Object.fromEntries(Object.entries(session?.fields || {}).map(([key, value]) => [key, value ? tokenFor(key) : '']));
    const safeState = session ? {
      phase: session.stage,
      request: redact(session.request || ''),
      intent: session.intent || '',
      output_type: session.type || '',
      recipient: redact(session.recipient || ''),
      fields: safeFields,
      sensitive: session.sensitive || [],
      missing: session.missing || [],
      next_question: session.question || '',
      draft: redact(session.draft || '')
    } : { phase: 'start' };
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, message: redact(message), state: safeState })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI service is unavailable.');
      const result = data.result || {};
      const base = session || { id: crypto.randomUUID(), createdAt: Date.now(), updatedAt: Date.now(), request: message, transcript: '', fields: {}, answers: {} };
      const fields = { ...(result.fields && typeof result.fields === 'object' ? result.fields : {}), ...(base.fields || {}) };
      const outputType = ['letter', 'email', 'whatsapp', 'form'].includes(result.output_type) ? result.output_type : (base.type || 'letter');
      const updated = {
        ...base,
        lang: language,
        request: base.request || message,
        transcript: [base.transcript, message].filter(Boolean).join('\n'),
        intent: result.intent || base.intent || '',
        type: outputType,
        type_reason: result.type_reason || base.type_reason || '',
        recipient: result.recipient || base.recipient || '',
        fields,
        sensitive: Array.isArray(result.sensitive) ? result.sensitive : (base.sensitive || []),
        missing: Array.isArray(result.missing) ? result.missing : (base.missing || []),
        question: result.next_question || '',
        draft: materializeDraft(result.draft || base.draft || '', fields),
        stage: !session ? 'confirm' : result.draft ? 'draft' : 'questions',
        answers: base.answers || {}
      };
      updateSession(updated);
      setTyped(''); setFieldInput('');
    } catch (error) {
      setAiError(error.message || 'AI unavailable.');
      setToast('AI is unavailable. Continuing with the built-in demo flow.');
      if (session) updateSession(fallbackTurn(session, message));
      else updateSession(createLocalSession(message, language, DEMOS));
    } finally { setAiBusy(false); }
  }

  function processVoice(text) {
    setTyped(text);
    if (containsSecret(text)) { setTyped(''); setToast('Never share an OTP or PIN. That detail was discarded.'); return; }
    if (!active) { createFromText(text); return; }
    if (aiMode === 'groq') {
      const field = Object.keys(active.fields || {}).find((key) => !active.answers?.[key]);
      const sensitive = field && (active.sensitive?.some((item) => String(item).toLowerCase() === field.toLowerCase()) || /ppo|aadhaar|pan|account|card|phone|number/i.test(field) || /\d{4}/.test(text));
      const session = field ? { ...active, fields: { ...active.fields, [field]: text }, answers: { ...active.answers, [field]: text } } : active;
      const message = sensitive ? `The answer for ${field} is ${tokenFor(field)}. Keep the value private and continue.` : text;
      sendAssistantTurn(message, session);
      return;
    }
    if (active.stage === 'confirm') {
      const normalized = text.toLowerCase();
      if (/no|nahi|नहीं|கிடையாது|కాదు/.test(normalized)) { updateSession({ ...active, type: 'whatsapp', stage: 'questions' }); return; }
      updateSession({ ...active, stage: active.fields && Object.keys(active.fields).length ? 'questions' : 'draft' });
    } else if (active.stage === 'questions') {
      const field = Object.keys(active.fields || {}).find((key) => !active.answers?.[key]);
      if (field) updateSession({ ...active, answers: { ...active.answers, [field]: text }, fields: { ...active.fields, [field]: text }, draft: active.draft.replace(`[${field}]`, text), stage: 'draft' });
    } else if (active.stage === 'draft') {
      if (/polite|vinamra|வினய|మర్యాద/i.test(text)) updateSession({ ...active, draft: active.draft.replace('Kindly look into the matter', 'I would be grateful if you could kindly look into the matter') });
    }
  }
  function createFromText(text) {
    if (containsSecret(text)) { setToast('Never share an OTP or PIN. That detail was discarded.'); return; }
    setTyped('');
    if (aiMode === 'groq') { sendAssistantTurn(text); return; }
    updateSession(createLocalSession(text, language, DEMOS));
  }
  function beginDemo(demo) {
    const localized = localizeDemo(demo, language);
    updateSession(freshSession(localized)); setTyped('');
  }
  function acceptType(type) {
    if (aiMode === 'groq') { sendAssistantTurn('Yes, that format is correct. Please ask me only the next necessary question.', { ...active, type, stage: 'confirm' }); return; }
    updateSession({ ...active, type, stage: active.question || Object.keys(active.fields || {}).length ? 'questions' : 'draft' });
  }
  function changeType(type) {
    if (aiMode === 'groq') { sendAssistantTurn(`Please make this a ${type} instead. Keep the same request and ask the next necessary question.`, { ...active, type, stage: 'confirm' }); return; }
    updateSession({ ...active, type, stage: active.question || Object.keys(active.fields || {}).length ? 'questions' : 'draft' });
  }
  function saveAnswer(value) {
    if (containsSecret(value)) { setFieldInput(''); setTyped(''); setToast('Never share an OTP or PIN. That detail was discarded.'); return; }
    const field = Object.keys(active.fields || {}).find((key) => !active.answers?.[key]);
    if (field && value.trim()) {
      if (aiMode === 'groq') {
        const sensitive = active.sensitive?.some((item) => String(item).toLowerCase() === field.toLowerCase()) || /ppo|aadhaar|pan|account|card|phone|number/i.test(field) || /\d{4}/.test(value);
        const session = { ...active, fields: { ...active.fields, [field]: value.trim() }, answers: { ...active.answers, [field]: value.trim() } };
        sendAssistantTurn(sensitive ? `The answer for ${field} is ${tokenFor(field)}. Keep the value private and continue.` : value.trim(), session);
      } else updateSession(localAnswer(active, value.trim()));
      setFieldInput(''); setTyped('');
    }
  }
  async function askGroq() {
    sendAssistantTurn(`Please improve the current draft while preserving its meaning and all placeholders. ${active.draft}`, { ...active, stage: 'draft' });
  }
  async function copyDraft() {
    try { await navigator.clipboard.writeText(active.draft); setToast('Copied'); } catch { setToast('Select and copy the draft text'); }
  }
  function deleteSession(id) {
    if (!window.confirm('Delete this saved request permanently?')) return;
    setSessions((all) => all.filter((session) => session.id !== id)); if (active?.id === id) setActive(null);
  }
  async function deleteAll() {
    if (!window.confirm('Delete all saved requests permanently?')) return;
    await deleteEverything(); setSessions([]); setActive(null); setToast('All saved requests were deleted.');
  }
  function openSession(session) { setActive({ ...session, stage: session.expired ? 'questions' : 'draft' }); }
  const beginRequest = () => { if (typed.trim()) createFromText(typed.trim()); else speech.start(); };

  if (!language) return <main className="welcome"><div className="brand">अक्षर <span>Akshara</span></div><div className="welcome-card"><div className="sun-mark">अ</div><h1>अपनी भाषा चुनें<br /><span>Choose your language</span></h1><div className="language-grid">{Object.entries(COPY).map(([code, copy]) => <button key={code} className="language-choice" onClick={() => setLanguage(code)}><strong>{copy.name}</strong><span>{({ hi: 'हिन्दी', te: 'తెలుగు', ta: 'தமிழ்', en: 'English' })[code]}</span></button>)}</div><p className="welcome-note">You can change this later.</p></div></main>;

  return <main className="app-shell">
    <header className="topbar"><div className="brand">अक्षर <span>Akshara</span></div><label className="language-select"><span>{t.lang}</span><select aria-label={t.lang} value={language} onChange={(event) => setLanguage(event.target.value)}>{Object.entries(COPY).map(([code, copy]) => <option key={code} value={code}>{copy.name}</option>)}</select></label></header>
    <div className="mode-note"><span className="status-dot" />{aiMode === 'groq' ? 'Groq AI enabled · number-like details masked' : t.keyOff}</div>
    {!active ? <>
      <section className="hero"><div className="hero-art" aria-hidden="true"><span>अ</span><i>✳</i></div><p className="eyebrow">{t.hello}</p><h1>{t.title}</h1><p className="hero-copy">{t.subtitle}</p>
        <button className={`mic-button ${speech.listening ? 'listening' : ''}`} onClick={() => speech.listening ? speech.stop() : beginRequest()} aria-label={speech.listening ? t.stop : t.tap} aria-pressed={speech.listening}><span className="mic-icon">{speech.listening ? '■' : '🎙'}</span><span>{speech.listening ? t.listen : t.tap}</span></button>
        {!speech.supported && <p className="support-note">{x.voiceUnavailable}</p>}
        <div className="or-divider"><span />{t.micHelp}<span /></div>
        <form className="request-form" onSubmit={(event) => { event.preventDefault(); beginRequest(); }}><input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={requestPlaceholder[language]} aria-label={t.tap}/><button className="send-button" type="submit" aria-label={t.start}>➜</button></form>
        <div className="demo-area"><p className="section-kicker">{x.sample}</p><div className="demo-row">{DEMOS.map((demo) => <button key={demo.id} className="demo-chip" onClick={() => beginDemo(demo)}><span>{demo.id === 'pension' ? '📝' : demo.id === 'birthday' ? '🎂' : '⚡'}</span>{demo.id === 'pension' ? 'Pension letter' : demo.id === 'birthday' ? 'Birthday message' : 'Bill complaint'}</button>)}</div></div>
      </section>
      <section className="saved-section"><div className="section-heading"><h2>{t.letters}</h2><span>{sorted.length}</span></div>{sorted.length ? <div className="saved-list">{sorted.map((session) => <article className="saved-card" key={session.id}><button className="saved-open" onClick={() => openSession(session)}><span className="saved-icon">{session.type === 'whatsapp' ? '💬' : '📄'}</span><span><strong>{session.recipient || 'New request'}</strong><small>{labelType(session.type, language)} · {new Date(session.updatedAt).toLocaleDateString()}</small></span></button><button className="icon-button" onClick={() => deleteSession(session.id)} aria-label={t.delete}>⌫</button></article>)}</div> : <div className="empty-saved"><span>✉</span><p>{x.savedEmpty}</p></div>}<button className="text-button delete-all" onClick={deleteAll}>{x.deleteAll}</button></section>
    </> : <section className="flow-panel">
      <button className="back-link" onClick={() => setActive(null)}>← {t.back}</button>
      <div className="progress-track"><span style={{ width: active.stage === 'confirm' ? '25%' : active.stage === 'questions' ? '48%' : active.stage === 'draft' ? '76%' : '100%' }} /></div>
      {active.expired && <div className="notice">This request was unopened for 30 days. Private details were removed. Please provide them again.</div>}
      {aiBusy && <div className="ai-progress" role="status">{language === 'hi' ? 'धैर्य रखें, मैं सोच रही हूँ…' : language === 'te' ? 'ఒక్క క్షణం, ఆలోచిస్తున్నాను…' : language === 'ta' ? 'ஒரு நிமிடம், யோசிக்கிறேன்…' : 'One moment, I am thinking…'}</div>}
      {active.stage === 'confirm' && <div className="flow-card"><span className="step-icon">✍️</span><p className="eyebrow">{x.formatStep}</p><h1>{labelType(active.type, language)}</h1><p className="flow-copy">{active.type_reason || `For ${active.recipient}, a formal letter is a good fit.`}</p><div className="request-quote">“{active.request}”</div><p className="prompt-line">{t.confirm}</p><div className="button-row"><button className="primary-button" onClick={() => acceptType(active.type)} disabled={aiBusy}>✓ {x.yes}</button><button className="secondary-button" onClick={() => changeType('whatsapp')} disabled={aiBusy}>{x.changeWhatsApp}</button></div><div className="format-options">{['letter', 'email', 'whatsapp', 'form'].map((type) => <button key={type} onClick={() => changeType(type)} disabled={aiBusy}>{labelType(type, language)}</button>)}</div></div>}
      {active.stage === 'questions' && <div className="flow-card"><span className="step-icon">❓</span><p className="eyebrow">{x.detailsStep}</p><div className="progress-label">{x.oneQuestion}</div><h1>{active.question || `What is your ${Object.keys(active.fields || {})[0] || 'name'}?`}</h1><p className="flow-copy">{x.numberHint}</p><button className={`mic-button small ${speech.listening ? 'listening' : ''}`} onClick={() => speech.listening ? speech.stop() : speech.start()}>{speech.listening ? t.listen : t.tap}</button><div className="request-form answer-form"><input value={fieldInput || typed} onChange={(event) => { setFieldInput(event.target.value); setTyped(event.target.value); }} placeholder="Tap to type your answer"/><button className="send-button" onClick={() => saveAnswer(fieldInput || typed)}>➜</button></div><button className="text-button" onClick={() => updateSession({ ...active, stage: 'draft' })}>{x.fillLater}</button></div>}
      {active.stage === 'draft' && <div className="flow-card draft-card"><span className="step-icon">📄</span><p className="eyebrow">{x.draftStep}</p><div className="draft-type">{labelType(active.type, language)}</div><textarea className="draft-editor" value={active.draft} onChange={(event) => updateSession({ ...active, draft: event.target.value })} aria-label="Draft text"/><p className="flow-copy">{t.change}</p>{aiMode === 'groq' && <button className="text-button" onClick={askGroq}>{x.improve}</button>}{aiError && <p className="error-note">{aiError}</p>}<div className="button-row"><button className="primary-button" onClick={() => updateSession({ ...active, stage: 'finish' })}>{t.next} →</button><button className="secondary-button" onClick={copyDraft}>{t.copy}</button></div></div>}
      {active.stage === 'finish' && <div className="flow-card"><span className="step-icon">🌼</span><p className="eyebrow">{x.readyStep}</p><h1>{x.ready}</h1><p className="flow-copy">{active.type === 'letter' ? x.letterHelp : active.type === 'email' ? x.emailHelp : active.type === 'whatsapp' ? x.whatsappHelp : x.formHelp}</p><pre className="finish-preview">{active.draft}</pre><div className="button-row vertical"><button className="primary-button" onClick={() => active.type === 'whatsapp' ? window.open(`https://wa.me/?text=${encodeURIComponent(active.draft)}`, '_blank', 'noopener,noreferrer') : active.type === 'email' ? window.location.href = `mailto:?subject=${encodeURIComponent(active.recipient || 'A request')}&body=${encodeURIComponent(active.draft)}` : window.print()}>{active.type === 'whatsapp' ? t.whatsapp : active.type === 'email' ? t.email : t.print}</button><button className="secondary-button" onClick={copyDraft}>{t.copy}</button></div><button className="text-button" onClick={() => { setActive(null); setTyped(''); }}>{t.done} · {x.toHome}</button></div>}
      <button className="delete-active" onClick={() => deleteSession(active.id)}>⌫ {x.deleteRequest}</button>
    </section>}
    {toast && <div role="status" className="toast" onClick={() => setToast('')}>{toast} <button>×</button></div>}
    <footer className="footer-note">Made with care for everyone who has something to say.</footer>
  </main>;
}
