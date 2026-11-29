import { createSession, materializeDraft } from './flow.js';

const scenarios = {
  pension: {
    hi: { request: 'दो महीने से पेंशन नहीं आई है। पेंशन कार्यालय को पत्र लिखना है।', recipient: 'पेंशन कार्यालय', question: 'आपका PPO नंबर क्या है?', type: 'letter', fields: { 'PPO नंबर': '' },
      draft: 'सेवा में,\nपेंशन अधिकारी\n\nविषय: दो महीने से पेंशन न मिलने के संबंध में\n\nमहोदय/महोदया,\nमुझे पिछले दो महीनों से पेंशन प्राप्त नहीं हुई है। कृपया इस मामले की जाँच करके पेंशन फिर से शुरू करने में सहायता करें।\n\nसधन्यवाद,\n[आपका नाम]\nPPO नंबर: [PPO नंबर]' },
    te: { request: 'రెండు నెలలుగా పెన్షన్ రాలేదు. పెన్షన్ కార్యాలయానికి లేఖ రాయాలి.', recipient: 'పెన్షన్ కార్యాలయం', question: 'మీ PPO నంబర్ ఏమిటి?', type: 'letter', fields: { 'PPO నంబర్': '' },
      draft: 'కు,\nపెన్షన్ అధికారి\n\nవిషయం: రెండు నెలలుగా పెన్షన్ అందకపోవడం గురించి\n\nగౌరవనీయులైన సర్/మేడమ్,\nగత రెండు నెలలుగా నాకు పెన్షన్ అందలేదు. దయచేసి ఈ విషయాన్ని పరిశీలించి పెన్షన్ తిరిగి అందేలా సహాయం చేయండి.\n\nధన్యవాదాలతో,\n[మీ పేరు]\nPPO నంబర్: [PPO నంబర్]' },
    ta: { request: 'இரண்டு மாதங்களாக ஓய்வூதியம் வரவில்லை. அலுவலகத்துக்கு கடிதம் எழுத வேண்டும்.', recipient: 'ஓய்வூதிய அலுவலகம்', question: 'உங்கள் PPO எண் என்ன?', type: 'letter', fields: { 'PPO எண்': '' },
      draft: 'பெறுநர்,\nஓய்வூதிய அலுவலர்\n\nபொருள்: இரண்டு மாதங்களாக ஓய்வூதியம் வராதது குறித்து\n\nமதிப்பிற்குரிய ஐயா/அம்மையீர்,\nகடந்த இரண்டு மாதங்களாக எனக்கு ஓய்வூதியம் கிடைக்கவில்லை. இதைச் சரிபார்த்து ஓய்வூதியம் மீண்டும் கிடைக்க உதவுமாறு கேட்டுக்கொள்கிறேன்.\n\nநன்றி,\n[உங்கள் பெயர்]\nPPO எண்: [PPO எண்]' },
    en: { request: 'My pension has not arrived for two months. I need to write to the pension office.', recipient: 'Pension Office', question: 'What is your PPO number?', type: 'letter', fields: { 'PPO number': '' },
      draft: 'To,\nThe Pension Officer\n\nSubject: Request regarding non-receipt of pension\n\nRespected Sir/Madam,\nI have not received my pension for the last two months. Please look into the matter and help resolve it.\n\nYours faithfully,\n[Your name]\nPPO number: [PPO number]' }
  },
  birthday: {
    hi: { request: 'पोती को जन्मदिन की शुभकामनाएँ WhatsApp पर भेजनी हैं।', recipient: 'पोती', question: 'आपकी पोती का नाम क्या है?', type: 'whatsapp', fields: { 'नाम': '' }, draft: '[नाम], जन्मदिन की बहुत शुभकामनाएँ! तुम्हारा जीवन खुशियों, अच्छे स्वास्थ्य और मुस्कान से भरा रहे। ढेर सारा प्यार, दादी।' },
    te: { request: 'నా మనవరాలికి పుట్టినరోజు శుభాకాంక్షలు చెప్పాలి.', recipient: 'మనవరాలు', question: 'మీ మనవరాలి పేరు ఏమిటి?', type: 'whatsapp', fields: { 'పేరు': '' }, draft: '[పేరు], నీకు పుట్టినరోజు శుభాకాంక్షలు! నీ జీవితం ఆనందం, ఆరోగ్యం, నవ్వులతో నిండాలి. చాలా ప్రేమతో, నానమ్మ.' },
    ta: { request: 'என் பேத்திக்கு பிறந்தநாள் வாழ்த்து அனுப்ப வேண்டும்.', recipient: 'பேத்தி', question: 'உங்கள் பேத்தியின் பெயர் என்ன?', type: 'whatsapp', fields: { 'பெயர்': '' }, draft: '[பெயர்], இனிய பிறந்தநாள் வாழ்த்துகள்! உன் வாழ்க்கை மகிழ்ச்சி, ஆரோக்கியம், சிரிப்புடன் நிறையட்டும். அன்புடன், பாட்டி.' },
    en: { request: 'I want to send my granddaughter a birthday greeting on WhatsApp.', recipient: 'Granddaughter', question: 'What is your granddaughter’s name?', type: 'whatsapp', fields: { Name: '' }, draft: '[Name], happy birthday! Wishing you a life full of joy, good health, and smiles. With lots of love, Grandma.' }
  },
  electricity: {
    hi: { request: 'बिजली का बिल बहुत ज़्यादा आया है। शिकायत ईमेल लिखना है।', recipient: 'बिजली कार्यालय', question: 'आपका बिल नंबर क्या है?', type: 'email', fields: { 'बिल नंबर': '' }, draft: 'प्रति: [बिजली कार्यालय का ईमेल]\nविषय: बिजली के बिल की जाँच का अनुरोध\n\nमहोदय/महोदया,\nमेरा हाल का बिजली का बिल अपेक्षा से बहुत अधिक है। कृपया मीटर रीडिंग और बिल की गणना की जाँच करें। मेरा बिल नंबर [बिल नंबर] है।\n\nधन्यवाद,\n[आपका नाम]' },
    te: { request: 'కరెంట్ బిల్లు చాలా ఎక్కువగా వచ్చింది. ఫిర్యాదు ఈమెయిల్ రాయాలి.', recipient: 'విద్యుత్ కార్యాలయం', question: 'మీ బిల్లు నంబర్ ఏమిటి?', type: 'email', fields: { 'బిల్లు నంబర్': '' }, draft: 'కు: [విద్యుత్ కార్యాలయ ఈమెయిల్]\nవిషయం: విద్యుత్ బిల్లును పరిశీలించమని అభ్యర్థన\n\nగౌరవనీయులైన సర్/మేడమ్,\nనా ఇటీవలి విద్యుత్ బిల్లు ఊహించిన దానికంటే చాలా ఎక్కువగా ఉంది. దయచేసి మీటర్ రీడింగ్ మరియు బిల్లు లెక్కను పరిశీలించండి. నా బిల్లు నంబర్ [బిల్లు నంబర్].\n\nధన్యవాదాలు,\n[మీ పేరు]' },
    ta: { request: 'மின்சாரக் கட்டணம் அதிகமாக வந்துள்ளது. புகார் மின்னஞ்சல் எழுத வேண்டும்.', recipient: 'மின்சார அலுவலகம்', question: 'உங்கள் மின் கட்டண எண் என்ன?', type: 'email', fields: { 'மின் கட்டண எண்': '' }, draft: 'பெறுநர்: [மின்சார அலுவலக மின்னஞ்சல்]\nபொருள்: மின்சாரக் கட்டணத்தைச் சரிபார்க்கக் கோரிக்கை\n\nமதிப்பிற்குரிய ஐயா/அம்மையீர்,\nஎனது சமீபத்திய மின்சாரக் கட்டணம் எதிர்பார்த்ததைவிட அதிகமாக உள்ளது. மின் அளவி வாசிப்பையும் கட்டணக் கணக்கையும் சரிபார்க்கவும். எனது கட்டண எண் [மின் கட்டண எண்].\n\nநன்றி,\n[உங்கள் பெயர்]' },
    en: { request: 'My electricity bill is much higher than expected. I need to email the electricity office.', recipient: 'Electricity Office', question: 'What is your bill number?', type: 'email', fields: { 'Bill number': '' }, draft: 'To: [Electricity office email]\nSubject: Request to review my electricity bill\n\nDear Sir/Madam,\nMy recent electricity bill appears to be much higher than expected. Please review the meter reading and bill calculation. My bill number is [Bill number].\n\nThank you,\n[Your name]' }
  }
};

