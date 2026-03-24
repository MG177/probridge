import { auth } from '@/auth';
import {
  buildEvaluatorPrompt,
  parseEvaluatorJson,
} from '@/lib/interview-evaluator';
import type {
  ExperienceDraftContext,
  InterviewProfileContext,
  InterviewQAPair,
  InterviewType,
} from '@/lib/interview';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

const TYPES: InterviewType[] = ['bio', 'experience', 'post'];

function isInterviewType(v: unknown): v is InterviewType {
  return typeof v === 'string' && TYPES.includes(v as InterviewType);
}

function parsePairs(raw: unknown): InterviewQAPair[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out: InterviewQAPair[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const o = item as Record<string, unknown>;
    const q = typeof o.question === 'string' ? o.question.trim() : '';
    const a = typeof o.answer === 'string' ? o.answer.trim() : '';
    if (!q) return null;
    out.push({ question: q, answer: a });
  }
  return out;
}

function parseProfileContext(
  raw: unknown,
): InterviewProfileContext | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const pick = (k: string) =>
    typeof o[k] === 'string' ? (o[k] as string).trim() : undefined;
  return {
    fullName: pick('fullName'),
    currentRole: pick('currentRole'),
    industry: pick('industry'),
    country: pick('country'),
  };
}

function parseExperienceDraft(
  raw: unknown,
): ExperienceDraftContext | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const pick = (k: string) =>
    typeof o[k] === 'string' ? (o[k] as string).trim() : undefined;
  return {
    companyName: pick('companyName'),
    roleTitle: pick('roleTitle'),
    location: pick('location'),
  };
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
  const type = b.type;
  if (!isInterviewType(type)) {
    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  }

  const round =
    typeof b.round === 'number' && Number.isFinite(b.round)
      ? Math.floor(b.round)
      : NaN;
  if (round !== 1 && round !== 2) {
    return NextResponse.json(
      { error: 'round must be 1 or 2' },
      { status: 400 },
    );
  }

  const questionsAndAnswers = parsePairs(b.questionsAndAnswers);
  if (!questionsAndAnswers) {
    return NextResponse.json(
      {
        error:
          'questionsAndAnswers must be a non-empty array of { question, answer }',
      },
      { status: 400 },
    );
  }

  const profileContext = parseProfileContext(b.profileContext) ?? {};
  const experienceDraft =
    type === 'experience' ? parseExperienceDraft(b.experienceDraft) : undefined;

  const prompt = buildEvaluatorPrompt({
    type,
    round,
    questionsAndAnswers,
    profileContext,
    experienceDraft,
  });

  const modelName =
    process.env.GEMINI_EVALUATOR_MODEL ??
    process.env.GEMINI_MODEL ??
    'gemini-2.5-flash';

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = parseEvaluatorJson(text ?? '');
    return NextResponse.json(parsed);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Evaluation failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
