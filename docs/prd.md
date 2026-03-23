# PRD: ProBridge

> **Author:** Solo maintainer (self-approved)  
> **Date:** 2026-03-23  
> **Status:** Approved  
> **Deadline:** 2026-03-25 (~48 hours from lock)  
> **Volatility:** Fluid (short sprint; details may bend, scope is fixed)

---

## 1. Problem Statement

Knowledge workers need a **single place to shape how they show up online**: a credible profile and **polished professional posts** from rough notes—without spending hours editing. The product is **not** “translate document A into language B.” It **turns thoughts into a professional post** with a **language mode** chosen by the user: **English**, **Indonesian (professional register)**, or **bilingual** with a **user-set mix slider** (persisted as a percentage split)—each mode changes the **prompt wrapper** so the model follows the right mixing rules (see §7.5).

## 2. Why Now

- **Ship window:** Hard deadline **~48 hours**—scope must stay ruthlessly small: Auth.js, one AI path, profile + translator, env-gated onboarding.
- **Expectations:** Stubbed “generate” must be replaced with a real server-side model call before the app is credible.
- **Stack alignment:** Vercel + NextAuth + MongoDB is a locked path; avoids thrash during the sprint.

## 3. Success Criteria

**No numeric targets or analytics KPIs for this release.** Success is defined qualitatively:

| Criterion             | Definition                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Ship**              | App deploys on **Vercel** (production); core flows work without manual server steps.                                                                                                                                                                                                                                                                   |
| **Identity**          | **NextAuth** with **email + password**; user can sign in/out; passwords stored safely (hashed) in **MongoDB**.                                                                                                                                                                                                                                         |
| **Onboarding policy** | Forced onboarding runs **only on Vercel production** (`VERCEL_ENV === 'production'`). Local and preview deploys skip the gate unless you intentionally match that flag.                                                                                                                                                                                |
| **Thought → post**    | User enters rough text; server returns a **professional post** following the selected **language mode** and prompt rules (§7.5).                                                                                                                                                                                                                       |
| **Language modes**    | User picks **English**, **Indonesian**, or **Bilingual**; **Bilingual** uses a **single slider** for the Indonesian/English split (other side is implied so totals stay 100%) targeting **approximate character balance** in the final post; values are injected into the prompt. Modes configurable in **onboarding** and on the **Translator** page. |

## 4. User Personas

1. **Career-focused professional** — Wants profile + copy-paste-ready posts that sound credible.
2. **Indonesia-based professional** — Needs posts that sound **natural in Indonesian workplaces**, including **sensible English loanwords** where Indonesians actually use them daily (strategy, alignment, deadline, meeting, etc.)—**not** stiff, fully formal Indonesian for every term.
3. **Bilingual poster** — Wants a **controlled mix** of Indonesian and English (percentage-driven) for tone and reach.
4. **Solo builder** — Ships fast; preview lock on non-prod; Vercel production when ready.

## 5. User Stories & Acceptance Criteria

1. **As a** new user in **production**, **I want to** be guided through onboarding **so that** profile + language defaults exist before the main app.
   - AC: When `VERCEL_ENV === 'production'`, onboarding gate is **on**.
   - AC: In **non-production**, onboarding gate is **off** unless explicitly overridden for testing.
   - AC: Onboarding collects profile fields as today; includes **language mode**: English | Indonesian | Bilingual, and **if Bilingual**, a **slider** for the mix (Indonesian vs English %, implied pair sums to 100—persisted; see §7.5).

2. **As a** signed-in user, **I want to** register and sign in with **email and password** **so that** my account is simple and portable.
   - AC: **No OAuth** required for v1—**email + password** only (Credentials flow or equivalent with NextAuth).
   - AC: Validation errors for weak password / duplicate email as implemented.

3. **As a** signed-in user, **I want to** view and edit my profile **so that** my identity data is consistent.
   - AC: Profile stored in **MongoDB** keyed by user id; requires auth.

4. **As a** user, **I want to** compose rough notes and generate a **professional post** **so that** I can copy or publish with minimal editing.
   - AC: Translator page includes **language mode** + **bilingual mix slider** (when Bilingual), overriding or syncing with saved preferences.
   - AC: Server sends draft + profile context + **language mode** + **bilingual percentages** (if applicable) to the LLM via a **prompt wrapper** per §7.5; model aims for **approximate character balance** per those percentages.
   - AC: Loading and error states; no reliance on `setTimeout`-only fake generation in production.

5. **As a** mobile user, **I want to** switch compose/preview tabs **so that** the Translator is usable on small screens.
   - AC: Existing tab pattern remains accessible.

6. **As an** operator, **I want** optional dev preview password on staging **so that** WIP is not public.
   - AC: Unchanged: `DEV_PREVIEW_*` lock when enabled.

7. **As a** user, **I want** sessions and profile data backed by a real database **so that** I’m not stuck on anonymous `localStorage`.
   - AC: **MongoDB** for users + profile documents; NextAuth session strategy compatible with chosen adapter (e.g. `@auth/mongodb-adapter` + Credentials, or JWT + user lookup—implementation detail).

## 6. Non-Goals (Out of Scope)

- Native mobile apps.
- Social graph, DMs, in-feed networking.
- **Document translation** (long doc in → long doc out) — **out**. Only **thoughts → single professional post** with language **mode** rules.
- OAuth (Google, GitHub, etc.) for v1.
- Analytics products, funnels, or **numeric success metrics** for v1.
- SOC 2 / formal compliance programs.
- Separate marketing site.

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

### 7.2 Codebase Health (pre-sprint snapshot)