const typePattern = {
  whatsapp: /whatsapp|वॉट्सऐप|व्हाट्सएप|వాట్సాప్|வாட்ஸ்அப்/i,
  email: /email|ईमेल|மின்னஞ்சல்|ఈమెయిల్/i,
  form: /form|फ़ॉर्म|படிவம்|ఫారమ్/i
};

export function localizeDemo(demo, language) {
  const scenario = scenarios[demo.id]?.[language] || scenarios[demo.id]?.en;
  if (!scenario) return { ...demo, lang: language };
  return {
    ...demo,
    lang: language,
    ...scenario,
    type_reason: ({
      hi: 'आपकी ज़रूरत के लिए यह प्रारूप ठीक रहेगा।',
      te: 'మీ అవసరానికి ఈ రూపం సరిపోతుంది.',
      ta: 'உங்கள் தேவைக்கு இந்த வடிவம் பொருத்தமாக இருக்கும்.',
      en: 'This format fits your request.'
    })[language] || 'This format fits your request.',
    fields: { ...(scenario.fields || demo.fields) }
  };
}

export function createLocalSession(text, language, demos) {
  const lower = text.toLowerCase();
  const kind = /birthday|जन्मदिन|பிறந்தநாள்|పుట్టినరోజு/i.test(lower) ? 'birthday'
    : /pension|पेंशन|பென்ஷன்|ஓய்வூதியம்|పెన్షన్/i.test(lower) ? 'pension'
      : /electricity|bill|बिजली|बिल|மின்சாரம்|மின் கட்டணம்|కరెంట్|విద్యుత్/i.test(lower) ? 'electricity' : '';
  const demo = kind && demos.find((item) => item.id === kind);
  if (demo) {
    const localized = localizeDemo(demo, language);
    const { id: _demoId, ...demoState } = localized;
    return createSession({ text, language, id: crypto.randomUUID(), initial: { ...demoState, request: text, transcript: text, stage: 'confirm', formatConfirmed: false } });
  }

  const type = Object.entries(typePattern).find(([, pattern]) => pattern.test(lower))?.[0] || 'letter';
  const copy = {
    hi: { reason: 'आपकी बात के आधार पर यह प्रारूप चुना है।', field: 'प्राप्तकर्ता', question: 'यह किस व्यक्ति या कार्यालय के लिए है?' },
    te: { reason: 'మీ అభ్యర్థన ఆధారంగా ఈ రూపాన్ని ఎంచుకున్నాను.', field: 'గ్రహీత', question: 'ఇది ఎవరి కోసం లేదా ఏ కార్యాలయానికి?' },
    ta: { reason: 'உங்கள் கோரிக்கையின் அடிப்படையில் இந்த வடிவத்தைத் தேர்ந்தெடுத்தேன்.', field: 'பெறுநர்', question: 'இது யாருக்கு அல்லது எந்த அலுவலகத்திற்கு?' },
    en: { reason: 'I chose this format based on your request.', field: 'Recipient', question: 'Who is this for, or which office should receive it?' }
  }[language] || { reason: 'I chose this format based on your request.', field: 'Recipient', question: 'Who is this for, or which office should receive it?' };
  return createSession({
    text,
    language,
    id: crypto.randomUUID(),
    initial: {
      type,
      type_reason: copy.reason,
      fields: { [copy.field]: '' },
      missing: [copy.field],
      question: copy.question
    }
  });
}

