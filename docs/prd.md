# PRD: ProBridge

> **Author:** Solo maintainer (self-approved)  
> **Date:** 2026-03-23  
> **Status:** Approved — **v2 revision** (multi-step interview flow)  
> **Deadline:** Rolling  
> **Volatility:** Fluid

---

## 1. Problem Statement

Knowledge workers need a **single place to shape how they show up online**: a credible profile and **polished professional posts** from rough notes—without spending hours editing.

**v1 gap (observed):** The current single-shot generation produces **generic, repetitive results** because the input context about the user is too thin (name, role, industry, country). Every regeneration feels the same. The model has no way to differentiate one "Tech Product Manager in Indonesia" from another.

**v2 approach:** Before generating any artifact (bio, experience description, or post), the app runs a **multi-step conversational interview** that gathers rich, personal context from the user. More signal in → more distinctive output.

The product is **not** "translate document A into language B." It **turns thoughts into professional LinkedIn content** with a **language mode** chosen by the user: **English**, **Indonesian (professional register)**, or **bilingual** with a **user-set mix slider** (persisted as a percentage split)—each mode changes the **prompt wrapper** so the model follows the right mixing rules (see §7.5).

## 2. Why Now

- **Observed quality problem:** After real usage, single-shot generation with minimal profile fields produces output that is too generic and samey on every regenerate.
- **Low-cost fix:** A multi-step interview loop (max 3 rounds) using a small/fast LLM to evaluate sufficiency is cheap and dramatically improves personalization.
- **Stack alignment:** Vercel + NextAuth + MongoDB is a locked path; the interview loop is additive, not a rewrite.

## 3. Success Criteria

| Criterion                       | Definition                                                                                                                                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ship**                        | App deploys on **Vercel** (production); core flows work without manual server steps.                                                                                                               |
| **Identity**                    | **NextAuth** with **email + password**; user can sign in/out; passwords stored safely (hashed) in **MongoDB**.                                                                                     |
| **Onboarding policy**           | Forced onboarding runs **only on Vercel production** (`VERCEL_ENV === 'production'`).                                                                                                              |
| **Interview → generate**        | Clicking "Generate" on bio, experience, or post opens a **modal interview flow** that collects rich context before producing output. Output quality is noticeably more personal than v1.           |
| **Interview feels lightweight** | Each question modal is simple (open-ended text), max 3 rounds, user can skip/finish early. Should not feel like a form—feels like a quick conversation.                                            |
| **Language modes**              | User picks **English**, **Indonesian**, or **Bilingual**; **Bilingual** uses a **single slider** for the Indonesian/English split targeting **approximate character balance** in the final output. |

## 4. User Personas

1. **Career-focused professional** — Wants profile + copy-paste-ready posts that sound credible and **personal** (not generic).
2. **Indonesia-based professional** — Needs posts that sound **natural in Indonesian workplaces**, including **sensible English loanwords** where Indonesians actually use them daily.
3. **Bilingual poster** — Wants a **controlled mix** of Indonesian and English (percentage-driven) for tone and reach.
4. **Solo builder** — Ships fast; preview lock on non-prod; Vercel production when ready.

## 5. User Stories & Acceptance Criteria

### Existing (unchanged from v1)

1. **As a** new user in **production**, **I want to** be guided through onboarding **so that** profile + language defaults exist before the main app.
   - AC: When `VERCEL_ENV === 'production'`, onboarding gate is **on**.
   - AC: In **non-production**, onboarding gate is **off** unless explicitly overridden for testing.
   - AC: Onboarding collects profile fields as today; includes **language mode** + **bilingual mix slider**.

2. **As a** signed-in user, **I want to** register and sign in with **email and password**.
   - AC: **No OAuth** required—**email + password** only.

3. **As a** signed-in user, **I want to** view and edit my profile.
   - AC: Profile stored in **MongoDB** keyed by user id; requires auth.

4. **As a** mobile user, **I want to** switch compose/preview tabs.
   - AC: Existing tab pattern remains accessible.

5. **As an** operator, **I want** optional dev preview password on staging.
   - AC: Unchanged: `DEV_PREVIEW_*` lock when enabled.

6. **As a** user, **I want** sessions and profile data backed by a real database.
   - AC: **MongoDB** for users + profile documents.

### New — Multi-Step Interview Flow (v2)