| Area       | Notes                                                                         |
| ---------- | ----------------------------------------------------------------------------- |
| Routes     | `/profile`, `/dashboard`, `/onboarding`; `/` → `/profile`.                    |
| State      | Currently **`localStorage`** — replace with **MongoDB + NextAuth** in sprint. |
| Onboarding | `ONBOARDING_ENABLED = false` today → **env-based production-only**.           |
| Dashboard  | Generate is **stub** — **must** call real API in scope.                       |
| Dev lock   | Ready for non-prod gating.                                                    |

### 7.3 Architecture Overview

```mermaid
flowchart LR
  subgraph vercel [Vercel]
    Next[Next.js App]
    NA[Auth.js]
    M[(MongoDB)]
    API[LLM API Route]
  end
  subgraph external [External]
    Gemini[Gemini API]
  end
  User[Browser] --> Next
  Next --> NA
  NA --> M
  Next --> M
  Next --> API
  API --> Gemini
```

### 7.4 Integration Points

| Integration | Notes                                                                                               |
| ----------- | --------------------------------------------------------------------------------------------------- |
| Vercel      | Hosting; env for `MONGODB_URI`, `AUTH_SECRET`, Gemini, preview lock; `VERCEL_ENV` auto.             |
| MongoDB     | **Source of truth** for users, profile, language preferences; connection string in Vercel env.      |
| Auth.js     | Email/password; hash passwords with bcrypt (or NextAuth-supported hasher); no OAuth secrets for v1. |
| Gemini      | Server-side only; prompt built from §7.5.                                                           |

### 7.5 Language modes & prompt wrapper (product rules)

These rules **must** be reflected in the system / developer prompt (wrapper), not only in UI labels.

| Mode           | Behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **English**    | Output a professional English post (LinkedIn-style). Clear, concise; industry-appropriate English.                                                                                                                                                                                                                                                                                                                                                                                                |
| **Indonesian** | Output primarily **Bahasa Indonesia** in a **natural Indonesian professional** register. **Do not** force fully “pure” Indonesian if that sounds unnatural in real workplaces: **use English words/phrases where Indonesian professionals commonly use them in daily practice** (e.g. loanwords and workplace English that appear in meetings, email, and LinkedIn ID)—so the tone stays **credible and familiar**, not stiff or artificially translated.                                         |
| **Bilingual**  | Mix **Indonesian and English** so that, **approximately**, the **character count** of each language in the final post matches the user’s **slider-set split** (e.g. 70% Indonesian / 30% English means ~70% of characters in Indonesian, ~30% in English—**approximate**, not exact). The model should **aim for that character balance** while keeping the post readable and professional. Use English for terms that read more natural in mixed ID professional contexts when it helps clarity. |

**Bilingual controls:** UI uses a **single range slider** (Indonesian % ↔ English %; the complement is implied so the pair **always sums to 100**). Persist `languageMode: 'bilingual'` + both percentages (`idPercent`, `enPercent`) as today. The prompt wrapper must **state the target character balance explicitly** (approximate) so generation stays consistent.

**Indonesian sub-rule (non-negotiable for product):** When mode is **Indonesian**, the model should still **avoid** sounding like a full formal textbook where a short English term is what readers expect; prefer **natural code-switching** that matches **Indonesian professional environments** (English for globally standard terms when it reads more natural than a rare Indonesian equivalent).

## 8. Security & Privacy

- **Secrets:** `MONGODB_URI`, `GEMINI_API_KEY`, `AUTH_SECRET`, `DEV_PREVIEW_SECRET` — **Vercel env only** for deployed apps.
- **Passwords:** Never store plaintext; use established hashing (bcrypt/argon2 per stack choice).
- **Sessions:** HttpOnly cookies via Auth.js defaults where applicable.
- **Migration:** One-time behavior for legacy `localStorage` data (ignore or optional import)—**implementation note**.

## 9. Phased Rollout (48h sprint = effectively one phase)

### Phase A — Ship bar (deadline: 2026-03-25)

- **Scope:** MongoDB + NextAuth (email/password); production-only onboarding gate; Gemini generation with **§7.5 prompt wrapper**; language UI (EN / ID / Bilingual + **bilingual mix slider**); remove generation stub; migrate off `localStorage` for authenticated data.
- **User stories:** #1–#5, #7; #6 if preview used.
- **Acceptance:** Checklist in §3; manual smoke on production URL.
- **Estimated effort:** Entire sprint (solo).

_Defer:_ Automated E2E, analytics—already non-goals.

## 10. Risks & Mitigations

| Risk                                     | Likelihood | Impact | Mitigation                                                                                                                       |
| ---------------------------------------- | ---------- | ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 48h overrun                              | Medium     | High   | Cut: polish UI after bilingual **slider** flow works; ship EN + ID first if needed, add Bilingual + % in same PR if time allows. |
| `VERCEL_ENV` confusion                   | Medium     | Medium | Document prod vs preview; test production URL once.                                                                              |
| Credentials + Mongo + NextAuth wiring    | Medium     | High   | Follow Auth.js Mongo adapter docs; minimal user schema first.                                                                    |
| Bilingual % feels arbitrary to the model | Medium     | Medium | Prompt: “approximate **character** balance”; allow user to regenerate.                                                           |
| LLM ignores Indonesian code-mix rule     | Medium     | Medium | Strong system prompt + one-shot example in wrapper; iterate on copy.                                                             |

## 11. Open Questions

_None—bilingual UX is a **single mix slider** (persisted as two percentages); mix semantics are **approximate character balance** (§7.5)._

---

_PRD locked for solo execution; changes via explicit edit to this file._
