# Akshara prototype

Akshara helps older adults turn a spoken need into a letter, email, WhatsApp message, or form answer. The mobile-first prototype includes Hindi, Telugu, Tamil, and English UI, browser voice input with a typing fallback, editable drafts, saved requests, and print/copy/share actions.

## Run it

Docker is the submission path:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The app starts without `.env` or secret keys and includes built-in pension, birthday, and electricity complaint demo flows.

For local development, use Node 22 or later:

```sh
npm install
npm run dev
```

## Optional AI

The demo flows work without an AI provider. To enable the interactive Groq assistant, copy `.env.example` to `.env`, add a Groq API key, then restart the app. With the key configured, Groq classifies requests, asks follow-up questions, and drafts the response. Without a key, the app uses its language-aware local sample and rule-based flows. The key stays on the server. The browser masks number-like answers and known identity-number patterns before a request is sent; do not enter OTPs, PINs, CVVs, or passwords. This is a hackathon prototype, not a complete security or privacy product.

The configured default model is `openai/gpt-oss-20b`; change `GROQ_MODEL` to another model available to your Groq account. Model availability and pricing can change.

## Demo checklist

1. Hindi: pension not received for two months; enter PPO number; review and print the letter.
2. Telugu: make a birthday WhatsApp message; edit, copy, and open WhatsApp.
3. Hinglish/English: electricity bill complaint email; enter a bill number; review and open an email draft.

Use the sample chips for reliable demos even if speech recognition is unavailable. Browser speech support and voice availability depend on the browser and device.

## Submission checklist

- [ ] Push this code to the public GitHub repository.
- [ ] Have a friend start it using `docker compose up --build`.
- [ ] Record a public or unlisted YouTube demo video (3 minutes maximum).
- [ ] Export the pitch deck to PDF with problem/solution, users/market, dependencies/costs, and launch plan.
- [ ] A hosted live link is optional.
