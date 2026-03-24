# ProBridge environment variables

Set these in Vercel (Production / Preview) and in `.env.local` for development. Do not commit secrets.

## Required for auth and database

| Variable      | Purpose                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI` | MongoDB connection string (e.g. Atlas). Used for Auth.js adapter collections and `profiles`.                                |
| `AUTH_SECRET` | Secret for signing session tokens (Auth.js / NextAuth v5). Generate a long random string. Also accepted: `NEXTAUTH_SECRET`. |

## Auth URL (production)

| Variable   | Purpose                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AUTH_URL` | Canonical site URL for Auth.js (e.g. `https://your-domain.com`). Also accepted: `NEXTAUTH_URL`. Set in Vercel for correct callbacks and cookies. |

## AI generation (Translator)

| Variable                 | Purpose                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY`         | Google AI API key. Used only on the server in `/api/generate`.                                                                  |
| `GEMINI_MODEL`           | Optional. Defaults to `gemini-2.5-flash` in code if unset. Override if your project uses another model id.                      |
| `GEMINI_EVALUATOR_MODEL` | Optional. Model for `/api/interview/evaluate` (sufficiency + follow-ups). Falls back to `GEMINI_MODEL` then `gemini-2.5-flash`. |

## Onboarding gate

| Variable     | Purpose                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VERCEL_ENV` | Set automatically on Vercel. When it equals `production`, middleware forces incomplete onboarding to `/onboarding`. Local `next dev` typically leaves this unset so the gate stays off. |

## Optional dev preview lock (unchanged)

| Variable                     | Purpose                                               |
| ---------------------------- | ----------------------------------------------------- |
| `DEV_PREVIEW_ENABLED`        | `true` or `1` to enable the password gate.            |
| `DEV_PREVIEW_PASSWORD`       | Password presented on `/dev-lock`.                    |
| `DEV_PREVIEW_SECRET`         | Signing secret for the unlock cookie (min length 16). |
| `DEV_PREVIEW_COOKIE_MAX_AGE` | Optional cookie max-age in seconds.                   |

## Ship checklist (manual)

1. Production URL loads over HTTPS; `AUTH_URL` matches that origin.
2. MongoDB Atlas: cluster reachable from Vercel (allow `0.0.0.0/0` or Vercel egress IPs per your policy).
3. Sign up → sign in → profile and translator work; `GEMINI_API_KEY` set before testing generation.
4. With `VERCEL_ENV=production`, incomplete users are redirected to onboarding until `hasCompletedOnboarding` is saved and the session is updated.
5. With dev preview enabled, `/api/auth`, `/api/register`, `/api/profile`, `/api/generate`, and `/api/interview` bypass the lock so the app can function after unlock.
