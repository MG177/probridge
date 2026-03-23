import { auth } from '@/auth';
import { buildPostPrompt } from '@/lib/post-prompt';
import { getProfileByUserId } from '@/lib/profile.repository';
import type { LanguageMode } from '@/lib/profile.repository';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

const MODES: LanguageMode[] = ['english', 'indonesian', 'bilingual'];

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
  const draft = typeof b.draft === 'string' ? b.draft.trim() : '';
  if (!draft) {
    return NextResponse.json(
      { error: 'Draft text is required' },
      { status: 400 },
    );
  }

  const languageMode = b.languageMode as LanguageMode | undefined;
  if (!languageMode || !MODES.includes(languageMode)) {
    return NextResponse.json(
      { error: 'Invalid languageMode' },
      { status: 400 },
    );
  }

  let idPercent =
    typeof b.idPercent === 'number' && Number.isFinite(b.idPercent)
      ? Math.round(b.idPercent)
      : 50;
  let enPercent =
    typeof b.enPercent === 'number' && Number.isFinite(b.enPercent)
      ? Math.round(b.enPercent)
      : 50;

  if (languageMode === 'bilingual' && idPercent + enPercent !== 100) {
    return NextResponse.json(
      { error: 'Bilingual percentages must sum to 100' },
      { status: 400 },
    );
  }

  const applyPersona = b.applyPersona === true;
  let persona: Parameters<typeof buildPostPrompt>[0]['persona'];
  if (applyPersona) {
    const profile = await getProfileByUserId(session.user.id);
    if (profile) {
      persona = {
        fullName: profile.fullName,
        currentRole: profile.currentRole,
        industry: profile.industry,
        bio: profile.bio,
      };
    }
  }

  const prompt = buildPostPrompt({
    draft,
    languageMode,
    idPercent,
    enPercent,
    persona,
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