const demoQuestions = {
  pension: {
    hi: ['PPO नंबर', 'आपका PPO नंबर क्या है?'],
    te: ['PPO నంబర్', 'మీ PPO నంబర్ ఏమిటి?'],
    ta: ['PPO எண்', 'உங்கள் PPO எண் என்ன?'],
    en: ['PPO number', 'What is your PPO number?']
  },
  whatsapp: {
    hi: ['प्राप्तकर्ता', 'आप किसे WhatsApp संदेश भेजना चाहते हैं?'],
    te: ['గ్రహీత', 'మీరు ఎవరికి WhatsApp సందేశం పంపాలనుకుంటున్నారు?'],
    ta: ['பெறுநர்', 'யாருக்கு WhatsApp செய்தி அனுப்ப விரும்புகிறீர்கள்?'],
    en: ['Recipient', 'Who would you like to message on WhatsApp?']
  },
  email: {
    hi: ['ईमेल पता', 'क्या आपको पाने वाले का ईमेल पता मालूम है? चाहें तो छोड़ सकते हैं।'],
    te: ['ఈమెయిల్ చిరునామా', 'సందేశం అందుకునే వారి ఈమెయిల్ చిరునామా తెలుసా? కావాలంటే దాటవేయండి.'],
    ta: ['மின்னஞ்சல் முகவரி', 'பெறுநரின் மின்னஞ்சல் முகவரி தெரியுமா? விரும்பினால் தவிர்க்கலாம்.'],
    en: ['Recipient email', 'Do you know the recipient’s email address? You can skip this.']
  }
};

