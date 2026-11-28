const labels = {
  hi: { recipient: 'यह किस व्यक्ति या कार्यालय के लिए है?', reason: 'आपकी बात के आधार पर यह प्रारूप चुना है।', name: 'नाम', recipientLabel: 'प्राप्तकर्ता' },
  te: { recipient: 'ఇది ఎవరి కోసం లేదా ఏ కార్యాలయానికి?', reason: 'మీ అభ్యర్థన ఆధారంగా ఈ రూపాన్ని ఎంచుకున్నాను.', name: 'పేరు', recipientLabel: 'గ్రహీత' },
  ta: { recipient: 'இது யாருக்கு அல்லது எந்த அலுவலகத்திற்கு?', reason: 'உங்கள் கோரிக்கையின் அடிப்படையில் இந்த வடிவத்தைத் தேர்ந்தெடுத்தேன்.', name: 'பெயர்', recipientLabel: 'பெறுநர்' },
  en: { recipient: 'Who is this for, or which office should receive it?', reason: 'I chose this format based on your request.', name: 'Name', recipientLabel: 'Recipient' }
};

const scenarios = {
  pension: {
    hi: ['दो महीने से पेंशन नहीं आई है। पेंशन कार्यालय को पत्र लिखना है।', 'पेंशन कार्यालय', 'आपका PPO नंबर क्या है?'],
    te: ['రెండు నెలలుగా పెన్షన్ రాలేదు. పెన్షన్ కార్యాలయానికి లేఖ రాయాలి.', 'పెన్షన్ కార్యాలయం', 'మీ PPO నంబర్ ఏమిటి?'],
    ta: ['இரண்டு மாதங்களாக ஓய்வூதியம் வரவில்லை. அலுவலகத்துக்கு கடிதம் எழுத வேண்டும்.', 'ஓய்வூதிய அலுவலகம்', 'உங்கள் PPO எண் என்ன?'],
    en: ['My pension has not arrived for two months. I need to write to the pension office.', 'Pension Office', 'What is your PPO number?']
  },
  birthday: {
    hi: ['पोती को जन्मदिन की शुभकामनाएँ WhatsApp पर भेजनी हैं।', 'पोती', 'आपकी पोती का नाम क्या है?'],
    te: ['నా మనవరాలికి పుట్టినరోజు శుభాకాంక్షలు చెప్పాలి.', 'మనవరాలు', 'మీ మనవరాలి పేరు ఏమిటి?'],
    ta: ['என் பேத்திக்கு பிறந்தநாள் வாழ்த்து அனுப்ப வேண்டும்.', 'பேத்தி', 'உங்கள் பேத்தியின் பெயர் என்ன?'],
    en: ['I want to send my granddaughter a birthday greeting on WhatsApp.', 'Granddaughter', 'What is your granddaughter’s name?']
  },
  electricity: {
    hi: ['बिजली का बिल बहुत ज़्यादा आया है। शिकायत ईमेल लिखना है।', 'बिजली कार्यालय', 'आपका बिल नंबर क्या है?'],
    te: ['కరెంట్ బిల్లు చాలా ఎక్కువగా వచ్చింది. ఫిర్యాదు ఈమెయిల్ రాయాలి.', 'విద్యుత్ కార్యాలయం', 'మీ బిల్లు నంబర్ ఏమిటి?'],
    ta: ['மின்சாரக் கட்டணம் அதிகமாக வந்துள்ளது. புகார் மின்னஞ்சல் எழுத வேண்டும்.', 'மின்சார அலுவலகம்', 'உங்கள் பில் எண் என்ன?'],
    en: ['My electricity bill is much higher than expected. I need to email the electricity office.', 'Electricity Office', 'What is your bill number?']
  }
};

const birthdayDrafts = {
  hi: '[Name], जन्मदिन की बहुत शुभकामनाएँ! तुम्हारा जीवन खुशियों, अच्छे स्वास्थ्य और मुस्कान से भरा रहे। ढेर सारा प्यार, दादी।',
  te: '[Name], నీకు పుట్టినరోజు శుభాకాంక్షలు! నీ జీవితం ఆనందం, ఆరోగ్యం, నవ్వులతో నిండాలి. చాలా ప్రేమతో, నానమ్మ.',
  ta: '[Name], இனிய பிறந்தநாள் வாழ்த்துகள்! உன் வாழ்க்கை மகிழ்ச்சி, ஆரோக்கியம், சிரிப்புடன் நிறையட்டும். அன்புடன், பாட்டி.',
  en: '[Name], happy birthday! Wishing you a life full of joy, good health, and smiles. With lots of love, Grandma.'
};

export function localizeDemo(demo, language) {
  const lang = scenarios[demo.id]?.[language] ? language : 'en';
  const [request, recipient, question] = scenarios[demo.id][lang];
  return {
    ...demo,
    lang,
    request,
    recipient,
    question,
    draft: demo.id === 'birthday' ? birthdayDrafts[lang] : demo.draft,
    type_reason: ({ hi: 'इस काम के लिए यह प्रारूप ठीक रहेगा।', te: 'ఈ పనికి ఈ రూపం సరిపోతుంది.', ta: 'இந்தத் தேவைக்கு இந்த வடிவம் பொருத்தமாக இருக்கும்.', en: 'This format looks suitable for your request.' })[lang]
  };
}

export function createLocalSession(text, language, demos) {
  const lower = text.toLowerCase();
  const birthday = /birthday|जन्मदिन|பிறந்தநாள்|పుట్టినరోజు/i.test(lower);
  const pension = /pension|पेंशन|பென்ஷன்|ஓய்வூதியம்|పెన్షన్/i.test(lower);
  const electricity = /electricity|bill|बिजली|बिल|மின்சாரம்|மின் கட்டணம்|కరెంట్|విద్యుత్/i.test(lower);
  const demo = localizeDemo(demos[birthday ? 1 : electricity ? 2 : 0], language);
  const now = Date.now();
  if (birthday || pension || electricity) {
    return { ...demo, id: crypto.randomUUID(), createdAt: now, updatedAt: now, request: text, transcript: text, stage: 'confirm', answers: {} };
  }

  const type = /whatsapp|वॉट्सऐप|व्हाट्सएप|వాట్సాప్|வாட்ஸ்அப்/i.test(lower) ? 'whatsapp'
    : /email|ईमेल|மின்னஞ்சல்|ఈమెయిల్/i.test(lower) ? 'email'
    : /form|फ़ॉर्म|படிவம்|ఫారమ్/i.test(lower) ? 'form' : 'letter';
  const copy = labels[language] || labels.en;
  const draft = type === 'whatsapp' ? text : `To: [Recipient]\nSubject: Request regarding your matter\n\nDear Sir/Madam,\nI am writing regarding: ${text}\nPlease let me know the next steps.\n\nThank you,\n[Your name]`;
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now, lang: language, request: text, transcript: text, recipient: '', type, type_reason: copy.reason, fields: { [copy.recipientLabel]: '' }, question: copy.recipient, draft, stage: 'confirm', answers: {} };
}

export function materializeDraft(draft, fields = {}) {
  let result = draft || '';
  for (const [name, value] of Object.entries(fields)) {
    if (!value || String(value).startsWith('{{')) continue;
    result = result.replaceAll(`{{${name.toUpperCase().replace(/\W/g, '_')}}}`, value);
    result = result.replaceAll(`[${name}]`, value);
  }
  return result;
}
