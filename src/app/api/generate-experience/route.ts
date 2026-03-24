import { auth } from '@/auth';
import { buildExperiencePrompt } from '@/lib/experience-prompt';
import { parseInterviewQAFromBody } from '@/lib/interview';
import type { LanguageMode } from '@/lib/profile.repository';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

const MODES: LanguageMode[] = ['english', 'indonesian', 'bilingual'];

function toLanguageMode(preferredLanguage: string): LanguageMode {
  if (preferredLanguage === 'bilingual') return 'bilingual';
  if (preferredLanguage === 'id') return 'indonesian';
  if (preferredLanguage === 'en') return 'english';
  return 'bilingual';
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'AI is not configured (GEMINI_API_KEY).' },
      { status: 503 },
    );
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
  const companyName =
    typeof b.companyName === 'string' ? b.companyName.trim() : '';
  const roleTitle = typeof b.roleTitle === 'string' ? b.roleTitle.trim() : '';
  if (!companyName || !roleTitle) {
    return NextResponse.json(
      { error: 'companyName and roleTitle are required' },
      { status: 400 },
    );
  }

  const location = typeof b.location === 'string' ? b.location.trim() : '';
  const fromDate = typeof b.fromDate === 'string' ? b.fromDate.trim() : '';
  const toDate = typeof b.toDate === 'string' ? b.toDate.trim() : '';
  const employmentType =
    typeof b.employmentType === 'string' ? b.employmentType.trim() : '';

  const preferredLanguage =
    typeof b.preferredLanguage === 'string' ? b.preferredLanguage.trim() : '';
  if (!preferredLanguage) {
    return NextResponse.json(
      { error: 'preferredLanguage is required' },
      { status: 400 },
    );
  }

  const languageMode = toLanguageMode(preferredLanguage);
  if (!MODES.includes(languageMode)) {
    return NextResponse.json(
      { error: 'Invalid preferredLanguage' },
      { status: 400 },
    );
  }

  const idPercent =
    typeof b.idPercent === 'number' && Number.isFinite(b.idPercent)
      ? Math.round(b.idPercent)
      : 50;
  const enPercent =
    typeof b.enPercent === 'number' && Number.isFinite(b.enPercent)
      ? Math.round(b.enPercent)
      : 50;

  if (languageMode === 'bilingual' && idPercent + enPercent !== 100) {
    return NextResponse.json(
      { error: 'Bilingual percentages must sum to 100' },
      { status: 400 },
    );
  }

  const pc =
    b.profileContext && typeof b.profileContext === 'object'
      ? (b.profileContext as Record<string, unknown>)
      : {};

  const interviewQA = parseInterviewQAFromBody(b.interviewQA);

  const prompt = buildExperiencePrompt({
    experience: {
      companyName,
      roleTitle,
      location: location || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      employmentType: employmentType || undefined,
    },
    languageMode,
    idPercent,
    enPercent,
    profileFullName:
      typeof pc.fullName === 'string' ? pc.fullName.trim() : undefined,
    profileRole:
      typeof pc.currentRole === 'string' ? pc.currentRole.trim() : undefined,
    profileIndustry:
      typeof pc.industry === 'string' ? pc.industry.trim() : undefined,
    profileCountry:
      typeof pc.country === 'string' ? pc.country.trim() : undefined,
    interviewQA,
  });

  const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    if (!text?.trim()) {
      return NextResponse.json(
        { error: 'Empty response from model' },
        { status: 502 },
      );
    }
    return NextResponse.json({ text: text.trim() });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Generation failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
