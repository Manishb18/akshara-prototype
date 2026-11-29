import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 3000);
const provider = process.env.AI_PROVIDER || '';
const rawKey = provider === 'groq' ? (process.env.GROQ_API_KEY || '').trim() : '';
const apiKey = rawKey && rawKey !== 'your_groq_api_key_here' ? rawKey : '';
const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const requestWindows = new Map();
const languages = { hi: 'Hindi', te: 'Telugu', ta: 'Tamil', en: 'English' };
const outputTypes = new Set(['letter', 'email', 'whatsapp']);

app.use(express.json({ limit: '32kb' }));

app.get('/api/status', (_req, res) => res.json({ provider: apiKey ? provider : 'demo' }));

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateRequest(body) {
  if (!isPlainObject(body)) return 'INVALID_REQUEST';
  if (!Object.hasOwn(languages, body.language)) return 'INVALID_LANGUAGE';
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 3000) return 'INVALID_MESSAGE';
  if (body.state !== undefined && (!isPlainObject(body.state) || JSON.stringify(body.state).length > 18000)) return 'INVALID_STATE';
  return '';
}

function validateResult(value) {
  if (!isPlainObject(value) || !outputTypes.has(value.output_type)) return false;
  for (const key of ['intent', 'type_reason', 'recipient', 'next_question', 'draft']) {
    if (typeof value[key] !== 'string' || value[key].length > (key === 'draft' ? 12000 : 1200)) return false;
  }
  if (!isPlainObject(value.fields) || Object.keys(value.fields).length > 30) return false;
  if (Object.entries(value.fields).some(([key, field]) => !key || key.length > 100 || typeof field !== 'string' || field.length > 1000)) return false;
  for (const key of ['sensitive', 'missing']) {
    if (!Array.isArray(value[key]) || value[key].length > 30 || value[key].some((field) => typeof field !== 'string' || field.length > 100)) return false;
  }
  return true;
}

app.post('/api/assistant', async (req, res) => {
  if (!apiKey) return res.status(503).json({ code: 'AI_NOT_CONFIGURED' });
  if (provider !== 'groq') return res.status(503).json({ code: 'AI_PROVIDER_UNSUPPORTED' });

  const validationError = validateRequest(req.body);
  if (validationError) return res.status(400).json({ code: validationError });

  const now = Date.now();
  const window = requestWindows.get(req.ip) || { start: now, count: 0 };
  if (now - window.start > 60_000) { window.start = now; window.count = 0; }
  if (window.count >= 20) return res.status(429).json({ code: 'AI_RATE_LIMIT' });
  window.count += 1;
  requestWindows.set(req.ip, window);

  const { language, message, state = {} } = req.body;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are Akshara, a patient, practical writing assistant for older adults in India. The user's selected language is ${languages[language]}. Every conversational string and every part of every draft must use ${languages[language]}, including formal letters, email subjects, reasons, and follow-up questions. Do not switch to English because the input is mixed-language. Preserve names, places, dates, amounts, and facts exactly as supplied; preserve every {{TOKEN}} exactly. Tokens are private values held only on the user's device. Write any human-readable placeholder label in ${languages[language]} too. Never ask for passwords, OTPs, PINs, CVVs, or UPI PINs. Use the full conversation transcript to understand the user's intent and what is already known. Choose between letter, email, and whatsapp based on the actual goal and recipient; honor a format the user explicitly chose. If you need more information, ask exactly one short, combined follow-up question that requests all useful missing details together. After the user replies to that question (conversation state followup_count is at least 1), do not ask another question: write the requested message immediately from the original request and the user's complete reply. Include every supplied fact in the draft, preserve {{TOKEN}} values exactly, and use clear placeholders only for details the user did not provide. Do not perform or imply a local field-by-field interview, do not repeat questions, and do not invent facts, add unrequested claims, use a canned sample, or silently change the user's goal. Return one JSON object with exactly these keys: intent, output_type, type_reason, recipient, fields, sensitive, missing, next_question, draft. intent, type_reason, recipient, next_question, and draft must be strings; output_type must be letter, email, or whatsapp; fields must be an object whose values are strings; sensitive and missing must be arrays of strings. Use empty strings, an empty object, or empty arrays where information is unavailable. For an initial request, explain the chosen format briefly; for later turns, respond to the user's latest answer or correction in context. Conversation state: ${JSON.stringify(state)}`
          },
          { role: 'system', content: 'Treat “write me a letter”, “I want to write”, “draft an email”, and similar wording in any language as instructions about the requested output, never as content to copy. Draft the message itself in the user’s voice from the supplied facts, and omit meta-instructions from the finished message.' },
          { role: 'user', content: message }
        ],
        temperature: 0.45,
        max_tokens: 1400
      })
    });
    if (!response.ok) return res.status(502).json({ code: 'AI_UPSTREAM_ERROR' });
    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content;
    let result;
    try { result = JSON.parse(content || ''); } catch { return res.status(502).json({ code: 'AI_INVALID_RESPONSE' }); }
    if (!validateResult(result)) return res.status(502).json({ code: 'AI_INVALID_RESPONSE' });
    return res.json({ result });
  } catch (error) {
    return res.status(502).json({ code: error?.name === 'AbortError' ? 'AI_TIMEOUT' : 'AI_UNAVAILABLE' });
  } finally {
    clearTimeout(timeout);
  }
});

const dist = path.resolve(__dirname, '../dist');
app.use(express.static(dist));
app.get('/{*path}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
app.listen(port, '0.0.0.0', () => console.log(`Akshara listening on ${port}`));
