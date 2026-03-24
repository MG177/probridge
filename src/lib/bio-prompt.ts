import { formatInterviewContextForPrompt } from '@/lib/interview';
import type { InterviewQAPair } from '@/lib/interview';
import type { LanguageMode } from '@/lib/profile.repository';

type BioPromptInput = {
  fullName: string;
  currentRole: string;
  industry: string;
  country: string;
  languageMode: LanguageMode;
  idPercent?: number;
  enPercent?: number;
  existingBio?: string;
  interviewQA?: InterviewQAPair[];
};

const INDUSTRY_LABELS: Record<string, string> = {
  tech: 'Technology & Software',
  finance: 'Finance & Banking',
  healthcare: 'Healthcare',
  creative: 'Creative & Design',
  marketing: 'Marketing & Advertising',
};

const COUNTRY_LABELS: Record<string, string> = {
  us: 'United States',
  id: 'Indonesia',
};

const BIO_STYLE_RULES = `Bio quality bar (LinkedIn "About" — paste-ready plain text):
- Length and shape: Match how many real LinkedIn bios look—usually **one tight paragraph** (sometimes two only if the user gave two distinct ideas worth separating). Default to **a single flowing paragraph**. Do not stretch into a long multi-section essay.
- Target length: **~120–450 characters** as a norm (~2–4 short sentences). Only go toward the upper end if the interview answers or existing draft clearly justify more; never pad to hit a length.
- In one paragraph, weave together (without labeling parts): who you are / what you do, what makes you credible or different (only from provided context), and—if it fits naturally—a light nod to strengths, tools, or audience. Weave discoverability keywords **inline** (no separate "Skills:" line or keyword dump).
- Hook: start strong in the first sentence using only what the user or profile already supports (no invented metrics or employers).
- If the profile reads as early-career or student/new grad, keep the same compact one-paragraph shape; only use major/school/etc. when the user or draft already mentioned them.
- Impact: action-led phrasing; use numbers **only** if the user already gave them; otherwise stay qualitative and honest.
- Voice: credible practitioner, not marketing hype. Avoid generic filler ("passionate", "results-driven", "synergy") unless grounded by something concrete they said.
- Prefer first person ("I ...") when natural.
- Do not invent employers, achievements, degrees, tools, metrics, certifications, titles, or years of experience.
- Output plain text only. No headings, no markdown, no quotes, no emojis, no hashtags.`;

const MODE_RULES: Record<LanguageMode, string> = {
  english:
    'Language: Natural professional English suitable for a LinkedIn profile bio.',
  indonesian:
    'Language: Primarily Bahasa Indonesia in a natural professional register. Use short workplace English terms only where that sounds more authentic in Indonesian professional context.',
  bilingual:
    'Language: Professional bilingual Indonesian-English with natural code-switching. Keep the mix close to the requested split by overall weight (how it reads and word mix), not strict Unicode character counting.',
};

function labelFor(
  value: string,
  map: Record<string, string>,
  fallbackLabel: string,
): string {
  return (map[value] ?? value) || fallbackLabel;
}

export function buildBioPrompt(input: BioPromptInput): string {
  const industry = labelFor(input.industry, INDUSTRY_LABELS, 'General');
  const country = labelFor(input.country, COUNTRY_LABELS, 'Unspecified');
  const modeRule = MODE_RULES[input.languageMode];

  let bilingualLine = '';
  if (input.languageMode === 'bilingual') {
    const idp = input.idPercent ?? 50;
    const enp = input.enPercent ?? 50;
    bilingualLine = `Target approximate language balance: ~${idp}% Indonesian and ~${enp}% English by overall weight (approximate, keep it natural).`;
  }

  const existingBio = input.existingBio?.trim();
  const existingBioBlock = existingBio
    ? `\nCurrent user bio draft (refine or expand while preserving intent):\n---\n${existingBio}\n---`
    : '';

  const interviewBlock = formatInterviewContextForPrompt(
    input.interviewQA ?? [],
  );

  return `You are writing ONE professional profile bio for a networking profile.
${BIO_STYLE_RULES}
- ${modeRule}
${bilingualLine}
${interviewBlock}
User profile context:
- Full name: ${input.fullName}
- Current role: ${input.currentRole}
- Industry: ${industry}
- Country: ${country}
${existingBioBlock}
`;
}
