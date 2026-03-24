import { formatInterviewContextForPrompt } from '@/lib/interview';
import type { InterviewQAPair } from '@/lib/interview';
import type { LanguageMode } from '@/lib/profile.repository';

export type ExperienceFieldsInput = {
  companyName: string;
  roleTitle: string;
  location?: string;
  fromDate?: string;
  toDate?: string;
  employmentType?: string;
};

export type ExperiencePromptInput = {
  experience: ExperienceFieldsInput;
  languageMode: LanguageMode;
  idPercent?: number;
  enPercent?: number;
  profileFullName?: string;
  profileRole?: string;
  profileIndustry?: string;
  profileCountry?: string;
  interviewQA?: InterviewQAPair[];
};

const EXPERIENCE_RULES = `LinkedIn experience description (paste-ready plain text):
- Write 3–6 short lines. Each line should start with an action verb where natural (Managed, Built, Led, Drove, etc.).
- Prefer outcome-oriented phrasing; use numbers or metrics ONLY if the user or interview context already provided them—never invent metrics.
- Ground every claim in the role context and interview answers; do not fabricate employers, projects, tools, or certifications.
- Voice: credible practitioner; avoid buzzword stacks and empty adjectives.
- Format: plain text only. No markdown, no headings, no hashtags. You may use a single blank line between logical groups if it improves readability.
- Do not include the company name or job title as a header unless the user context is empty (the UI already shows title/company).`;

const MODE_RULES: Record<LanguageMode, string> = {
  english:
    'Language: Natural professional English suitable for a LinkedIn experience section.',
  indonesian:
    'Language: Primarily Bahasa Indonesia in a natural professional register. Use short workplace English terms only where that sounds authentic.',
  bilingual:
    'Language: Professional bilingual Indonesian-English with natural code-switching. Keep the mix close to the requested split by overall weight.',
};

export function buildExperiencePrompt(input: ExperiencePromptInput): string {
  const modeRule = MODE_RULES[input.languageMode];
  let bilingualLine = '';
  if (input.languageMode === 'bilingual') {
    const idp = input.idPercent ?? 50;
    const enp = input.enPercent ?? 50;
    bilingualLine = `Target approximate language balance: ~${idp}% Indonesian and ~${enp}% English by overall weight (approximate, keep it natural).\n`;
  }

  const { experience: exp } = input;
  const roleBlock = [
    `Role title: ${exp.roleTitle}`,
    `Company: ${exp.companyName}`,
    exp.location && `Location: ${exp.location}`,
    exp.employmentType && `Employment type: ${exp.employmentType}`,
    exp.fromDate && `Start: ${exp.fromDate}`,
    exp.toDate && `End: ${exp.toDate}`,
  ]
    .filter(Boolean)
    .join('\n');

  const profileBits = [
    input.profileFullName && `Profile name (context): ${input.profileFullName}`,
    input.profileRole &&
      `Profile headline role (context): ${input.profileRole}`,
    input.profileIndustry && `Industry (context): ${input.profileIndustry}`,
    input.profileCountry && `Country (context): ${input.profileCountry}`,
  ]
    .filter(Boolean)
    .join('\n');

  const interviewBlock = formatInterviewContextForPrompt(
    input.interviewQA ?? [],
  );

  return `You write ONE experience description for a LinkedIn profile.

${EXPERIENCE_RULES}
- ${modeRule}
${bilingualLine}
${interviewBlock}
Role to describe:
${roleBlock}
${profileBits ? `\nAdditional profile context (do not contradict):\n${profileBits}\n` : ''}

Respond with ONLY the description body: no preamble, no markdown fences, no "Here is".`;
}