const DEMO_SCENARIO = { pension: 'pension', whatsapp: 'birthday', email: 'electricity' };
const NAME_FIELD = { hi: 'आपका नाम', te: 'మీ పేరు', ta: 'உங்கள் பெயர்', en: 'Your name' };

const demoScenario = (type, language) => {
  const scenario = scenarios[DEMO_SCENARIO[type] || 'pension'];
  return scenario[language] || scenario.en;
};

export function demoRequest(type, language) {
  return demoScenario(type, language).request;
}

// Demo mode has no AI, so it recognises the three sample needs by keyword in any supported language.
export function detectDemoTemplate(text) {
  const value = String(text || '').toLowerCase();
  if (/birthday|janamdin|जन्मदिन|పుట్టినరోజు|பிறந்தநாள்/i.test(value)) return 'whatsapp';
  if (/pension|पेंशन|పెన్షన్|ஓய்வூதிய|பென்ஷன்/i.test(value)) return 'pension';
  if (/electricity|bijli|current bill|बिजली|बिल|కరెంట్|విద్యుత్|బిల్లు|மின்/i.test(value)) return 'email';
  return '';
}

export function createDemoSession(text, language, type) {
  const scenario = demoScenario(type, language);
  const [field] = Object.keys(scenario.fields);
  const fields = { [field]: '' };
  // Letters and emails are signed, so ask for the sender's name as a second short question.
  if (type !== 'whatsapp') fields[NAME_FIELD[language] || NAME_FIELD.en] = '';
  return createSession({
    text,
    language,
    id: crypto.randomUUID(),
    initial: {
      type: scenario.type,
      formatConfirmed: true,
      stage: 'questions',
      demoFlow: type,
      transcript: text,
      intent: text,
      recipient: scenario.recipient,
      fields,
      missing: [field],
      question: scenario.question,
      request: text,
      draft: scenario.draft
    }
  });
}