7. **As a** user, **when I click "Generate" (bio, experience, or post)**, **I want** the app to ask me a few quick questions first **so that** the output is tailored to me, not generic.
   - AC: A **modal** appears with 1–3 open-ended questions relevant to the generation type (bio/experience/post).
   - AC: User types free-form answers and submits.
   - AC: The app sends the Q&A pairs to a **small/fast LLM** (evaluator) that returns a JSON verdict: `{ "sufficient": boolean, "followUpQuestions": string[] }`.
   - AC: If `sufficient === false` and we haven't hit the **max 3 rounds**, the modal shows the follow-up questions for the next round.
   - AC: If `sufficient === true` OR max rounds reached, the modal closes and the **main generation** runs with all accumulated Q&A context injected into the prompt.
   - AC: User can **skip** the interview at any round (click "Skip & Generate") to immediately trigger generation with whatever context has been collected so far.

8. **As a** user, **I want** the interview questions to be **relevant to what I'm generating** so that the conversation feels purposeful.
   - AC: **Bio** initial questions focus on: professional identity, what makes you different, key achievements or values, career arc.
   - AC: **Experience** initial questions focus on: specific role context, key accomplishments, challenges solved, tools/methods used.
   - AC: **Post** initial questions focus on: the core message/insight, target audience, desired tone, any specific outcome or CTA.

9. **As a** user, **I want** the interview to feel fast and lightweight, not like a long form.
   - AC: Each round shows **1–3 questions max** (not a wall of text).
   - AC: Questions are short, conversational, open-ended (not dropdowns or multi-select).
   - AC: Total interview is **max 3 rounds** (initial + up to 2 follow-ups).
   - AC: Loading state while evaluator LLM processes (should be fast—small model).

## 6. Non-Goals (Out of Scope)

- Native mobile apps.
- Social graph, DMs, in-feed networking.
- **Document translation** (long doc in → long doc out) — **out**. Only **thoughts → professional LinkedIn content** with language **mode** rules.
- OAuth (Google, GitHub, etc.) for v1.
- Analytics products, funnels, or **numeric success metrics**.
- SOC 2 / formal compliance programs.
- Separate marketing site.
- Persisting interview Q&A history across sessions (interview context is ephemeral per generation).

## 7. Technical Context

### 7.1 Stack & Constraints

| Layer     | Choice                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Framework | Next.js 15 (App Router), React 19                                                                                |
| Host      | **Vercel**                                                                                                       |
| Database  | **MongoDB** (e.g. Atlas); user + profile collections                                                             |
| Auth      | **Auth.js (NextAuth v5)** — **email + password** (Credentials); **MongoDB** for user records / adapter as needed |
| Styling   | Tailwind CSS 4, Motion, Lucide + Material Symbols                                                                |
| AI        | Gemini via `GEMINI_API_KEY` (server-only) — route handler or server action                                       |
| Typecheck | `tsc --noEmit`                                                                                                   |

**Onboarding gate rule:** `ONBOARDING_ENABLED` (or equivalent) **derived from** `process.env.VERCEL_ENV === 'production'`. Document edge case: `vercel dev` may not set `VERCEL_ENV` like production—treat local as off by default.

**Constraints:** Agent workflows: no eslint/build unless requested.

### 7.2 Codebase Health

| Area       | Notes                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| Routes     | `/profile`, `/dashboard`, `/onboarding`; `/` → `/profile`.                             |
| State      | **MongoDB + NextAuth** (migrated from localStorage in v1 sprint).                      |
| Onboarding | Env-based production-only gate.                                                        |
| Dashboard  | Post generation calls `/api/generate`; bio generation calls `/api/generate-bio`.       |
| Dev lock   | Ready for non-prod gating.                                                             |
| Modals     | One existing modal: `AddExperienceModal`. No shared dialog primitive (custom overlay). |

### 7.3 Architecture Overview

```mermaid
flowchart LR
  subgraph vercel [Vercel]
    Next[Next.js App]
    NA[Auth.js]
    M[(MongoDB)]
    EvalAPI[Interview Evaluator API]
    GenAPI[Generation API]
  end
  subgraph external [External]
    GeminiSmall[Gemini Flash — evaluator]
    GeminiFull[Gemini — generator]
  end
  User[Browser] --> Next
  Next --> NA
  NA --> M
  Next --> M
  Next --> EvalAPI
  EvalAPI --> GeminiSmall
  Next --> GenAPI
  GenAPI --> GeminiFull
```

### 7.4 Integration Points

| Integration | Notes                                                                                                 |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| Vercel      | Hosting; env for `MONGODB_URI`, `AUTH_SECRET`, Gemini, preview lock; `VERCEL_ENV` auto.               |
| MongoDB     | **Source of truth** for users, profile, language preferences; connection string in Vercel env.        |
| Auth.js     | Email/password; hash passwords with bcrypt (or NextAuth-supported hasher); no OAuth secrets for v1.   |
| Gemini      | Server-side only; two usage patterns: **evaluator** (small/flash model) + **generator** (full model). |

### 7.5 Language modes & prompt wrapper (product rules)

