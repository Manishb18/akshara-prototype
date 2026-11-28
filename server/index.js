import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 3000);
const provider = process.env.AI_PROVIDER || '';
const apiKey = provider === 'groq' ? process.env.GROQ_API_KEY : '';
const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: '32kb' }));
app.get('/api/status', (_req, res) => res.json({ provider: apiKey ? provider : 'demo' }));

app.post('/api/assistant', async (req, res) => {
  if (!apiKey) return res.status(503).json({ error: 'AI key not set. Demo mode is ready.' });
  if (provider !== 'groq') return res.status(400).json({ error: 'Unsupported AI provider.' });
  const { language, request, state } = req.body || {};
  if (typeof request !== 'string' || request.length > 3000) {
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
          { role: 'system', content: 'Return only JSON with keys intent, output_type, type_reason, recipient, fields, sensitive, missing, next_question, draft. Never invent facts. Ask for missing information. output_type must be letter, email, whatsapp, or form. Use the user language: ' + String(language || 'hi') + '. Any {{TOKEN}} is private data; preserve it exactly, never infer its value. State: ' + JSON.stringify(state || {}) },
          { role: 'user', content: request }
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
