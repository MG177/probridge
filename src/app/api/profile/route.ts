import { auth } from '@/auth';
import {
  type LanguageMode,
  getProfileByUserId,
  upsertProfile,
} from '@/lib/profile.repository';
import { profileToClient } from '@/lib/profile.view';
import { NextResponse } from 'next/server';

const LANGUAGE_MODES: LanguageMode[] = [
  'english',
  'indonesian',
  'bilingual',
];

function asString(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined;
}

function asBoolean(v: unknown): boolean | undefined {
  return typeof v === 'boolean' ? v : undefined;
}

function asNumber(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const profile = await getProfileByUserId(session.user.id);
  return NextResponse.json({ profile: profileToClient(profile) });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  const patch: Parameters<typeof upsertProfile>[1] = {};

  const fullName = asString(b.fullName);
  if (fullName !== undefined) patch.fullName = fullName;

  const currentRole = asString(b.currentRole);
  if (currentRole !== undefined) patch.currentRole = currentRole;

  const industry = asString(b.industry);
  if (industry !== undefined) patch.industry = industry;

  const country = asString(b.country);
  if (country !== undefined) patch.country = country;

  const preferredLanguage = asString(b.preferredLanguage);
  if (preferredLanguage !== undefined) patch.preferredLanguage = preferredLanguage;

  const bio = asString(b.bio);
  if (bio !== undefined) patch.bio = bio;

  const lm = asString(b.languageMode);
  if (lm !== undefined) {
    if (!LANGUAGE_MODES.includes(lm as LanguageMode)) {
      return NextResponse.json(
        { error: 'Invalid languageMode' },
        { status: 400 },
      );
    }
    patch.languageMode = lm as LanguageMode;
  }

  const idPercent = asNumber(b.idPercent);
  if (idPercent !== undefined) patch.idPercent = Math.round(idPercent);

  const enPercent = asNumber(b.enPercent);
  if (enPercent !== undefined) patch.enPercent = Math.round(enPercent);

  const completed = asBoolean(b.hasCompletedOnboarding);
  if (completed !== undefined) patch.hasCompletedOnboarding = completed;

  if (Array.isArray(b.experiences)) {
    patch.experiences = b.experiences;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'No valid fields' }, { status: 400 });
  }

  const existing = await getProfileByUserId(session.user.id);
  const nextMode = (patch.languageMode ??
    existing?.languageMode ??
    'english') as LanguageMode;
  const nextId = patch.idPercent ?? existing?.idPercent ?? 50;
  const nextEn = patch.enPercent ?? existing?.enPercent ?? 50;
  if (nextMode === 'bilingual' && nextId + nextEn !== 100) {
    return NextResponse.json(
      { error: 'Bilingual percentages must sum to 100' },
      { status: 400 },
    );
  }

  await upsertProfile(session.user.id, patch);
  return NextResponse.json({ ok: true });
}
