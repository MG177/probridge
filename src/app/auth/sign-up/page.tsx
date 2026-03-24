'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useId, useState } from 'react';

export default function SignUpPage() {
  const router = useRouter();
  const formId = useId();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Could not create account.');
        return;
      }
      const sign = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (sign?.error) {
        setError('Account created but sign-in failed. Try signing in.');
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-surface">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 mb-10 text-on-surface font-headline font-extrabold text-xl"
        >
          <span className="size-6 text-primary shrink-0">
            <svg
              fill="none"
              viewBox="0 0 48 48"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden
            >
              <path
                clipRule="evenodd"
                d="M39.475 21.6262C40.358 21.4363 40.6863 21.5589 40.7581 21.5934C40.7876 21.655 40.8547 21.857 40.8082 22.3336C40.7408 23.0255 40.4502 24.0046 39.8572 25.2301C38.6799 27.6631 36.5085 30.6631 33.5858 33.5858C30.6631 36.5085 27.6632 38.6799 25.2301 39.8572C24.0046 40.4502 23.0255 40.7407 22.3336 40.8082C21.8571 40.8547 21.6551 40.7875 21.5934 40.7581C21.5589 40.6863 21.4363 40.358 21.6262 39.475C21.8562 38.4054 22.4689 36.9657 23.5038 35.2817C24.7575 33.2417 26.5497 30.9744 28.7621 28.762C30.9744 26.5497 33.2417 24.7574 35.2817 23.5037C36.9657 22.4689 38.4054 21.8562 39.475 21.6262ZM4.41189 29.2403L18.7597 43.5881C19.8813 44.7097 21.4027 44.9179 22.7217 44.7893C24.0585 44.659 25.5148 44.1631 26.9723 43.4579C29.9052 42.0387 33.2618 39.5667 36.4142 36.4142C39.5667 33.2618 42.0387 29.9052 43.4579 26.9723C44.1631 25.5148 44.659 24.0585 44.7893 22.7217C44.9179 21.4027 44.7097 19.8813 43.5881 18.7597L29.2403 4.41187C27.8527 3.02428 25.8765 3.02573 24.2861 3.36776C22.6081 3.72863 20.7334 4.58419 18.8396 5.74801C16.4978 7.18716 13.9881 9.18353 11.5858 11.5858C9.18354 13.988 7.18717 16.4978 5.74802 18.8396C4.58421 20.7334 3.72865 22.6081 3.36778 24.2861C3.02574 25.8765 3.02429 27.8527 4.41189 29.2403Z"
                fill="currentColor"
                fillRule="evenodd"
              />
            </svg>
          </span>
          ProBridge
        </Link>

        <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/15 shadow-[0_12px_40px_rgba(0,78,153,0.06)] p-8 sm:p-10">
          <h1 className="font-headline text-2xl font-extrabold text-on-surface mb-2">
            Create account
          </h1>
          <p className="text-on-surface-variant text-sm mb-8">
            Register with email and password (min. 8 characters).
          </p>

          <form onSubmit={onSubmit} className="space-y-6">
            {error && (
              <div
                className="rounded-xl bg-error-container/30 text-error px-4 py-3 text-sm"
                role="alert"
              >
                {error}
              </div>
            )}
            <div className="space-y-2">
              <label
                htmlFor={`${formId}-name`}
                className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/70"
              >
                Name (optional)
              </label>
              <input
                id={`${formId}-name`}
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/30 bg-surface px-4 py-3 text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor={`${formId}-email`}
                className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/70"
              >
                Email
              </label>
              <input
                id={`${formId}-email`}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/30 bg-surface px-4 py-3 text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor={`${formId}-password`}
                className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/70"
              >
                Password
              </label>
              <input
                id={`${formId}-password`}
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/30 bg-surface px-4 py-3 text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-full ai-gradient font-headline font-bold text-sm text-white py-3.5 shadow-lg shadow-primary/25 disabled:opacity-60"
            >
              {pending ? 'Creating account…' : 'Sign up'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-on-surface-variant">
            Already have an account?{' '}
            <Link
              href="/auth/sign-in"
              className="text-primary font-semibold hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
