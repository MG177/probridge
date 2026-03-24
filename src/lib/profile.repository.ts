import { ObjectId } from 'mongodb';
import clientPromise from '@/lib/mongodb';

export type LanguageMode = 'english' | 'indonesian' | 'bilingual';

/** Latest Post Translator compose/generate state (MongoDB + API). */
export type PostTranslatorSnapshot = {
  draft: string;
  generatedText: string;
  languageMode: LanguageMode;
  idPercent: number;
  enPercent: number;
  applyPersona: boolean;
  updatedAt?: Date;
};

export const POST_TRANSLATOR_MAX_DRAFT = 12_000;
export const POST_TRANSLATOR_MAX_GENERATED = 12_000;

export type ProfileDocument = {
  userId: ObjectId;
  fullName?: string;
  currentRole?: string;
  industry?: string;
  country?: string;
  preferredLanguage?: string;
  bio?: string;
  experiences?: unknown[];
  languageMode?: LanguageMode;
  idPercent?: number;
  enPercent?: number;
  hasCompletedOnboarding?: boolean;
  postTranslator?: PostTranslatorSnapshot;
  updatedAt?: Date;
  createdAt?: Date;
};

const COLLECTION = 'profiles';

function db() {
  return clientPromise.then((c) => c.db());
}

export async function getProfileByUserId(
  userId: string,
): Promise<ProfileDocument | null> {
  let oid: ObjectId;
  try {
    oid = new ObjectId(userId);
  } catch {
    return null;
  }
  const database = await db();
  const doc = await database
    .collection<ProfileDocument>(COLLECTION)
    .findOne({ userId: oid });
  return doc;
}

export async function upsertProfile(
  userId: string,
  patch: Partial<
    Omit<ProfileDocument, 'userId' | 'createdAt' | 'updatedAt'>
  > & { hasCompletedOnboarding?: boolean },
): Promise<void> {
  const oid = new ObjectId(userId);
  const database = await db();
  const now = new Date();
  const { hasCompletedOnboarding, ...rest } = patch;
  const setDoc: Record<string, unknown> = {
    ...Object.fromEntries(
      Object.entries(rest).filter(([, v]) => v !== undefined),
    ),
    updatedAt: now,
  };
  if (hasCompletedOnboarding !== undefined) {
    setDoc.hasCompletedOnboarding = hasCompletedOnboarding;
  }
  await database.collection(COLLECTION).updateOne(
    { userId: oid },
    {
      $set: setDoc,
      $setOnInsert: { userId: oid, createdAt: now },
    },
    { upsert: true },
  );
}
