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

const BIO_STYLE_RULES = `Bio quality bar:
- Write for a LinkedIn-style "About" section (paste-ready plain text), not a resume bullet list.
- Voice: credible practitioner tone, not marketing hype.
- Avoid generic filler and buzzword stacks (e.g. "passionate", "results-driven", "synergy", "hard worker") unless grounded by concrete context.
- Prefer first person ("I ...") when natural for profile bios.
- Structure: 2-4 compact sentences in one paragraph; optional final sentence can invite relevant collaboration/conversation.
- Content priority: current role + domain, how this person creates value, key strengths/work style.
- Do not invent employers, achievements, degrees, tools, metrics, certifications, titles, or years of experience.
- Keep it concise: target ~280-700 characters unless the provided draft is clearly shorter/longer.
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

  return `You are writing ONE professional profile bio for a networking profile.
${BIO_STYLE_RULES}
- ${modeRule}
${bilingualLine}

User profile context:
- Full name: ${input.fullName}
- Current role: ${input.currentRole}
- Industry: ${industry}
- Country: ${country}
${existingBioBlock}
`;
}
