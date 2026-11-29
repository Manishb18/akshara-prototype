export const OUTPUT_TYPES = ['letter', 'email', 'whatsapp'];

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasValue = (value) => typeof value === 'string' && value.trim() !== '' && !/^\[please provide again\]$/i.test(value.trim());

export function nextUnansweredField(session = {}) {
  const fields = isPlainObject(session.fields) ? session.fields : {};
  const answers = isPlainObject(session.answers) ? session.answers : {};
  const deferred = new Set(Array.isArray(session.deferredFields) ? session.deferredFields : []);
  const required = [...new Set([
    ...(Array.isArray(session.missing) ? session.missing : []),
    ...Object.keys(fields)
  ])];

  const unanswered = required.find((name) => !deferred.has(name) && !hasValue(answers[name]) && !hasValue(fields[name]));
  if (unanswered) return unanswered;
  return session.question ? (session.questionField || 'Clarification') : '';
}

export function deriveStage(session = {}) {
  if (session.stage === 'finish') return 'finish';
  if (session.pendingFieldConfirmation) return 'confirmField';
  if (!session.formatConfirmed) return 'confirm';
  if (nextUnansweredField(session) || session.question) return 'questions';
  return hasValue(session.draft) ? 'draft' : 'questions';
}

export function createSession({ text, language, id, now = Date.now(), initial = {} }) {
  return {
    id,
    createdAt: now,
    updatedAt: now,
    lang: language,
    request: text,
    transcript: text,
    intent: '',
    type: 'letter',
    type_reason: '',
    recipient: '',
    fields: {},
    answers: {},
    missing: [],
    deferredFields: [],
    question: '',
    draft: '',
    formatConfirmed: false,
    stage: 'confirm',
    ...initial
  };
}

export function applyAnswer(session, value) {
  const field = nextUnansweredField(session);
  if (!field || typeof value !== 'string' || !value.trim()) return session;
  const cleanValue = value.trim();
  const next = {
    ...session,
    fields: { ...(session.fields || {}), [field]: cleanValue },
    answers: { ...(session.answers || {}), [field]: cleanValue },
    missing: (session.missing || []).filter((name) => name !== field),
    question: ''
  };
  return { ...next, stage: deriveStage(next) };
}

export function skipCurrentField(session) {
  const field = nextUnansweredField(session);
  if (!field) return session;
  const next = {
    ...session,
    deferredFields: [...new Set([...(session.deferredFields || []), field])],
    fields: { ...(session.fields || {}), [field]: '' },
    answers: { ...(session.answers || {}), [field]: '' },
    missing: (session.missing || []).filter((name) => name !== field),
    question: ''
  };
  return { ...next, stage: deriveStage(next) };
}

export function validateAssistantResult(value) {
  if (!isPlainObject(value)) throw new Error('The assistant returned an invalid response. Please try again.');
  if (!OUTPUT_TYPES.includes(value.output_type)) throw new Error('The assistant did not choose a valid format. Please try again.');
  for (const key of ['intent', 'type_reason', 'recipient', 'next_question', 'draft']) {
    if (value[key] !== undefined && typeof value[key] !== 'string') throw new Error('The assistant returned an invalid response. Please try again.');
  }
  if (value.fields !== undefined && (!isPlainObject(value.fields) || Object.values(value.fields).some((field) => typeof field !== 'string'))) {
    throw new Error('The assistant returned invalid details. Please try again.');
  }
  for (const key of ['sensitive', 'missing']) {
    if (value[key] !== undefined && (!Array.isArray(value[key]) || value[key].some((field) => typeof field !== 'string'))) {
      throw new Error('The assistant returned invalid details. Please try again.');
    }
  }
  return {
    intent: value.intent || '',
    output_type: value.output_type,
    type_reason: value.type_reason || '',
    recipient: value.recipient || '',
    fields: value.fields || {},
    sensitive: value.sensitive || [],
    missing: value.missing || [],
    next_question: value.next_question || '',
    draft: value.draft || ''
  };
}

export function applyAssistantResult(session, result, { initial = false } = {}) {
  const fields = { ...(result.fields || {}), ...(session.fields || {}) };
  const deferred = new Set(session.deferredFields || []);
  const reportedMissing = result.missing || [];
  const missing = reportedMissing.filter((name) => !deferred.has(name) && !hasValue(session.answers?.[name]) && !hasValue(fields[name]));
  const question = reportedMissing.length && !missing.length ? '' : result.next_question || '';
  const next = {
    ...session,
    intent: result.intent || session.intent || '',
    type: session.formatConfirmed ? session.type : result.output_type,
    type_reason: result.type_reason || session.type_reason || '',
    recipient: result.recipient || session.recipient || '',
    fields,
    sensitive: result.sensitive || session.sensitive || [],
    missing,
    question,
    questionField: question ? (missing[0] || `Clarification ${Date.now()}`) : '',
    followupCount: (session.followupCount || 0) + (question && question !== session.question ? 1 : 0),
    // An empty draft is meaningful: the assistant may need to discard a stale
    // draft after a format change or while an essential detail is missing.
    draft: result.draft ?? session.draft ?? '',
    stage: initial ? 'confirm' : session.stage
  };
  return { ...next, stage: initial ? 'confirm' : deriveStage(next) };
}

