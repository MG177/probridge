'use client';

import { useState } from 'react';
import AddExperienceModal from '@/components/AddExperienceModal';
import { hasProfileContent } from '@/lib/hasProfileContent';

type Props = {
  userData: Record<string, unknown> | null;
  hydrated: boolean;
  onExperiencesSaved: () => Promise<void>;
  scrollToProfileEdit: () => void;
};

export default function DashboardWorkExperienceSection({
  userData,
  hydrated,
  onExperiencesSaved,
  scrollToProfileEdit,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSaveExperience = async (newExp: {
    id?: string;
    roleTitle?: string;
    companyName?: string;
    fromDate?: string;
    toDate?: string;
    location?: string;
    description?: string;
  }) => {
    const base = userData ?? {};
    const updatedData = {
      ...base,
      experiences: [
        ...(Array.isArray(base.experiences) ? base.experiences : []),
        newExp,
      ],
    };
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ experiences: updatedData.experiences }),
    });
    if (res.ok) {
      setIsModalOpen(false);
      await onExperiencesSaved();
    }
  };

  const hasData = hasProfileContent(userData);
  const experiences = Array.isArray(userData?.experiences)
    ? (userData.experiences as Record<string, unknown>[])
    : [];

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
              work_off
            </span>
          </div>
          <div className="space-y-2">
            <h2 className="text-on-surface font-headline text-2xl font-extrabold tracking-tight">
              No profile yet
            </h2>
            <p className="text-on-surface-variant text-base leading-relaxed">
              Complete Edit profile first, then add roles here.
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

  return (
    <>
      <div className="px-4 sm:px-6 lg:px-10 py-8 sm:py-12 max-w-6xl mx-auto border-t border-outline-variant/10">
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
              {experiences.map((exp, index) => (
                <div
                  key={(exp.id as string | number | undefined) ?? index}
                  className="p-4 sm:p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant/10 shadow-sm flex flex-col sm:flex-row gap-4 sm:gap-6 hover:shadow-md transition-shadow"
                >
                  <div className="size-14 sm:size-16 rounded-xl bg-surface-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl sm:text-3xl text-primary">
                      {index % 2 === 0 ? 'business' : 'rocket_launch'}
                    </span>
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:items-start sm:gap-4">
                      <h3 className="text-on-surface font-headline font-bold text-lg sm:text-xl wrap-break-word">
                        {String(exp.roleTitle ?? '')}
                      </h3>
                      <span className="text-on-surface-variant text-xs sm:text-sm font-medium shrink-0">
                        {String(exp.fromDate ?? '')} —{' '}
                        {String(exp.toDate ?? '')}
                      </span>
                    </div>
                    <p className="text-primary font-bold text-base mt-1">
                      {String(exp.companyName ?? '')}
                    </p>
                    {exp.location ? (
                      <p className="text-on-surface-variant text-xs mt-1">
                        {String(exp.location)}
                      </p>
                    ) : null}
                    <p className="text-on-surface-variant text-sm mt-4 leading-relaxed whitespace-pre-wrap">
                      {String(exp.description ?? '')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <AddExperienceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveExperience}
        aiLanguagePrefs={
          userData?.preferredLanguage
            ? {
                preferredLanguage: String(userData.preferredLanguage),
                idPercent: Number(userData.idPercent ?? 70),
                enPercent: Number(userData.enPercent ?? 30),
              }
            : null
        }
        aiProfileContext={{
          fullName: String(userData?.fullName ?? ''),
          currentRole: String(userData?.currentRole ?? ''),
          industry: String(userData?.industry ?? ''),
          country: String(userData?.country ?? ''),
        }}
      />
    </>
  );
}
