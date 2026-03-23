# Plan: ProBridge (PRD implementation)

> **Source PRD:** `docs/prd.md` (Approved, deadline ~48h)

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**
  - **Public:** sign-in and sign-up flows (paths follow Auth.js v5 App Router conventions, e.g. under `/auth/…` or equivalent).
  - **Authenticated app:** existing group pattern stays: `/profile`, `/dashboard` (Translator), `/onboarding`; adjust `/` redirect to send users to the right next step (profile vs onboarding) once gating exists.
  - **API:** Auth.js route handler under `app/api/auth/…`; a dedicated **server-only** HTTP route for post generation (e.g. `POST` accepting draft text + language payload) that calls Gemini—**never** expose API keys to the client.
- **Hosting / env**
  - **Vercel** production: `MONGODB_URI`, `AUTH_SECRET`, `GEMINI_API_KEY`, and any preview-lock secrets.
  - **Onboarding gate:** `process.env.VERCEL_ENV === 'production'` → require completed onboarding before main app; non-production → gate off (local/preview behave like dev unless overridden).
- **Database (MongoDB)**
  - Collections required by **Auth.js MongoDB adapter** (users, sessions, etc., per adapter docs).
  - **Application profile document** keyed by user id: professional identity fields (aligned with current onboarding shape), **`languageMode`** (`english` \| `indonesian` \| `bilingual`), **`idPercent`** / **`enPercent`** when bilingual (sum 100), **`hasCompletedOnboarding`** (or equivalent flag), timestamps as needed.
- **Auth**
  - **Email + password only** (Credentials provider); passwords **hashed** (e.g. bcrypt); **no OAuth** in v1.
  - Session strategy: **database sessions or JWT**—pick one supported stack; sessions must secure `(app)` routes.
- **AI**
  - **Gemini** via server-side SDK or HTTP; **prompt wrapper** implements PRD §7.5 (English / Indonesian register / bilingual approximate character balance + Indonesian code-mix rule).

---

## Phase 1: MongoDB + email/password auth (protected app shell)

**User stories:** #2, #7 (partial)

### What to build

Connect the app to **MongoDB**, add **Auth.js** with **Credentials** (register + sign-in with email/password), and ensure **all current app pages** under the authenticated area are only reachable with a valid session. Unauthenticated users use the public auth flows only. No feature work on profile content or generation yet beyond proving the shell: after login, user can reach the existing routes without relying on anonymous `localStorage` for identity.

### Acceptance criteria

- [ ] MongoDB connection works in local dev and is ready for Vercel via `MONGODB_URI`.
- [ ] User can **register** and **sign in** with email + password; duplicate email and invalid credentials fail clearly.
- [ ] Passwords are stored **hashed**, never plaintext.
- [ ] Session is established; **sign out** clears it.
- [ ] Authenticated layout wraps `/profile`, `/dashboard`, `/onboarding` such that unauthenticated users cannot access them (redirect to sign-in).

---

## Phase 2: Profile domain in MongoDB (replace localStorage for identity data)

**User stories:** #3, #7

### What to build

Define the **profile document** shape (user id + professional fields + language preferences + onboarding flag). Persist **create/read/update** from the Profile and Onboarding flows so **refresh and new devices** show the same data. Remove dependence on `localStorage` for anything that must survive as the user’s account (migration: legacy local data may be discarded or one-time import—per PRD §8).

### Acceptance criteria

- [ ] Profile fields and language fields persist in **MongoDB** per authenticated user.
- [ ] Profile page loads and saves identity data from the database.
- [ ] Onboarding completion updates **`hasCompletedOnboarding`** (or equivalent) in the database.
- [ ] `hasProfileContent`-style logic can use **server-fetched profile** or a single source of truth consistent with the DB.

---

## Phase 3: Translator vertical slice — Gemini + language-aware prompt + Dashboard

**User stories:** #4, #5

### What to build

Implement a **server route** that accepts the user’s **draft text**, **language mode**, and **bilingual percentages** (when applicable), builds the **§7.5 prompt wrapper**, and returns generated post text from **Gemini**. Update the **Translator** UI: language mode selector, **two percentage inputs** for bilingual (sum 100), compose area, preview, loading and error states—**no stub timeout as the only path**. Mobile compose/preview tabs remain usable.

### Acceptance criteria

- [ ] `GEMINI_API_KEY` used **only** on the server.
- [ ] Generated copy reflects **English**, **Indonesian** (with professional code-mix rule), or **Bilingual** (approximate **character** balance per two inputs).
- [ ] Translator can **override** language settings for this generation vs saved profile defaults (behavior matches PRD).
- [ ] Errors from the model or network are visible to the user.

---

## Phase 4: Production-only onboarding gate + language defaults in onboarding

**User stories:** #1

### What to build

Drive **`ONBOARDING_ENABLED`** (or equivalent) from **`VERCEL_ENV === 'production'`** only. When the gate is on and onboarding is incomplete, redirect into **`/onboarding`** until done. Extend onboarding UI to capture **language mode** and **two bilingual percentages** (when bilingual), persisted to the profile document. Non-production environments skip the gate so local and preview stay fast to develop.

### Acceptance criteria

- [ ] **Production** deployment: incomplete onboarding cannot skip to main app until completed (per product rules).
- [ ] **Non-production:** gate does not force onboarding (unless you add a dev override flag for testing).
- [ ] Onboarding saves **language mode** + bilingual **% Indonesian / % English** to MongoDB.

---

## Phase 5: Ship checklist + operator concerns

**User stories:** #6 (optional), PRD success criteria “Ship”

### What to build

Document and verify **Vercel** environment variables, **Auth.js** callback URL for production domain, MongoDB Atlas IP allowlist / Vercel outbound if required, and optional **dev preview lock** still works when enabled. Manual smoke on production URL: sign up → onboarding (if prod) → profile → generate post.

### Acceptance criteria

- [ ] Production URL loads; auth and DB work end-to-end.
- [ ] Env vars documented (no secrets in repo).
- [ ] Preview lock behavior unchanged when `DEV_PREVIEW_*` is on.

---

## Review (granularity)

Phases are **vertical slices** (auth → data → AI → gating → deploy). If the deadline is tight, you may **merge Phase 1 and 2** into a single “auth + profile persistence” slice, or run **Phase 3** in parallel mentally only after Phase 1 is stable—avoid merging auth with Gemini before sessions work.

If you want **finer** slices, split Phase 2 into “schema + API only” vs “UI wiring”—only do that if it helps parallelization; solo dev usually keeps Phase 2 as one slice.

---

_End of plan._
