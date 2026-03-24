import type {
  LanguageMode,
  PostTranslatorSnapshot,
  ProfileDocument,
} from '@/lib/profile.repository';

const LANGUAGE_MODES: LanguageMode[] = ['english', 'indonesian', 'bilingual'];

export type PostTranslatorClientView = {
  draft: string;
  generatedText: string;
  languageMode: LanguageMode;
  idPercent: number;
  enPercent: number;
  applyPersona: boolean;
  updatedAt?: string;
};

function postTranslatorFromDoc(
  raw: PostTranslatorSnapshot | undefined,
): PostTranslatorClientView | null {
  if (!raw || typeof raw !== 'object') return null;
  const lm = raw.languageMode;
  const languageMode =
    lm && LANGUAGE_MODES.includes(lm) ? lm : ('english' as const);
  return {
    draft: typeof raw.draft === 'string' ? raw.draft : '',
    generatedText:
      typeof raw.generatedText === 'string' ? raw.generatedText : '',
    languageMode,
    idPercent:
      typeof raw.idPercent === 'number' && Number.isFinite(raw.idPercent)
        ? Math.round(raw.idPercent)
        : 50,
    enPercent:
      typeof raw.enPercent === 'number' && Number.isFinite(raw.enPercent)
        ? Math.round(raw.enPercent)
        : 50,
    applyPersona: raw.applyPersona === true,
    updatedAt:
      raw.updatedAt instanceof Date
        ? raw.updatedAt.toISOString()
        : typeof raw.updatedAt === 'string'
          ? raw.updatedAt
          : undefined,
  };
}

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
  postTranslator: PostTranslatorClientView | null;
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
    postTranslator: postTranslatorFromDoc(doc.postTranslator),
  };
}
