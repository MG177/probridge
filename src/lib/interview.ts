export type InterviewType = 'bio' | 'experience' | 'post';

export type InterviewQAPair = {
  question: string;
  answer: string;
};

export type InterviewProfileContext = {
  fullName?: string;
  currentRole?: string;
  industry?: string;
  country?: string;
};

export type ExperienceDraftContext = {
  companyName?: string;
  roleTitle?: string;
  location?: string;
};

const INITIAL_BIO: string[] = [
  'What do you do day-to-day in your role, and what part excites you most?',
  "What's one achievement or project you'd want someone reading your profile to know about?",
  'How would a close colleague describe your working style or strengths?',
];

const INITIAL_EXPERIENCE: string[] = [
  'What was your main responsibility in this role?',
  "What's the most impactful thing you accomplished here?",
  'What tools, methods, or skills did you use or develop?',
];

const INITIAL_POST: string[] = [
  "What's the main insight or message you want to share?",
  'Who are you writing this for — what audience should care?',
];

export function getInitialQuestions(type: InterviewType): string[] {
  switch (type) {
    case 'bio':
      return [...INITIAL_BIO];
    case 'experience':
      return [...INITIAL_EXPERIENCE];
    case 'post':
      return [...INITIAL_POST];
  }
}

/** Parses optional `interviewQA` from API JSON body; ignores invalid entries. */
export function parseInterviewQAFromBody(
  raw: unknown,
): InterviewQAPair[] | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (!Array.isArray(raw)) return undefined;
  const out: InterviewQAPair[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const q = typeof o.question === 'string' ? o.question.trim() : '';
    const a = typeof o.answer === 'string' ? o.answer.trim() : '';
    if (!q) continue;
    out.push({ question: q, answer: a });
  }
  return out.length ? out : undefined;
}

export function formatInterviewContextForPrompt(
  pairs: InterviewQAPair[],
): string {
  if (!pairs.length) return '';
  const lines = pairs
    .filter((p) => p.question.trim() && p.answer.trim())
    .map((p) => `Q: ${p.question.trim()}\nA: ${p.answer.trim()}`);
  if (!lines.length) return '';
  return `Interview context (use this to personalize the output; do not invent facts beyond what the user stated):
---
${lines.join('\n\n')}
---
`;
}
