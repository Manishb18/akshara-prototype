# Akshara reliable conversation flow design

## Intent

Make Akshara reliably carry an older adult from a spoken or typed need to a correct, editable letter, email, WhatsApp message, or form answer, then to the appropriate copy, print, or compose action. The current mobile web product and language choices stay in place. The user has prioritized workflow and interaction quality over visual redesign.

## Goals

- Use one explicit conversation flow for AI assisted requests and built in demo flows.
- Accept Hindi, Telugu, Tamil, English, mixed language, typed input, and browser voice input through the same state transitions.
- Use the user's selected language for all assistant speech and text, questions, explanations, and generated output. Preserve names, numbers, and other user-provided facts as given.
- Generate AI replies and drafts from the current request and conversation state. Ask only for facts that are genuinely missing; use fixed examples only in offline demo mode.
- Confirm or let the user change the output format, ask one necessary follow up at a time, support corrections, and create a draft only when required information is collected or deliberately deferred.
- Validate AI responses before changing the user's session. Keep the current session and request available if the service fails, with a clear retry or local continuation path.
- Keep the Groq key on the server. Keep number and identity values on device by using stable placeholders in model requests and restoring values locally for draft display and actions.
- Resume saved and expired sessions at the step the user needs, without losing work.
- Make the final action match the selected format and preserve the edited draft.

## Non-goals

- Redesigning the visual interface or replacing React, Express, IndexedDB, Web Speech, or Groq.
- Sending messages, emails, or official forms automatically; the user remains in control of the final action.
- Adding new languages or claiming production-grade privacy/security certification.

## Constraints

- The existing `.env` configures the Groq provider. Its secret must not be put in browser code, logs, design docs, or responses.
- Local saved sessions use the existing encrypted IndexedDB vault. Sensitive values must be masked before any model request.
- Speech availability and voices depend on the browser/device; typing remains a complete fallback.
- Keep changes within the existing product and avoid a visual redesign in this pass.

## Approaches considered

1. **Patch the current screen handlers.** Small changes to individual branches are quick, but stage decisions remain distributed between React handlers and model output, making future paths fragile.
2. **Use an explicit shared state machine with validated AI turns (selected).** Keep the current providers and UI, centralize transitions for intake, format confirmation, missing details, draft review, and completion, and let both AI and local demos supply validated data to that flow. This is a broader but bounded change that addresses the underlying source of skipped questions, inconsistent voice/typing behavior, and unsafe error fallback.
3. **Replace the AI provider or app architecture.** This adds migration risk and does not solve the conversation-state problems, so it is outside this work.

## Proposed behavior

### Conversation state

Represent the request as a session with a stable stage, request/transcript, format, recipient, field values, missing fields, current question, draft, and error/retry status. Centralize transitions so UI events and AI results cannot directly skip required steps.

1. Intake creates a session from the original request. The assistant responds in the selected language, infers one format from the purpose and recipient, and explains why; the user can accept or choose another.
2. Detail collection asks only for missing information, one field at a time. Typed and voice answers call the same handler. A user can skip a field, leaving an explicit placeholder, or correct the current field without disturbing other values.
3. Critical values are confirmed in the user's chosen language before use. Their real values stay local; requests send stable tokens instead. When the user corrects a value, only that field is reopened and confirmed again.
4. Draft review starts only when required details are answered or intentionally deferred. The draft is written in the selected language, including formal letters and forms. The model must not invent names, dates, addresses, numbers, or commitments, and must use the actual request and prior answers rather than a repeated sample template. The user can edit the draft, request a revision, copy it, or continue.
5. Completion presents the action for the selected format: print for letters/forms, a prefilled email compose action for email, and a WhatsApp compose link for WhatsApp. The app does not claim that a message was sent.

### AI contract and recovery

- Validate response shape and allowed format, fields, and stage data on the server and client. Reject malformed or contradictory responses without overwriting the current session.
- Derive the next stage from validated missing fields and the current user-approved format, rather than trusting a model-supplied stage. If the model requests a required detail, keep the user in detail collection even if it also returns a partial draft.
- Apply conservative request limits and a bounded upstream timeout. Return a readable service error without the provider's secret-bearing response body.
- Preserve the user's input and active draft on network, rate, provider, or parse errors. Offer a visible retry. Local demo flows remain available when AI is not configured; do not silently replace an arbitrary AI request with a misleading generic draft.

### Saved sessions

- Save transitions through the existing local encrypted vault.
- Reopen incomplete sessions at the next unanswered question, complete sessions at review, and expired sessions at the first private placeholder to be re-entered.
- Preserve the existing 30-day private-value expiry behavior and deletion controls.

## Builder decisions

- Keep the existing React/Express/Vite/Docker setup and Groq-compatible API.
- Reuse the current local demo scenarios as deterministic offline fixtures, but route their state changes through the same transition rules.
- Retain the existing four languages, browser speech, and editable draft UI. Add only controls or messages required for reliable correction, retry, and continuation.
- Do not add dependencies unless the implementation demonstrates a concrete need.

## Acceptance criteria

- A request that has missing required details always asks for one of them before moving to a completed draft; a partial model draft cannot bypass that question.
- AI and local demo flows both handle format selection, follow-up answers, skip, correction, edit, save, reopen, and final action without losing session state.
- Voice and typed answers follow identical validation, tokenization, correction, and save logic.
- Private values do not appear in the model request; placeholders are restored only for local display/use.
- Malformed AI output, network/provider failures, and rate limits do not discard user input or replace a valid draft. The user can retry.
- Reopened sessions return to the correct unfinished step; expired sensitive fields are asked for again.
- Print, email compose, WhatsApp compose, and copy use the current edited draft and the selected output type.
- The existing mobile interface and language selection remain intact; this pass makes no broad visual redesign.
- With Hindi, Telugu, Tamil, or English selected, all assistant replies and final draft content use that language; named entities and user-supplied facts remain accurate.
- For different non-demo requests, the AI response reflects the distinct request and context rather than repeating a static sample.
