# Akshara Reliable Conversation Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Make Akshara reliably turn the user's actual request into an editable, usable output in the selected language while preserving context, privacy, and work through errors and reopening.

**Architecture:** Add a small conversation-flow module that owns session transitions and derives stages from validated state. Keep Groq server-side, strengthen its structured response contract and prompt with selected-language and conversation context, then route both AI and local-demo events through the same flow rules in the existing React app.

**Tech Stack:** React 19, Vite, Express 5, Node 22 fetch, browser Web Speech API, IndexedDB AES-GCM vault, Groq Chat Completions API.

**Spec:** `docs/superpowers/specs/2026-11-28-reliable-akshara-flow-design.md`

## Global Constraints

- The Groq key stays on the server and never appears in browser code, logs, design docs, or responses.
- All assistant messages, questions, explanations, speech, and generated output use the selected language; preserve user-provided names, numbers, and facts.
- Sensitive values are represented by stable placeholders in model requests and restored locally only.
- The current product, four languages, stack, and broad visual interface remain in place.
- AI output must be based on the actual request and accumulated answers; fixed sample content is limited to offline demos.
- Never invent names, dates, addresses, account details, promises, or other facts.

## Review Focus

- AI returns a partial draft and a required question together: keep detail collection active and do not lose the partial context.
- User mixes languages or selects a non-English UI language: keep assistant turns and generated output in the selected language while preserving supplied facts.
- User corrects a spoken sensitive number: update only that local field, reconfirm it, and keep the real value out of the AI request.
- Provider timeout or malformed JSON during a later turn: preserve the previous request/draft and expose a retry.
- User reopens an incomplete or expired session: resume at the next unresolved field without marking the task complete.

---

### Task 1: Define shared conversation transitions

**Files:**
- Create: `src/flow.js`
- Modify: `src/assistant.js`
- Modify: `src/App.jsx`

**Interfaces:**
- Produces `createSession({ text, language, now, id, initial })`, `applyAnswer(session, value)`, `skipCurrentField(session)`, `deriveStage(session)`, and `nextUnansweredField(session)`.
- A session retains `id`, timestamps, `lang`, `request`, `transcript`, `intent`, `type`, `recipient`, `type_reason`, `fields`, `answers`, `missing`, `question`, `draft`, and `stage`.
- Stage values are `confirm`, `questions`, `draft`, and `finish`. `deriveStage` uses unresolved required fields and explicit user deferrals, never a model-supplied stage.

- [x] **Step 1: Implement stage and field helpers** in `src/flow.js`; make `nextUnansweredField` return the first required unanswered field and make `deriveStage` keep such sessions in `questions`.
- [x] **Step 2: Implement shared answer and skip transitions**; a non-empty answer updates only the current field and associated answer, while skip records a placeholder/deferral and derives the next stage.
- [x] **Step 3: Route local session creation and demo transitions through the shared helpers** in `src/assistant.js` and `src/App.jsx`; retain scenario samples solely for offline demo chips.
- [x] **Step 4: Review the transition paths** for answer, skip, user format override, back, reopen, and expired field recovery against the design acceptance criteria.

### Task 2: Enforce the AI turn contract and selected language

**Files:**
- Modify: `server/index.js`
- Modify: `src/App.jsx`

**Interfaces:**
- `POST /api/assistant` accepts `{ language, message, state }` and returns `{ result }` only when `result` has valid types for `intent`, `output_type`, `type_reason`, `recipient`, `fields`, `sensitive`, `missing`, `next_question`, and `draft`.
- Server prompt treats the selected language as the language for all conversational text and every output type, supplies the accumulated request/transcript/state, asks only for genuinely missing details, preserves factual context and private tokens, and returns one JSON object.
- Client maps a validated AI result into session data, then uses `deriveStage`; a partial draft does not bypass unanswered required fields.

- [x] **Step 1: Add server-side request and result validation** with allowed language and output type values, bounded text/state sizes, validated field arrays/maps, and clear 400/502 responses.
- [x] **Step 2: Add an upstream timeout** and keep upstream response bodies and provider details out of client errors and logs.
- [x] **Step 3: Revise the system prompt** to require the chosen language for every reply and draft, grounded dynamic answers, preservation of user facts/tokens, and one necessary follow-up at a time.
- [x] **Step 4: Validate responses client-side** and apply only valid fields; derive the next stage from current missing fields, required fields, and explicit deferrals.
- [x] **Step 5: Review language and context data flow** from UI selection, through server request, into question, draft, and speech synthesis.

### Task 3: Unify answer capture and failure recovery

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/flow.js`
- Modify: `src/finish.css`

**Interfaces:**
- `submitAnswer(value, source)` handles typed and voice answers with the same validation, sensitive-value tokenization, local persistence, and transition behavior.
- `sendAssistantTurn(message, session, { retry })` preserves the existing session until a valid result arrives and exposes recoverable status for retry.

- [x] **Step 1: Route speech and typed answers through `submitAnswer`**; clear inputs only after a handled answer, ignore duplicate submit while busy, and preserve the current field on invalid input.
- [x] **Step 2: Add readback/correction for critical fields** in the selected language; correction reopens only the active field and keeps the actual value local.
- [x] **Step 3: Preserve requests and drafts on all AI errors**; show a retry action tied to the previous turn, do not replace arbitrary requests with a generic sample draft, and retain local demo use when AI is unconfigured.
- [x] **Step 4: Resume sessions at the correct stage** using the shared stage derivation; expired fields are prompted one at a time.
- [x] **Step 5: Review duplicate-click, empty answer, skip, retry, back navigation, and mid-flow reopen paths** for state loss.

### Task 4: Preserve the selected output through completion

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/assistant.js`
- Modify: `README.md`

**Interfaces:**
- `materializeDraft(draft, fields)` restores local placeholder values only for display/actions and preserves unresolved placeholder labels.
- Final actions read the current edited `active.draft` and `active.type`; print is used for letters/forms, mail compose for email, and WhatsApp compose for WhatsApp.

- [x] **Step 1: Ensure every output and edit action uses the current saved draft** and the selected output type.
- [x] **Step 2: Build email compose data from the draft's subject and body** and keep recipient fields separate when available; never put a recipient name in the subject field.
- [x] **Step 3: Reopen and finish complete sessions at draft review and incomplete sessions at the next required field.**
- [x] **Step 4: Update README instructions** to describe the configured Groq path, selected-language output behavior, dynamic request handling, privacy behavior, and offline demo fallback without showing the secret value.
- [x] **Step 5: Run `npm run build`** to confirm the production bundle compiles; do not add or run test suites unless the user asks for verification.

## Execution Handoff

The user has authorized direct implementation in this session. Execute these tasks natively in order, keeping visual redesign out of scope.
