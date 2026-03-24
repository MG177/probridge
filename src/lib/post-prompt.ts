import { formatInterviewContextForPrompt } from '@/lib/interview';
import type { InterviewQAPair } from '@/lib/interview';
import type { LanguageMode } from '@/lib/profile.repository';

export type PersonaContext = {
  fullName?: string;
  currentRole?: string;
  industry?: string;
  bio?: string;
};

/** Shared rules: output must paste cleanly into LinkedIn (no markdown, no fences). */
const LINKEDIN_READY = `LinkedIn-ready output (paste as-is):
- Structure: Strong opening line (hook: insight, sharp observation, or one focused question). Then 2–5 short paragraphs separated by a single blank line (mobile-scannable). Optional: one tight bullet list only if the draft clearly implies a list; max 5 bullets; no nested lists.
- Content angle: When the draft fits, steer toward one clear arc—(a) educational / sharing something you learned, (b) experience or behind-the-scenes (internship, project, competition, org work), or (c) opinion or perspective on a trend or career topic. Pick one primary angle; do not label sections ("Part 1:")—just write it.
- Voice: First person where natural; sound like a credible practitioner, not marketing copy. Avoid filler openers ("Excited to share", "Hot take:", "Unpopular opinion:" unless the draft explicitly asks for that tone). Avoid buzzword stacks and vague inspiration.
- Facts: Only use claims, numbers, names, and outcomes present in the user's draft or professional context. If the draft is thin, keep the post shorter and honest rather than inventing specifics.
- Length: Aim ~120–280 words unless the draft clearly needs shorter (e.g. a single announcement) or slightly longer (e.g. a short story arc)—stay within what the material supports.
- Formatting: Plain text only. No markdown (no **bold**, no # headers, no code fences). No labels like "Post:", "**POST**", or section headings—start directly with the hook line.
- Forward-looking detail: Do not add timelines, roadmaps, sprints, specific next steps, or commitments unless the user's draft or professional context already mentions them.
- Visuals: The output is text-only; do not promise images or carousels unless the draft asks for it. Optional one short closing line suggesting a carousel or image is fine only if the draft already mentions visuals.
- Hashtags: At most 3, only at the very end on their own line, only if they clearly help discovery for this topic; omit if none fit.
- Emoji: 0–2 total, only if they fit the industry/persona; default to none for conservative fields.
- Close: End with a concrete line when it fits—e.g. one question to invite comments (supports reply engagement), or a single clear takeaway—not a generic "Agree?" every time.`;

const MODE_RULES: Record<LanguageMode, string> = {
  english: `${LINKEDIN_READY}
Language: Professional English suitable for LinkedIn in global industries.`,
  indonesian: `${LINKEDIN_READY}
Language: Primarily Bahasa Indonesia in a natural Indonesian professional register. Do not force fully "pure" Indonesian if that sounds unnatural: use English loanwords and short workplace English where Indonesian professionals commonly do on LinkedIn. Prefer natural code-switching over stiff textbook tone.`,
  bilingual: `${LINKEDIN_READY}
Language: Mix Indonesian and English so the overall balance roughly matches the user's target split. Judge by words and how the post reads—not a strict Unicode character tally. Keep it readable and professional; use English where it reads naturally in mixed Indonesian workplace contexts.`,
};

function personaBlock(persona: PersonaContext | null | undefined): string {
  if (!persona) return '';
  const lines = [
    persona.fullName && `Name: ${persona.fullName}`,
    persona.currentRole && `Role: ${persona.currentRole}`,
    persona.industry && `Industry: ${persona.industry}`,
    persona.bio && `Bio (for voice only): ${persona.bio}`,
  ].filter(Boolean);
  if (lines.length === 0) return '';
  return `\nProfessional context (voice only, do not invent facts):\n${lines.join('\n')}\n`;
}

export type BuildPostPromptInput = {
  draft: string;
  languageMode: LanguageMode;
  idPercent?: number;
  enPercent?: number;
  persona?: PersonaContext | null;
  interviewQA?: InterviewQAPair[];
};

export function buildPostPrompt(input: BuildPostPromptInput): string {
  const modeRule = MODE_RULES[input.languageMode];
  let bilingualLine = '';
  if (input.languageMode === 'bilingual') {
    const idp = input.idPercent ?? 50;
    const enp = input.enPercent ?? 50;
    bilingualLine = `\nTarget approximate balance in the final post: ~${idp}% Indonesian vs ~${enp}% English by overall weight (words and how it reads—not a strict character count).\n`;
  }

  const persona = personaBlock(input.persona);
  const interviewBlock = formatInterviewContextForPrompt(
    input.interviewQA ?? [],
  );

  return `You turn rough notes into ONE polished LinkedIn post.

${modeRule}
${bilingualLine}${persona}${interviewBlock ? `\n${interviewBlock}\n` : ''}
User draft (raw notes):
---
${input.draft.trim()}
---

Respond with ONLY the post body text: no preamble, no title line, no markdown fences, no "Here is your post".`;
}
