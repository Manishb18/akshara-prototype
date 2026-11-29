# Akshara (prototype)

Akshara helps older adults turn a spoken need into a letter, email, or WhatsApp message. The mobile-first prototype supports Hindi, Telugu, Tamil, and English, browser voice input with a typing fallback, editable drafts, saved requests, and print/copy/share actions.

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

## Environment variables

The app runs in demo mode without a `.env` file or API key. Copy `.env.example` to `.env` only if you want to configure the optional Groq assistant.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port used by the app server. Docker Compose exposes the app on port `3000`. |
| `AI_PROVIDER` | unset (demo mode) | Set to `groq` to enable the Groq assistant. |
| `GROQ_API_KEY` | unset | Groq API key; required when `AI_PROVIDER=groq`. Keep it private and configure it on the server. |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Model used for Groq requests. |

## Optional AI

To enable the interactive Groq assistant, set `AI_PROVIDER=groq` and your `GROQ_API_KEY` in `.env`, then restart the app. The key stays on the server. With the key configured, the home screen accepts an open spoken or typed request; the assistant infers whether a letter, email, or WhatsApp message fits, asks for missing details, and creates a specific draft. The language selected in the app controls assistant replies and the complete output. Mixed-language input is accepted, but the selected language remains the response language.

The browser masks detected account and identity numbers, email addresses, and explicitly labeled private fields before an AI request; sensitive field values are kept in the encrypted local session store and restored on the device for review and final actions. Never enter OTPs, PINs, CVVs, or passwords. Without an AI key, the home screen clearly switches to demo mode and offers three guided samples: a pension letter (asks for the PPO number and your name), a birthday WhatsApp message (asks for the recipient's name), and an electricity bill complaint email (asks for the bill number and your name). You can also just speak or type a pension, birthday, or electricity bill request and the matching sample starts. Numbers and names are read back for confirmation before they enter the draft. These flows use local templates and do not provide general AI intent detection. This is a hackathon prototype, not a complete security or privacy product.

The configured default model is `openai/gpt-oss-120b`; change `GROQ_MODEL` to another model available to your Groq account. Model availability and pricing can change.

## Demo checklist

1. Hindi: pension not received for two months; enter PPO number; review and print the letter.
2. Telugu: make a birthday WhatsApp message; edit, copy, and open WhatsApp.
3. Hinglish/English: electricity bill complaint email; enter a bill number; review and open an email draft.

Voice input uses the selected language locale through the browser's Web Speech API, stays open while the user speaks, and can be ended with the on-screen button; after speech starts, silence is the fallback. Speech recognition and spoken prompts depend on the browser and device language support. Typing and on-screen prompts remain available as fallbacks. Akshara does not currently use a dedicated hosted speech-to-text model; Wispr Flow is not integrated.

## Submission checklist

- [ ] Push this code to the public GitHub repository.
- [ ] Have a friend start it using `docker compose up --build`.
- [ ] Record a public or unlisted YouTube demo video (3 minutes maximum).
- [ ] Export the pitch deck to PDF with problem/solution, users/market, dependencies/costs, and launch plan.
- [ ] A hosted live link is optional.