export function createOfflineDraft(session) {
  const recipient = session.recipient || Object.entries(session.fields || {}).find(([name]) => /recipient|प्राप्तकर्ता|గ్రహీత|பெறுநர்/i.test(name))?.[1] || '';
  const request = session.request || '';
  const destination = recipient ? `${recipient}\n\n` : '';
  const ppoNumber = Object.entries(session.fields || {}).find(([name]) => /ppo/i.test(name))?.[1] || '[PPO number]';
  const ppoLine = session.demoFlow === 'pension' ? ({
    hi: `\n\nPPO नंबर: ${ppoNumber}`,
    te: `\n\nPPO నంబర్: ${ppoNumber}`,
    ta: `\n\nPPO எண்: ${ppoNumber}`,
    en: `\n\nPPO number: ${ppoNumber}`
  })[session.lang] : '';
  const whatsappPrefix = recipient ? `${recipient},\n\n` : '';
  const templates = {
    hi: {
      letter: `सेवा में,\n${destination}विषय: आपके अनुरोध के संबंध में\n\nमहोदय/महोदया,\nमेरा अनुरोध है: “${request}”\nकृपया इस विषय में मेरी सहायता करें।${ppoLine}\n\nसधन्यवाद,\n[आपका नाम]`,
      email: `प्रति: ${session.fields?.['ईमेल पता'] || '[ईमेल पता]' }\nविषय: आपके अनुरोध के संबंध में\n\nमहोदय/महोदया,\nमेरा अनुरोध है: “${request}”\nकृपया इस विषय में मेरी सहायता करें।\n\nधन्यवाद,\n[आपका नाम]`,
      whatsapp: `${whatsappPrefix}${request}\n\nकृपया इस बारे में मेरी मदद करें।`,
      form: `प्राप्तकर्ता: ${recipient || '[प्राप्तकर्ता]'}\nअनुरोध: ${request}\nअनुरोध का विवरण: [ज़रूरत हो तो यहाँ और जानकारी दें]`
    },
    te: {
      letter: `కు,\n${destination}విషయం: మీ అభ్యర్థన గురించి\n\nగౌరవనీయులైన సర్/మేడమ్,\nనా అభ్యర్థన: “${request}”\nదయచేసి ఈ విషయంలో నాకు సహాయం చేయండి.${ppoLine}\n\nధన్యవాదాలతో,\n[మీ పేరు]`,
      email: `కు: ${session.fields?.['ఈమెయిల్ చిరునామా'] || '[ఈమెయిల్ చిరునామా]'}\nవిషయం: మీ అభ్యర్థన గురించి\n\nగౌరవనీయులైన సర్/మేడమ్,\nనా అభ్యర్థన: “${request}”\nదయచేసి ఈ విషయంలో నాకు సహాయం చేయండి.\n\nధన్యవాదాలు,\n[మీ పేరు]`,
      whatsapp: `${whatsappPrefix}${request}\n\nదయచేసి ఈ విషయంలో నాకు సహాయం చేయండి.`,
      form: `గ్రహీత: ${recipient || '[గ్రహీత]'}\nఅభ్యర్థన: ${request}\nఅభ్యర్థన వివరాలు: [అవసరమైతే ఇక్కడ మరిన్ని వివరాలు ఇవ్వండి]`
    },
    ta: {
      letter: `பெறுநர்,\n${destination}பொருள்: உங்கள் கோரிக்கை குறித்து\n\nமதிப்பிற்குரிய ஐயா/அம்மையீர்,\nஎனது கோரிக்கை: “${request}”\nஇந்த விஷயத்தில் உதவுமாறு கேட்டுக்கொள்கிறேன்.${ppoLine}\n\nநன்றி,\n[உங்கள் பெயர்]`,
      email: `பெறுநர்: ${session.fields?.['மின்னஞ்சல் முகவரி'] || '[மின்னஞ்சல் முகவரி]'}\nபொருள்: உங்கள் கோரிக்கை குறித்து\n\nமதிப்பிற்குரிய ஐயா/அம்மையீர்,\nஎனது கோரிக்கை: “${request}”\nஇந்த விஷயத்தில் உதவுமாறு கேட்டுக்கொள்கிறேன்.\n\nநன்றி,\n[உங்கள் பெயர்]`,
      whatsapp: `${whatsappPrefix}${request}\n\nஇந்த விஷயத்தில் எனக்கு உதவவும்.`,
      form: `பெறுநர்: ${recipient || '[பெறுநர்]'}\nகோரிக்கை: ${request}\nகோரிக்கை விவரங்கள்: [தேவைப்பட்டால் இங்கே கூடுதல் விவரங்களை வழங்கவும்]`
    },
    en: {
      letter: `To,\n${destination}Subject: Regarding my request\n\nDear Sir/Madam,\nMy request is: “${request}”\nPlease help me with this matter.${ppoLine}\n\nYours faithfully,\n[Your name]`,
      email: `To: ${session.fields?.['Recipient email'] || '[Recipient email]'}\nSubject: Regarding my request\n\nDear Sir/Madam,\nMy request is: “${request}”\nPlease help me with this matter.\n\nThank you,\n[Your name]`,
      whatsapp: `${whatsappPrefix}${request}\n\nPlease help me with this.` ,
      form: `Recipient: ${recipient || '[Recipient]'}\nRequest: ${request}\nRequest details: [Add more details here if needed]`
    }
  };
  return templates[session.lang]?.[session.type] || templates.en[session.type] || '';
}

export { materializeDraft };
