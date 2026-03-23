# Dev preview password lock

Temporary **developer password** gate for Next.js 15+ App Router. Disable for production launch via `DEV_PREVIEW_ENABLED=false`.

## Quick setup

1. Copy the files listed in [`.cursor/skills/dev-preview-lock/SKILL.md`](../.cursor/skills/dev-preview-lock/SKILL.md) (section “Files to copy into another Next.js project”).
2. Copy variable placeholders from [`../.env.example`](../.env.example) into `.env.local`.
3. Set `DEV_PREVIEW_ENABLED=true`, a strong `DEV_PREVIEW_PASSWORD`, and `DEV_PREVIEW_SECRET` (≥ 16 characters).

## Behavior

- **Off**: `DEV_PREVIEW_ENABLED` not `true`/`1` → middleware does nothing.
- **On**: No valid unlock cookie → redirect to `/dev-lock?next=…` → POST `/api/dev-unlock` → signed `HttpOnly` cookie → access until expiry.

## Same-origin redirect

The `next` field must be a path starting with `/` (not `//`). The API rejects cross-origin redirect targets.

## Files in this repo

| Path                                                   | Role               |
| ------------------------------------------------------ | ------------------ |
| `middleware.ts`                                        | Gate and redirects |
| `src/lib/dev-preview-lock/dev-preview-lock.service.ts` | Core logic         |
| `src/app/api/dev-unlock/route.ts`                      | Unlock endpoint    |
| `src/app/dev-lock/page.tsx`                            | Lock page          |
| `src/components/Layout/DevLockWrapper.tsx`             | UI                 |
