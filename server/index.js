import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 3000);
const provider = process.env.AI_PROVIDER || '';
const apiKey = provider === 'groq' ? process.env.GROQ_API_KEY : '';
const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const requestWindows = new Map();

app.use(express.json({ limit: '32kb' }));
app.get('/api/status', (_req, res) => res.json({ provider: apiKey ? provider : 'demo' }));

app.post('/api/assistant', async (req, res) => {
  if (!apiKey) return res.status(503).json({ error: 'AI key not set. Demo mode is ready.' });
  if (provider !== 'groq') return res.status(400).json({ error: 'Unsupported AI provider.' });
  const now = Date.now();
  const window = requestWindows.get(req.ip) || { start: now, count: 0 };
  if (now - window.start > 60_000) { window.start = now; window.count = 0; }
  if (window.count >= 20) return res.status(429).json({ error: 'Too many AI requests. Please wait a minute and try again.' });
  window.count += 1; requestWindows.set(req.ip, window);

  const { language, request, message, state } = req.body || {};
  const userMessage = typeof message === 'string' ? message : request;
  if (typeof userMessage !== 'string' || userMessage.length > 3000) {
    return res.status(400).json({ error: 'Please keep the request under 3000 characters.' });
  }
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `You are Akshara, a patient writing assistant for older adults in India. The user's chosen interface and spoken language is ${String(language || 'en')}. Reply to them in that language, even when their message is mixed-language. Create letters, emails, WhatsApp messages, or form answers from their actual request. Formal letters, emails, and form answers should be drafted in clear English; WhatsApp messages should use the chosen language. Return one JSON object only with keys intent, output_type, type_reason, recipient, fields, sensitive, missing, next_question, draft. output_type must be letter, email, whatsapp, or form. Never invent names, addresses, dates, account details, promises, or facts. Ask only one short, necessary follow-up question per turn. If the format is unclear, ask which format they prefer. If there is not enough information, keep draft empty and ask a question. Preserve every {{TOKEN}} exactly in fields and draft; tokens represent private values available only on the user's device. State from previous turns: ${JSON.stringify(state || {})}` },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.2,
        max_tokens: 900
      })
    });
    const payload = await response.json();
    if (!response.ok) return res.status(502).json({ error: 'The AI service could not answer. Your saved draft is safe.' });
    const content = payload.choices?.[0]?.message?.content;
    const result = JSON.parse(content || '{}');
    res.json({ result });
  } catch {
    res.status(502).json({ error: 'Could not reach the AI service. Please try the demo flow.' });
  }
});

const dist = path.resolve(__dirname, '../dist');
app.use(express.static(dist));
app.get('/{*path}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
app.listen(port, '0.0.0.0', () => console.log(`Akshara listening on ${port}`));