These rules **must** be reflected in the system / developer prompt (wrapper), not only in UI labels.

| Mode           | Behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **English**    | Output a professional English post (LinkedIn-style). Clear, concise; industry-appropriate English.                                                                                                                                                                                                                                                                                                                                                                                                |
| **Indonesian** | Output primarily **Bahasa Indonesia** in a **natural Indonesian professional** register. **Do not** force fully "pure" Indonesian if that sounds unnatural in real workplaces: **use English words/phrases where Indonesian professionals commonly use them in daily practice** (e.g. loanwords and workplace English that appear in meetings, email, and LinkedIn ID)—so the tone stays **credible and familiar**, not stiff or artificially translated.                                         |
| **Bilingual**  | Mix **Indonesian and English** so that, **approximately**, the **character count** of each language in the final post matches the user's **slider-set split** (e.g. 70% Indonesian / 30% English means ~70% of characters in Indonesian, ~30% in English—**approximate**, not exact). The model should **aim for that character balance** while keeping the post readable and professional. Use English for terms that read more natural in mixed ID professional contexts when it helps clarity. |

**Bilingual controls:** UI uses a **single range slider** (Indonesian % ↔ English %; the complement is implied so the pair **always sums to 100**). Persist `languageMode: 'bilingual'` + both percentages (`idPercent`, `enPercent`) as today. The prompt wrapper must **state the target character balance explicitly** (approximate) so generation stays consistent.

**Indonesian sub-rule (non-negotiable for product):** When mode is **Indonesian**, the model should still **avoid** sounding like a full formal textbook where a short English term is what readers expect; prefer **natural code-switching** that matches **Indonesian professional environments** (English for globally standard terms when it reads more natural than a rare Indonesian equivalent).

### 7.6 Multi-Step Interview Flow (new in v2)

This section defines the **interview → evaluate → generate** pipeline that replaces the old single-shot generation.

#### 7.6.1 Flow Overview

```
User clicks "Generate"
  → Modal opens with initial questions (defined per generation type)
  → User answers (free-form text)
  → POST /api/interview/evaluate
      body: { type, round, questions, answers, profileContext }
      → Small LLM evaluates sufficiency
      → Returns JSON: { sufficient: boolean, followUpQuestions: string[] }
  → If !sufficient && round < 3:
      Modal shows followUpQuestions → user answers → loop
  → If sufficient || round >= 3:
      Modal closes
      → POST /api/generate-bio (or /api/generate, /api/generate-experience)
         with all accumulated Q&A injected into prompt context
      → Display result
```

#### 7.6.2 Interview Evaluator API

**Endpoint:** `POST /api/interview/evaluate`

**Request body:**

```json
{
  "type": "bio" | "experience" | "post",
  "round": 1,
  "questionsAndAnswers": [
    { "question": "What makes you different from others in your role?", "answer": "I focus on..." }
  ],
  "profileContext": {
    "fullName": "...",
    "currentRole": "...",
    "industry": "...",
    "country": "..."
  }
}
```

**Response (JSON — enforced via structured output / JSON mode):**

```json
{
  "sufficient": false,
  "followUpQuestions": [
    "Can you share a specific achievement or project you're most proud of?",
    "What's one thing your colleagues would say sets you apart?"
  ]
}
```

**Evaluator prompt rules:**

- The evaluator uses a **small/fast model** (e.g. `gemini-2.0-flash-lite` or equivalent) for speed and cost.
- The evaluator does **not** generate the final content — it only decides if there's enough context and suggests follow-ups.
- Follow-up questions should be **specific and targeted** based on gaps in the answers (not generic repeats).
- Max **3 follow-up questions** per round.
- The evaluator should be **generous** — if the user has given substantive answers, mark as sufficient. Don't over-interview.
- **Bio-specific:** The generator aims for a **short LinkedIn-style About** (typically **one paragraph**, ~120–450 characters). The evaluator applies a **differentiability test**: if another person with the same job title could paste the same answers without lying, require follow-ups. `sufficient: true` only when answers include at least one **non-interchangeable** signal (named domain/audience, tool or method, concrete outcome or story, scope, or personal “why”). After **round 2**, `sufficient: true` if cumulative Q&A passes that bar; otherwise one more follow-up round.

#### 7.6.3 Initial Questions (per generation type)

**Bio generation:**

1. "What do you do day-to-day in your role, and what part excites you most?"
2. "What's one achievement or project you'd want someone reading your profile to know about?"
3. "How would a close colleague describe your working style or strengths?"

**Experience generation:**

1. "What was your main responsibility in this role?"
2. "What's the most impactful thing you accomplished here?"
3. "What tools, methods, or skills did you use or develop?"

**Post generation:**

1. "What's the main insight or message you want to share?"
2. "Who are you writing this for — what audience should care?"