const PRIVATE_VALUE_PATTERN = /\b[A-Z]{5}\d{4}[A-Z]\b|\b\d{12}\b|\b(?:\d[ -]?){8,18}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const SENSITIVE_LABEL_PATTERN = /((?:\b(?:PPO|Aadhaar|Aadhar|PAN|account|card|phone|mobile|bill)\b|आधार|खाता|कार्ड|फ़ोन|बिल|ఫోన్|ఖాతా|కార్డు|மின்னணு அட்டை|கணக்கு|தொலைபேசி)\s*(?:no\.?|number|#)?\s*(?:is|है|ఉంది|ஆகும்)?\s*[:#-]?\s*)([A-Z0-9][A-Z0-9/-]{3,23})/giu;
const NAME_LABEL_PATTERN = /((?:my name is|name is|मेरा नाम|నా పేరు|என் பெயர்)\s+)([\p{L}\p{M}][\p{L}\p{M}'-]{1,24})/giu;
const ADDRESS_LABEL_PATTERN = /((?:address|पता|చిరునామా|முகவரி)\s*(?:is)?\s*[:#-]?\s*)([^,\n]{5,80})/giu;

export function maskPrivateText(text, privateValues = {}) {
  const values = { ...privateValues };
  let sequence = Object.keys(values).reduce((highest, token) => Math.max(highest, Number(token.match(/^\{\{PRIVATE_(\d+)\}\}$/)?.[1] || 0)), 0);
  const valueTokens = new Map(Object.entries(values).map(([token, value]) => [String(value), token]));
  const tokenForValue = (match) => {
    if (valueTokens.has(match)) return valueTokens.get(match);
    const token = `{{PRIVATE_${++sequence}}}`;
    values[token] = match;
    valueTokens.set(match, token);
    return token;
  };
  let masked = String(text || '');
  for (const [token, value] of Object.entries(values).sort((left, right) => String(right[1]).length - String(left[1]).length)) {
    if (typeof value === 'string' && value.length >= 4) masked = masked.replaceAll(value, token);
  }
  masked = masked.replace(NAME_LABEL_PATTERN, (_match, label, value) => `${label}${tokenForValue(value)}`);
  masked = masked.replace(ADDRESS_LABEL_PATTERN, (_match, label, value) => `${label}${tokenForValue(value.trim())}`);
  masked = masked.replace(SENSITIVE_LABEL_PATTERN, (_match, label, value) => `${label}${tokenForValue(value)}`);
  masked = masked.replace(PRIVATE_VALUE_PATTERN, (match) => tokenForValue(match));
  return { text: masked, privateValues: values };
}

export function tokenForField(field) {
  const name = String(field || 'DETAIL').normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').toUpperCase() || 'DETAIL';
  return `{{FIELD_${name}}}`;
}

export function isSensitiveField(field, value, declaredSensitive = []) {
  return declaredSensitive.some((name) => String(name).toLocaleLowerCase() === String(field).toLocaleLowerCase())
    || /ppo|aadhaar|aadhar|pan|account|card|phone|mobile|number|address|email|health|recipient|name|date|amount|नाम|पता|राशि|तारीख|పేరు|చిరునామా|మొత్తం|తేదీ|பெயர்|முகவரி|தொகை|தேதி/i.test(field)
    || /(?:\d[ -]?){4,}/.test(value || '');
}

export function materializeDraft(draft, fields = {}, privateValues = {}) {
  let result = String(draft || '');
  for (const [token, value] of Object.entries(privateValues)) {
    if (typeof value === 'string' && value) result = result.replaceAll(token, value);
  }
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value !== 'string' || !value || value.startsWith('{{')) continue;
    result = result.replaceAll(`{{${name.toUpperCase().replace(/\W/g, '_')}}}`, value);
    result = result.replaceAll(`[${name}]`, value);
  }
  return result;
}

export function safeStateForAssistant(session) {
  const privateValues = { ...(session.privateValues || {}) };
  const mask = (value) => {
    const result = maskPrivateText(value, privateValues);
    Object.assign(privateValues, result.privateValues);
    return result.text;
  };
  const fields = {};
  for (const [name, value] of Object.entries(session.fields || {})) {
    if (!value) { fields[name] = ''; continue; }
    if (isSensitiveField(name, value, session.sensitive)) {
      const token = tokenForField(name);
      privateValues[token] = value;
      fields[name] = token;
    } else fields[name] = mask(value);
  }
  return {
    privateValues,
    state: {
      phase: session.stage,
      request: mask(session.request),
      transcript: mask(session.transcript),
      intent: session.intent || '',
      output_type: session.type || '',
      recipient: mask(session.recipient),
      fields,
      sensitive: session.sensitive || [],
      missing: session.missing || [],
      deferred_fields: session.deferredFields || [],
      followup_count: session.followupCount || 0,
      next_question: mask(session.question),
      draft: mask(session.draft)
    }
  };
}
