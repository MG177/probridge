'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import GenerationInterviewModal from '@/components/GenerationInterviewModal';
import { hasProfileContent } from '@/lib/hasProfileContent';
import type { InterviewQAPair } from '@/lib/interview';

const AUTH_CB = '/dashboard#bio';

type Props = {
  userData: Record<string, unknown> | null;
  hydrated: boolean;
  onProfileUpdated: () => Promise<void>;
  scrollToProfileEdit: () => void;
};

export default function DashboardBioSection({
  userData,
  hydrated,
  onProfileUpdated,
  scrollToProfileEdit,
}: Props) {
  const router = useRouter();
  const [bioAssistLoading, setBioAssistLoading] = useState(false);
  const [bioAssistError, setBioAssistError] = useState<string | null>(null);
  const [bioInterviewOpen, setBioInterviewOpen] = useState(false);

  const openBioInterview = () => {
    if (bioAssistLoading) return;
    if (!userData?.fullName || !userData?.currentRole || !userData?.industry) {
      scrollToProfileEdit();
      return;
    }
    setBioAssistError(null);
    setBioInterviewOpen(true);
  };

  const runBioGenerateWithInterview = async (qa: InterviewQAPair[]) => {
    if (!userData?.fullName || !userData?.currentRole || !userData?.industry) {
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
          ...(qa.length > 0 ? { interviewQA: qa } : {}),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        error?: string;
      };

      if (!res.ok) {
        if (res.status === 401) {
          router.push(
            `/auth/sign-in?callbackUrl=${encodeURIComponent(AUTH_CB)}`,
          );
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

      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio: nextBio.slice(0, 2000) }),
      });
      await onProfileUpdated();
      router.refresh();
    } catch {
      setBioAssistError('Network error. Try again.');
    } finally {
      setBioAssistLoading(false);
    }
  };

  const hasData = hasProfileContent(userData);

  if (!hydrated) {
    return (
      <div
        className="min-h-[40vh] flex items-center justify-center bg-surface py-12"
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
      <div className="min-h-[50vh] flex flex-col items-center justify-center px-4 sm:px-6 lg:px-10 py-16 text-center border-t border-outline-variant/10">
        <div className="max-w-md flex flex-col items-center gap-6">
          <div className="size-20 rounded-3xl bg-surface-container-low flex items-center justify-center shadow-[0_12px_40px_rgba(0,78,153,0.08)] border border-outline-variant/10">
            <span className="material-symbols-outlined text-5xl text-primary/80">
              person_off
            </span>
          </div>
          <div className="space-y-2">
            <h2 className="text-on-surface font-headline text-2xl font-extrabold tracking-tight">
              No profile yet
            </h2>
            <p className="text-on-surface-variant text-base leading-relaxed">
              Add your name, role, and industry in Edit profile above, then
              generate your bio here.
            </p>
          </div>
          <button
            type="button"
            onClick={scrollToProfileEdit}
            className="px-8 py-3.5 rounded-full ai-gradient font-headline font-bold text-sm text-white shadow-lg shadow-primary/30 flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-lg">edit</span>
            Go to Edit profile
          </button>
        </div>
      </div>
    );
  }

  const bio = typeof userData?.bio === 'string' ? userData.bio.trim() : '';

  return (
    <>
      <div className="px-4 sm:px-6 lg:px-10 py-8 sm:py-12 max-w-6xl mx-auto border-t border-outline-variant/10">
        <section>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
            <h3 className="text-on-surface font-headline text-xl sm:text-2xl font-bold tracking-tight">
              AI-Generated Bio
            </h3>
            <button
              type="button"
              onClick={openBioInterview}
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
                No bio yet — use{' '}
                <button
                  type="button"
                  onClick={openBioInterview}
                  className="text-primary font-semibold underline-offset-2 hover:underline"
                >
                  Regenerate
                </button>{' '}
                after completing Edit profile fields.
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
      </div>

      <GenerationInterviewModal
        open={bioInterviewOpen}
        onClose={() => setBioInterviewOpen(false)}
        type="bio"
        profileContext={{
          fullName: String(userData?.fullName ?? ''),
          currentRole: String(userData?.currentRole ?? ''),
          industry: String(userData?.industry ?? ''),
          country: String(userData?.country ?? ''),
        }}
        onComplete={(qa) => void runBioGenerateWithInterview(qa)}
      />
    </>
  );
}