_(These are defaults. The evaluator LLM may generate different/better follow-ups based on context.)_

#### 7.6.4 Prompt Injection of Interview Context

After the interview completes, the accumulated Q&A pairs are injected into the generation prompt as an additional context block:

```
Interview context (use this to personalize the output):
---
Q: What do you do day-to-day in your role?
A: I lead a cross-functional team of 8 engineers building internal developer tools...

Q: What's one achievement you'd want someone to know about?
A: We reduced deployment time from 45 minutes to under 3 minutes by building a custom CI pipeline...

Q: [follow-up] Can you describe the team culture you foster?
A: I prioritize psychological safety — we do blameless postmortems and I encourage...
---
```

This block is appended to the existing prompt builders (`buildBioPrompt`, `buildPostPrompt`, future `buildExperiencePrompt`) **before** the generation call.

#### 7.6.5 UI/UX Spec

- **Modal:** Full-screen on mobile, centered overlay on desktop. Uses the same custom modal pattern as `AddExperienceModal` (no new dependency).
- **Progress indicator:** Show current round (e.g. "Step 1 of 3") and a subtle progress bar.
- **Each question:** Rendered as a label + textarea (auto-growing, placeholder with example answer).
- **Actions per round:**
  - **"Continue"** — submit answers, trigger evaluation.
  - **"Skip & Generate"** — skip remaining rounds, generate with whatever context exists.
- **Loading state:** While evaluator processes, show a brief "Analyzing your answers..." spinner (should be <2s with flash model).
- **Final state:** Modal closes, generation proceeds with full context. Existing loading/preview UX takes over.

## 8. Security & Privacy

- **Secrets:** `MONGODB_URI`, `GEMINI_API_KEY`, `AUTH_SECRET`, `DEV_PREVIEW_SECRET` — **Vercel env only** for deployed apps.
- **Passwords:** Never store plaintext; use established hashing (bcrypt/argon2 per stack choice).
- **Sessions:** HttpOnly cookies via Auth.js defaults where applicable.
- **Interview data:** Ephemeral — Q&A pairs are held in client state during the interview flow and sent to the generation API. **Not persisted** to the database (no PII retention beyond what's already in the profile).

## 9. Phased Rollout

### Phase A — Foundation (completed)

- **Scope:** MongoDB + NextAuth (email/password); production-only onboarding gate; Gemini generation with §7.5 prompt wrapper; language UI; migrate off localStorage.
- **Status:** ✅ Shipped.

### Phase B — Multi-Step Interview Flow (current)

- **Scope:** Interview evaluator API; interview modal component; wire interview into bio, experience, and post generation flows; update prompt builders to accept interview context.
- **User stories:** #7, #8, #9.
- **Acceptance:** Generating a bio after completing the interview produces noticeably more personal/varied output compared to the old single-shot flow.
- **Estimated effort:** ~1–2 days (solo).

_Defer:_ Persisting interview history, interview analytics, A/B testing interview vs. direct generation.

## 10. Risks & Mitigations

| Risk                                            | Likelihood | Impact | Mitigation                                                                                                                                |
| ----------------------------------------------- | ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Interview feels tedious / users skip every time | Medium     | High   | Keep questions short and conversational; max 3 rounds; prominent "Skip & Generate" escape hatch; evaluator is generous about sufficiency. |
| Evaluator LLM returns malformed JSON            | Medium     | Medium | Use Gemini JSON mode / structured output; fallback: treat as `sufficient: true` and proceed to generation.                                |
| Extra latency from evaluator round-trip         | Low        | Medium | Use smallest/fastest model for evaluator; each round should be <2s. Total added time: 2–6s across all rounds (user is typing in between). |
| Follow-up questions are repetitive/unhelpful    | Medium     | Medium | Evaluator prompt includes instruction to avoid repeating prior questions; inject prior Q&A into evaluator context.                        |
| `VERCEL_ENV` confusion                          | Medium     | Medium | Document prod vs preview; test production URL once.                                                                                       |
| Bilingual % feels arbitrary to the model        | Medium     | Medium | Prompt: "approximate **character** balance"; allow user to regenerate.                                                                    |
| LLM ignores Indonesian code-mix rule            | Medium     | Medium | Strong system prompt + one-shot example in wrapper; iterate on copy.                                                                      |

## 11. Open Questions

1. **Should interview Q&A be persisted per user?** Currently scoped as ephemeral. Could be useful for "remember my context" across sessions — deferred to a future iteration.
2. **Should the evaluator model be configurable separately?** Currently hardcoded to flash/lite variant. May want `GEMINI_EVALUATOR_MODEL` env var.

---

_PRD v2 — multi-step interview flow revision. Changes via explicit edit to this file._
