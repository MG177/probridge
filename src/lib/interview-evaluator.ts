import type {
  ExperienceDraftContext,
  InterviewProfileContext,
  InterviewQAPair,
  InterviewType,
} from '@/lib/interview';

export type InterviewEvaluateResult = {
  sufficient: boolean;
  followUpQuestions: string[];
};

const TYPE_LABELS: Record<InterviewType, string> = {
  bio: 'LinkedIn profile About / bio',
  experience: 'LinkedIn work experience description',
  post: 'LinkedIn post',
};

export function buildEvaluatorPrompt(input: {
  type: InterviewType;
  round: number;
  questionsAndAnswers: InterviewQAPair[];
  profileContext: InterviewProfileContext;
  experienceDraft?: ExperienceDraftContext | null;
}): string {
  const qaBlock = input.questionsAndAnswers
    .map(
      (p) =>
        `Question: ${p.question}\nAnswer: ${p.answer || '(empty — treat as insufficient detail)'}`,
    )
    .join('\n\n---\n\n');

  const profileLines = [
    input.profileContext.fullName && `Name: ${input.profileContext.fullName}`,
    input.profileContext.currentRole &&
      `Role: ${input.profileContext.currentRole}`,
    input.profileContext.industry &&
      `Industry: ${input.profileContext.industry}`,
    input.profileContext.country && `Country: ${input.profileContext.country}`,
  ].filter(Boolean);

  /** "Differentiability": would another person with the same job title plausibly paste the same answers? */
  const bioSpecificGuidance =
    input.type === 'bio' && input.round === 1
      ? `
Bio-specific (round 1): The writer will produce **one short paragraph** (~120–450 chars). Your job is to ensure inputs are **personal enough** that the bio will not read like a template.

Pass the **differentiability test** before setting sufficient to true:
- Ask: "Could someone else with the same job title submit almost the same answers without lying?" If **yes**, the answers are still too generic → sufficient **false** and ask 1–3 follow-ups.
- Set sufficient to **true** only if there is at least **one** of: a named domain, problem, or user type they focus on; a specific tool, method, or stack they use; a concrete outcome, win, or situation they described (even qualitative); scope (team size, region, product area, customer type) they stated; a clear "why this work matters to them" in their own phrasing; or a short example/story that **could not** be swapped onto another profile unchanged.

Set sufficient to **false** when answers are empty, one-word, or mostly boilerplate ("drive growth", "lead cross-functional teams", "passionate about innovation") with **no** texture above.

Follow-ups: ask for **one** vivid, answerable thing—e.g. who they help day-to-day, one real thing they shipped or fixed, a tool they live in, or a sentence they'd say about their edge vs peers. Avoid generic "tell me more".
`
      : input.type === 'bio' && input.round === 2
        ? `
Bio-specific (round 2): Re-check **all** Q&A so far (round 1 + follow-ups). If the combined answers now pass the differentiability test above, set sufficient **true**. If they are **still** only generic job-title language with no new texture in this round, set sufficient **false** and ask **one** sharp follow-up (round 3 is the last chance in-app).
`
        : '';

  const experienceSpecificGuidance =
    input.type === 'experience' && input.round === 1
      ? `
Experience-specific (round 1): Set sufficient **true** only if answers include **specific** work (what they owned, built, improved, or measured)—not only duty labels. If answers could describe any hire in that title at any company, set **false** and ask for one concrete outcome, stakeholder type, or tool/process tied to **this** role.
`
      : input.type === 'experience' && input.round === 2
        ? `
Experience-specific (round 2): If cumulative Q&A now has at least one concrete accomplishment or scope detail, set sufficient **true**; otherwise **false** with one targeted question.
`
        : '';

  const postSpecificGuidance =
    input.type === 'post' && input.round === 1
      ? `
Post-specific (round 1): Set sufficient **true** only if there is a **clear** intended message or story plus some sense of **audience** or **why now**—not just a topic name. If the draft angle could be any LinkedIn hot take, set **false** and ask what happened, what they learned, or who should care and why.
`
      : input.type === 'post' && input.round === 2
        ? `
Post-specific (round 2): If combined answers nail a specific angle or personal stake, set sufficient **true**; else **false** with one follow-up.
`
        : '';

  const typeRoundGuidance = [
    bioSpecificGuidance,
    experienceSpecificGuidance,
    postSpecificGuidance,
  ]
    .filter(Boolean)
    .join('\n');

  let expBlock = '';
  if (input.type === 'experience' && input.experienceDraft) {
    const d = input.experienceDraft;
    const bits = [
      d.companyName && `Company: ${d.companyName}`,
      d.roleTitle && `Title: ${d.roleTitle}`,
      d.location && `Location: ${d.location}`,
    ].filter(Boolean);
    if (bits.length) {
      expBlock = `\nRole being described:\n${bits.join('\n')}\n`;
    }
  }

  return `You are evaluating whether the user has given enough **distinctive, personal** information to write a ${TYPE_LABELS[input.type]} that does **not** read like a generic template.

Goal: **voice + specifics**—enough that a writer could mirror *this* person, not *a* person in that role.

Interview round completed: ${input.round} (max 2 evaluation rounds before the app may force generation).
${typeRoundGuidance}
Known profile context (may be partial):
${profileLines.length ? profileLines.join('\n') : '(none)'}
${expBlock}
Q&A so far:
${qaBlock}

Global rules:
- Default **skeptical of boilerplate**. Phrases that could appear on thousands of profiles (without added detail) do **not** count as sufficient.
- Set sufficient to **true** when answers pass the type-specific bar above (or the implied bar for this type if no block applies).
- Set sufficient to **false** when content is vague, interchangeable, or could apply to anyone with the same job title—then ask 1–3 **targeted** follow-ups that force one concrete, personal answer.
- Do not repeat or paraphrase questions already asked above.
- followUpQuestions: at most 3 strings; short, one sentence each; **specific** (name a dimension: audience, metric, tool, story, contrast with peers).
- Output ONLY valid JSON matching this shape (no markdown, no code fences):
{"sufficient": boolean, "followUpQuestions": string[]}`;
}

export function parseEvaluatorJson(text: string): InterviewEvaluateResult {
  const fallback: InterviewEvaluateResult = {
    sufficient: true,
    followUpQuestions: [],
  };
  const trimmed = text?.trim();
  if (!trimmed) return fallback;
  try {
    const raw = JSON.parse(trimmed) as unknown;
    if (!raw || typeof raw !== 'object') return fallback;
    const o = raw as Record<string, unknown>;
    const sufficient = o.sufficient === true;
    const fq = o.followUpQuestions;
    if (!Array.isArray(fq)) {
      return sufficient
        ? { sufficient: true, followUpQuestions: [] }
        : fallback;
    }
    let followUpQuestions = fq
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map((s) => s.trim())
      .slice(0, 3);
    if (!sufficient && followUpQuestions.length === 0) {
      followUpQuestions = [
        'What is one specific thing you did, built, or changed recently that you could describe in a single sentence—something a peer with the same title might not have done?',
      ];
    }
    return { sufficient, followUpQuestions };
  } catch {
    return fallback;
  }
}
