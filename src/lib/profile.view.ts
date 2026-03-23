import type { ProfileDocument } from '@/lib/profile.repository';

export type ProfileClientView = {
  fullName: string;
  currentRole: string;
  industry: string;
  country: string;
  preferredLanguage: string;
  bio: string;
  experiences: unknown[];
  languageMode: NonNullable<ProfileDocument['languageMode']>;
  idPercent: number;
  enPercent: number;
  hasCompletedOnboarding: boolean;
};

export function profileToClient(
  doc: ProfileDocument | null,
): ProfileClientView | null {
  if (!doc) return null;
  return {
    fullName: doc.fullName ?? '',
    currentRole: doc.currentRole ?? '',
    industry: doc.industry ?? '',
    country: doc.country ?? '',
    preferredLanguage: doc.preferredLanguage ?? '',
    bio: doc.bio ?? '',
    experiences: Array.isArray(doc.experiences) ? doc.experiences : [],
    languageMode: doc.languageMode ?? 'english',
    idPercent:
      typeof doc.idPercent === 'number' && Number.isFinite(doc.idPercent)
        ? doc.idPercent
        : 50,
    enPercent:
      typeof doc.enPercent === 'number' && Number.isFinite(doc.enPercent)
        ? doc.enPercent
        : 50,
    hasCompletedOnboarding: doc.hasCompletedOnboarding === true,
  };
}
