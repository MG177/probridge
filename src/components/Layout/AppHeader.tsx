'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useCallback, useEffect, useState } from 'react';
import { hasProfileContent } from '@/lib/hasProfileContent';
import { PROFILE_UPDATED_EVENT } from '@/lib/profile-events';

/** Must match `aside` sidebar width in Layout.tsx */
const SIDEBAR_W = 'w-64';
const SIDEBAR_PAD = 'px-6';

const COUNTRY_LABELS: Record<string, string> = {
  us: 'United States',
  id: 'Indonesia',
};

function LogoLink() {
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-3 sm:gap-4 text-on-surface min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest shrink-0"
    >
      <div className="size-6 shrink-0 text-primary">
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
      </div>
      <span className="text-on-surface text-lg sm:text-xl font-headline font-extrabold tracking-tight truncate">
        ProBridge
      </span>
    </Link>
  );
}

function SessionActions() {
  const { data: session } = useSession();
  if (!session?.user) return null;
  return (
    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
      <span
        className="hidden sm:inline text-xs text-on-surface-variant truncate max-w-48"
        title={session.user.email ?? undefined}
      >
        {session.user.email}
      </span>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: '/auth/sign-in' })}
        className="text-xs font-headline font-bold uppercase tracking-wide px-3 py-2 rounded-xl border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        Sign out
      </button>
    </div>
  );
}

export default function AppHeader() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);

  const onDashboard = pathname === '/dashboard';

  const fetchProfile = useCallback(async () => {
    if (!onDashboard || !session?.user) {
      setProfile(null);
      return;
    }
    try {
      const res = await fetch('/api/profile', { credentials: 'include' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        profile: Record<string, unknown> | null;
      };
      setProfile(data.profile ?? null);
    } catch {
      setProfile(null);
    }
  }, [onDashboard, session?.user]);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    const onUpdated = () => {
      void fetchProfile();
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, onUpdated);
  }, [fetchProfile]);

  const showIdentity =
    onDashboard && profile !== null && hasProfileContent(profile);

  const fullName =
    typeof profile?.fullName === 'string'
      ? profile.fullName.trim() || 'Your profile'
      : 'Your profile';
  const currentRole =
    typeof profile?.currentRole === 'string' ? profile.currentRole.trim() : '';
  const industry =
    typeof profile?.industry === 'string' ? profile.industry.trim() : '';
  const roleIndustry =
    [currentRole, industry].filter(Boolean).join(' | ') || null;

  return (
    <header
      role="banner"
      className="shrink-0 border-b border-solid border-outline-variant/15 bg-surface-container-lowest py-3"
    >
      {/* Mobile / tablet: padded stack */}
      <div className="flex flex-col gap-4 px-4 sm:px-6 lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <LogoLink />
          <SessionActions />
        </div>
        {showIdentity && profile ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-outline-variant/15 pt-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-on-surface font-headline text-sm sm:text-base font-bold tracking-tight truncate leading-tight">
                {fullName}
              </p>
              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[11px] sm:text-xs text-on-surface-variant leading-tight">
                {roleIndustry ? (
                  <span className="text-primary font-headline font-semibold truncate max-w-full">
                    {roleIndustry}
                  </span>
                ) : null}
                {roleIndustry && profile.country ? (
                  <span className="text-outline-variant shrink-0" aria-hidden>
                    ·
                  </span>
                ) : null}
                {profile.country ? (
                  <span className="inline-flex items-center gap-0.5 shrink-0">
                    <span
                      className="material-symbols-outlined text-[14px] shrink-0 text-on-surface-variant"
                      aria-hidden
                    >
                      location_on
                    </span>
                    <span className="truncate">
                      {COUNTRY_LABELS[String(profile.country)] ??
                        String(profile.country)}
                    </span>
                  </span>
                ) : null}
              </p>
            </div>
            <Link
              href="/dashboard#profile-edit"
              className="shrink-0 self-start sm:self-center inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full ai-gradient font-headline font-bold text-xs text-white shadow-md shadow-primary/25 hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest"
            >
              <span className="material-symbols-outlined text-[16px]">
                edit
              </span>
              Edit profile
            </Link>
          </div>
        ) : null}
      </div>

      {/* Desktop: logo column aligns with sidebar; border matches aside border-r */}
      <div className="hidden lg:flex lg:flex-row lg:items-stretch lg:min-h-[52px]">
        <div
          className={`${SIDEBAR_W} shrink-0 border-r border-solid border-outline-variant/15 flex items-center ${SIDEBAR_PAD}`}
        >
          <LogoLink />
        </div>
        <div
          className={`flex flex-1 min-w-0 items-center gap-6 pl-8 pr-10 ${showIdentity ? 'justify-between' : 'justify-end'}`}
        >
          {showIdentity && profile ? (
            <div className="flex min-w-0 flex-1 flex-row items-center justify-between gap-4">
              <div className="min-w-0 space-y-0.5">
                <p className="text-on-surface font-headline text-sm font-bold tracking-tight truncate leading-tight">
                  {fullName}
                </p>
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0 text-xs text-on-surface-variant leading-tight">
                  {roleIndustry ? (
                    <span className="text-primary font-headline font-semibold truncate max-w-full">
                      {roleIndustry}
                    </span>
                  ) : null}
                  {roleIndustry && profile.country ? (
                    <span className="text-outline-variant shrink-0" aria-hidden>
                      ·
                    </span>
                  ) : null}
                  {profile.country ? (
                    <span className="inline-flex items-center gap-0.5 shrink-0">
                      <span
                        className="material-symbols-outlined text-[14px] shrink-0 text-on-surface-variant"
                        aria-hidden
                      >
                        location_on
                      </span>
                      <span className="truncate">
                        {COUNTRY_LABELS[String(profile.country)] ??
                          String(profile.country)}
                      </span>
                    </span>
                  ) : null}
                </p>
              </div>
              <Link
                href="/dashboard#profile-edit"
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full ai-gradient font-headline font-bold text-xs text-white shadow-md shadow-primary/25 hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest"
              >
                <span className="material-symbols-outlined text-[16px]">
                  edit
                </span>
                Edit profile
              </Link>
            </div>
          ) : null}
          <SessionActions />
        </div>
      </div>
    </header>
  );
}
