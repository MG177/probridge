'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AddExperienceModal from '../components/AddExperienceModal';
import { hasProfileContent } from '@/lib/hasProfileContent';

const COUNTRY_LABELS: Record<string, string> = {
  us: 'United States',
  id: 'Indonesia',
};

export default function Profile() {
  const router = useRouter();
  const [userData, setUserData] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [bioAssistLoading, setBioAssistLoading] = useState(false);
  const [bioAssistError, setBioAssistError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/profile');
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          profile: Record<string, unknown> | null;
        };
        if (cancelled) return;
        setUserData(data.profile ?? null);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveExperience = async (newExp: any) => {
    const base = userData ?? {};
    const updatedData = {
      ...base,
      experiences: [
        ...(Array.isArray(base.experiences) ? base.experiences : []),
        newExp,
      ],
    };
    setUserData(updatedData);
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ experiences: updatedData.experiences }),
    });
    if (res.ok) setIsModalOpen(false);
  };

  const handleRegenerateBio = async () => {
    if (bioAssistLoading) return;
    if (!userData?.fullName || !userData?.currentRole || !userData?.industry) {
      router.push('/onboarding');
      return;
    }

    setBioAssistError(null);
    setBioAssistLoading(true);
    try {
      const res = await fetch('/api/generate-bio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName: userData.fullName,
          currentRole: userData.currentRole,
          industry: userData.industry,
          country: userData.country,
          preferredLanguage: userData.preferredLanguage,
          idPercent: userData.idPercent,
          enPercent: userData.enPercent,
          existingBio: userData.bio,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        error?: string;
      };

      if (!res.ok) {
        if (res.status === 401) {
          router.push('/auth/sign-in?callbackUrl=/profile');
          return;
        }
        setBioAssistError(data.error || 'Could not regenerate bio.');
        return;
      }

      const nextBio = data.text?.trim();
      if (!nextBio) {
        setBioAssistError('Empty response.');
        return;
      }

      setUserData((prev: any) => ({
        ...(prev ?? {}),
        bio: nextBio.slice(0, 2000),
      }));

      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio: nextBio.slice(0, 2000) }),
      });
    } catch {
      setBioAssistError('Network error. Try again.');
    } finally {
      setBioAssistLoading(false);
    }
  };

  const hasData = hasProfileContent(userData);
  const experiences = Array.isArray(userData?.experiences)
    ? (userData.experiences as unknown[])
    : [];

  if (!hydrated) {
    return (
      <div
        className="min-h-[60vh] flex items-center justify-center bg-surface"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <span className="sr-only">Loading profile</span>
        <div
          className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      </div>
    );
  }

  if (!hasData) {
    return (
      <>
        <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center px-4 sm:px-6 lg:px-10 py-16 text-center">
          <div className="max-w-md flex flex-col items-center gap-6">
            <div className="size-20 rounded-3xl bg-surface-container-low flex items-center justify-center shadow-[0_12px_40px_rgba(0,78,153,0.08)] border border-outline-variant/10">
              <span className="material-symbols-outlined text-5xl text-primary/80">
                person_off
              </span>
            </div>
            <div className="space-y-2">
              <h1 className="text-on-surface font-headline text-3xl font-extrabold tracking-tight">
                No profile yet
              </h1>
              <p className="text-on-surface-variant text-base leading-relaxed">
                Add your name, role, and bio so your professional identity shows
                up here. You can start from onboarding or jump in when you are
                ready.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/onboarding')}
              className="px-8 py-3.5 rounded-full ai-gradient font-headline font-bold text-sm text-white shadow-lg shadow-primary/30 flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-lg">add</span>
              Set up profile
            </button>
          </div>
        </div>
      </>
    );
  }

  const fullName = userData?.fullName?.trim() || 'Your profile';
  const currentRole = userData?.currentRole?.trim();
  const industry = userData?.industry?.trim();
  const bio = userData?.bio?.trim();

  const roleIndustry =
    [currentRole, industry].filter(Boolean).join(' | ') || null;

  return (
    <>
      {/* Hero Profile Section */}
      <div className="px-4 sm:px-6 lg:px-10 py-8 sm:py-10 bg-surface-container-low border-b border-outline-variant/10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between max-w-6xl mx-auto">
          <div className="flex gap-6 sm:gap-8 items-start min-w-0">
            <div className="flex flex-col min-w-0">
              <h1 className="text-on-surface font-headline text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight break-words">
                {fullName}
              </h1>
              {roleIndustry && (
                <p className="text-primary font-headline text-lg sm:text-xl font-medium mt-1">
                  {roleIndustry}
                </p>
              )}
              {userData?.country && (
                <div className="flex items-center gap-4 mt-4 text-on-surface-variant">
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="material-symbols-outlined text-lg shrink-0">
                      location_on
                    </span>
                    {COUNTRY_LABELS[userData.country] ?? userData.country}
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
            <button
              type="button"
              className="w-full sm:w-auto px-6 py-2.5 min-h-[44px] rounded-full border border-outline font-bold text-sm text-on-surface hover:bg-surface-container-high transition-all inline-flex items-center justify-center"
            >
              Share Profile
            </button>
            <button
              type="button"
              onClick={() => router.push('/onboarding')}
              className="w-full sm:w-auto px-6 py-2.5 min-h-[44px] rounded-full ai-gradient font-bold text-sm text-white shadow-lg shadow-primary/30 flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-sm">edit</span>
              Edit Profile
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-10 py-8 sm:py-12 max-w-6xl mx-auto">
        {/* Main Content */}
        <div className="flex flex-col gap-12">
          {/* AI Bio Card */}
          <section>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
              <h2 className="text-on-surface font-headline text-xl sm:text-2xl font-bold tracking-tight">
                AI-Generated Bio
              </h2>
              <button
                type="button"
                onClick={handleRegenerateBio}
                disabled={bioAssistLoading}
                className="text-tertiary font-bold text-sm flex items-center gap-1 self-start sm:self-auto min-h-[44px]"
              >
                {bioAssistLoading ? (
                  <>
                    <span
                      className="material-symbols-outlined text-sm animate-spin motion-reduce:animate-none"
                      aria-hidden
                    >
                      refresh
                    </span>
                    Regenerating...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-sm">
                      refresh
                    </span>
                    Regenerate
                  </>
                )}
              </button>
            </div>
            <div className="p-4 sm:p-6 md:p-8 rounded-2xl bg-surface-container-lowest border border-outline-variant/10 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <span className="material-symbols-outlined text-6xl text-tertiary">
                  auto_awesome
                </span>
              </div>
              {bio ? (
                <p className="text-on-surface text-lg leading-relaxed font-body italic relative z-10 whitespace-pre-wrap">
                  {bio}
                </p>
              ) : (
                <p className="text-on-surface-variant text-base relative z-10">
                  No bio yet — add one from{' '}
                  <button
                    type="button"
                    onClick={() => router.push('/onboarding')}
                    className="text-primary font-semibold underline-offset-2 hover:underline"
                  >
                    Edit profile
                  </button>
                  .
                </p>
              )}
              {bioAssistError && (
                <p
                  className="text-red-500 text-sm mt-4 relative z-10"
                  role="alert"
                >
                  {bioAssistError}
                </p>
              )}
            </div>
          </section>

          {/* Work Experience Section */}
          <section>
            <div className="flex items-center justify-between gap-4 mb-8">
              <h2 className="text-on-surface font-headline text-xl sm:text-2xl font-bold tracking-tight min-w-0">
                Work Experience
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="p-2 min-h-[44px] min-w-[44px] shrink-0 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors inline-flex items-center justify-center"
                aria-label="Add experience"
              >
                <span className="material-symbols-outlined">add</span>
              </button>
            </div>
            {experiences.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-outline-variant/40 bg-surface-container-lowest/50 text-center">
                <p className="text-on-surface-variant text-sm font-medium">
                  No roles added yet. Use the + button to add your experience.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {experiences.map((exp: any, index: number) => (
                  <div
                    key={exp.id || index}
                    className="p-4 sm:p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant/10 shadow-sm flex flex-col sm:flex-row gap-4 sm:gap-6 hover:shadow-md transition-shadow"
                  >
                    <div className="size-14 sm:size-16 rounded-xl bg-surface-container flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-2xl sm:text-3xl text-primary">
                        {index % 2 === 0 ? 'business' : 'rocket_launch'}
                      </span>
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:items-start sm:gap-4">
                        <h3 className="text-on-surface font-headline font-bold text-lg sm:text-xl break-words">
                          {exp.roleTitle}
                        </h3>
                        <span className="text-on-surface-variant text-xs sm:text-sm font-medium shrink-0">
                          {exp.fromDate} — {exp.toDate}
                        </span>
                      </div>
                      <p className="text-primary font-bold text-base mt-1">
                        {exp.companyName}
                      </p>
                      {exp.location && (
                        <p className="text-on-surface-variant text-xs mt-1">
                          {exp.location}
                        </p>
                      )}
                      <p className="text-on-surface-variant text-sm mt-4 leading-relaxed whitespace-pre-wrap">
                        {exp.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <AddExperienceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveExperience}
      />
    </>
  );
}
