import { auth } from '@/auth';
import { buildBioPrompt } from '@/lib/bio-prompt';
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
  const fullName = typeof b.fullName === 'string' ? b.fullName.trim() : '';
  const currentRole =
    typeof b.currentRole === 'string' ? b.currentRole.trim() : '';
  const industry = typeof b.industry === 'string' ? b.industry.trim() : '';
  const country = typeof b.country === 'string' ? b.country.trim() : '';
  const preferredLanguage =
    typeof b.preferredLanguage === 'string' ? b.preferredLanguage.trim() : '';
  const existingBio =
    typeof b.existingBio === 'string' ? b.existingBio.trim() : '';

  if (
    !fullName ||
    !currentRole ||
    !industry ||
    !country ||
    !preferredLanguage
  ) {
    return NextResponse.json(
      { error: 'Missing required profile fields' },
      { status: 400 },
    );
  }

  const languageMode = toLanguageMode(preferredLanguage);
  if (!MODES.includes(languageMode)) {
    return NextResponse.json(
      { error: 'Invalid languageMode' },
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

  const interviewQA = parseInterviewQAFromBody(b.interviewQA);

  const prompt = buildBioPrompt({
    fullName,
    currentRole,
    industry,
    country,
    languageMode,
    idPercent,
    enPercent,
    existingBio,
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
