'use client';

import { useState, type FormEvent } from 'react';

type DevLockWrapperProps = {
  /** Post-unlock redirect; must be same-origin path (validated server-side). */
  nextPath: string;
  /** Optional heading override for reuse in other projects. */
  title?: string;
  /** Optional subtitle. */
  description?: string;
};

export default function DevLockWrapper({
  nextPath,
  title = 'Preview access',
  description = 'Enter the developer password to continue.',
}: DevLockWrapperProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/dev-unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, next: nextPath }),
        credentials: 'include',
        redirect: 'manual',
      });

      if (
        res.status === 302 ||
        res.status === 303 ||
        res.status === 307 ||
        res.status === 308
      ) {
        const loc = res.headers.get('Location');
        if (loc) {
          window.location.href = loc;
          return;
        }
      }

      if (res.ok) {
        window.location.href = nextPath;
        return;
      }

      const data: unknown = await res.json().catch(() => ({}));
      const msg =
        data &&
        typeof data === 'object' &&
        'error' in data &&
        typeof (data as { error: unknown }).error === 'string'
          ? (data as { error: string }).error
          : 'Could not unlock';
      setError(msg);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-8 shadow-lg shadow-on-surface/5">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-primary-container text-on-primary">
            <span className="material-symbols-outlined text-2xl">lock</span>
          </div>
          <h1 className="font-headline text-xl font-extrabold tracking-tight text-on-surface">
            {title}
          </h1>
          <p className="mt-2 text-sm text-on-surface-variant">{description}</p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="dev-preview-password"
              className="mb-1.5 block text-xs font-medium text-on-surface-variant"
            >
              Password
            </label>
            <input
              id="dev-preview-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-outline-variant/30 bg-surface px-4 py-3 text-sm text-on-surface outline-none ring-primary/30 transition placeholder:text-on-surface-variant/50 focus:border-primary focus:ring-2"
              placeholder="••••••••"
              disabled={loading}
              required
            />
          </div>

          {error ? (
            <p
              className="rounded-lg bg-error-container px-3 py-2 text-center text-sm text-on-error-container"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="ai-gradient rounded-xl px-4 py-3 text-sm font-semibold text-on-primary shadow-md transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Unlocking…' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  );
}
