'use client';

import {
  useState,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
} from 'react';
import { useSession } from 'next-auth/react';
import GenerationInterviewModal from '@/components/GenerationInterviewModal';
import { hasProfileContent } from '@/lib/hasProfileContent';
import type { InterviewQAPair } from '@/lib/interview';
import type { LanguageMode } from '@/lib/profile.repository';
import type { PostTranslatorClientView } from '@/lib/profile.view';

type MobilePanel = 'compose' | 'preview';

type Props = {
  userData: Record<string, unknown> | null;
  hydrated: boolean;
};

function postTranslatorHydrateKey(
  userData: Record<string, unknown> | null,
): string {
  if (!userData) return '';
  const pt = userData.postTranslator as
    | PostTranslatorClientView
    | null
    | undefined;
  return JSON.stringify({
    d: pt?.draft,
    g: pt?.generatedText,
    lm: pt?.languageMode,
    id: pt?.idPercent,
    en: pt?.enPercent,
    ap: pt?.applyPersona,
    plm: userData.languageMode,
    pid: userData.idPercent,
    pen: userData.enPercent,
  });
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const a = parts[0][0];
  const b = parts[parts.length - 1][0];
  return `${a}${b}`.toUpperCase();
}

export default function DashboardPostTranslatorSection({
  userData,
  hydrated,
}: Props) {
  const { data: session } = useSession();
  const tabComposeId = useId();
  const tabPreviewId = useId();
  const panelComposeId = useId();
  const panelPreviewId = useId();
  const composeFieldId = useId();
  const composeHintId = useId();
  const personaHeadingId = useId();
  const personaHintId = useId();
  const personaUnavailableId = useId();
  const langGroupId = useId();

  const [isGenerated, setIsGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState('');
  const [languageMode, setLanguageMode] = useState<LanguageMode>('english');
  const [idPercent, setIdPercent] = useState(70);
  const [enPercent, setEnPercent] = useState(30);
  const [generatedText, setGeneratedText] = useState('');
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [applyPersona, setApplyPersona] = useState(true);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>('compose');
  const [postInterviewOpen, setPostInterviewOpen] = useState(false);
  const [previewAvatarFailed, setPreviewAvatarFailed] = useState(false);

  const serverSnapshotRef = useRef<string | null>(null);
  const persistRef = useRef({
    draft,
    generatedText,
    languageMode,
    idPercent,
    enPercent,
    applyPersona,
  });
  persistRef.current = {
    draft,
    generatedText,
    languageMode,
    idPercent,
    enPercent,
    applyPersona,
  };

  const hydrateKey = useMemo(
    () => postTranslatorHydrateKey(userData),
    [userData],
  );

  const oauthAvatarUrl =
    typeof session?.user?.image === 'string' ? session.user.image.trim() : '';
  const showOAuthAvatar = oauthAvatarUrl.length > 0 && !previewAvatarFailed;

  useEffect(() => {
    setPreviewAvatarFailed(false);
  }, [oauthAvatarUrl]);

  useLayoutEffect(() => {
    if (!hydrated || !userData) return;
    const pt = userData.postTranslator as
      | PostTranslatorClientView
      | null
      | undefined;
    if (pt && typeof pt === 'object') {
      const lm =
        pt.languageMode === 'english' ||
        pt.languageMode === 'indonesian' ||
        pt.languageMode === 'bilingual'
          ? pt.languageMode
          : 'english';
      const idP = typeof pt.idPercent === 'number' ? pt.idPercent : 50;
      const enP = typeof pt.enPercent === 'number' ? pt.enPercent : 50;
      setDraft(pt.draft ?? '');
      setGeneratedText(pt.generatedText ?? '');
      setIsGenerated(Boolean((pt.generatedText ?? '').trim()));
      setLanguageMode(lm);
      setIdPercent(idP);
      setEnPercent(enP);
      setApplyPersona(pt.applyPersona === true);
      serverSnapshotRef.current = JSON.stringify({
        draft: pt.draft ?? '',
        generatedText: pt.generatedText ?? '',
        languageMode: lm,
        idPercent: idP,
        enPercent: enP,
        applyPersona: pt.applyPersona === true,
      });
      return;
    }
    const m = userData.languageMode as LanguageMode | undefined;
    const profileLm: LanguageMode =
      m === 'english' || m === 'indonesian' || m === 'bilingual'
        ? m
        : 'english';
    const pid =
      typeof userData.idPercent === 'number' ? userData.idPercent : 50;
    const pen =
      typeof userData.enPercent === 'number' ? userData.enPercent : 50;
    setLanguageMode(profileLm);
    setIdPercent(pid);
    setEnPercent(pen);
    setDraft('');
    setGeneratedText('');
    setIsGenerated(false);
    const hasP = hasProfileContent(userData);
    setApplyPersona(hasP);
    serverSnapshotRef.current = JSON.stringify({
      draft: '',
      generatedText: '',
      languageMode: profileLm,
      idPercent: pid,
      enPercent: pen,
      applyPersona: hasP,
    });
  }, [hydrated, hydrateKey]);

  const hasProfile = hasProfileContent(userData);

  useEffect(() => {
    if (!hasProfile) setApplyPersona(false);
  }, [hasProfile]);

  useEffect(() => {
    if (!hydrated || !userData) return;
    const serial = JSON.stringify(persistRef.current);
    if (serial === serverSnapshotRef.current) return;
    const t = window.setTimeout(() => {
      const cur = persistRef.current;
      const next = JSON.stringify(cur);
      if (next === serverSnapshotRef.current) return;
      void (async () => {
        const res = await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ postTranslator: cur }),
        });
        if (res.ok) {
          serverSnapshotRef.current = next;
        }
      })();
    }, 500);
    return () => window.clearTimeout(t);
  }, [
    hydrated,
    userData,
    draft,
    generatedText,
    languageMode,
    idPercent,
    enPercent,
    applyPersona,
  ]);

  useEffect(() => {
    if (isGenerated) setMobilePanel('preview');
  }, [isGenerated]);

  function setBilingualSplit(nextId: number) {
    const clamped = Math.max(0, Math.min(100, nextId));
    setIdPercent(clamped);
    setEnPercent(100 - clamped);
  }

  function openPostInterview() {
    if (isGenerating) return;
    if (!draft.trim()) {
      setGenerateError('Add some draft text first.');
      return;
    }
    if (languageMode === 'bilingual' && idPercent + enPercent !== 100) {
      setGenerateError('Indonesian and English percentages must sum to 100.');
      return;
    }
    setGenerateError(null);
    setPostInterviewOpen(true);
  }

  async function executePostGenerate(qa: InterviewQAPair[]) {
    if (isGenerating) return;
    setGenerateError(null);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft,
          languageMode,
          idPercent,
          enPercent,
          applyPersona: hasProfile && applyPersona,
          ...(qa.length > 0 ? { interviewQA: qa } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        error?: string;
      };
      if (!res.ok) {
        setGenerateError(data.error || 'Could not generate post.');
        return;
      }
      if (!data.text) {
        setGenerateError('Empty response.');
        return;
      }
      setGeneratedText(data.text);
      setIsGenerated(true);
      serverSnapshotRef.current = JSON.stringify({
        draft,
        generatedText: data.text,
        languageMode,
        idPercent,
        enPercent,
        applyPersona,
      });
    } catch {
      setGenerateError('Network error. Try again.');
    } finally {
      setIsGenerating(false);
    }
  }

  const userName = (userData?.fullName as string | undefined) || 'Your Name';
  const userRole =
    (userData?.currentRole as string | undefined) || 'Product Strategy Lead';

  const previewCard = (
    <div className="glass-card rounded-2xl p-4 sm:p-6 border border-outline-variant/20 lg:sticky lg:top-24">
      <div className="flex items-center justify-between mb-6 gap-2 flex-wrap">
        <h2 className="font-headline font-bold text-on-surface flex items-center gap-2 text-lg">
          <span className="material-symbols-outlined text-sm" aria-hidden>
            visibility
          </span>
          Live Preview
        </h2>
        {isGenerated && (
          <div className="flex gap-2">
            <span className="px-3 py-1 bg-tertiary-container/10 text-tertiary-container text-[10px] font-extrabold rounded-full flex items-center gap-1 uppercase tracking-widest">
              <span className="material-symbols-outlined text-[12px]">
                auto_fix_high
              </span>
              AI-OPTIMIZED
            </span>
          </div>
        )}
      </div>

      {!isGenerated ? (
        <div className="flex flex-col items-center justify-center py-12 sm:py-16 px-4 text-center border-2 border-dashed border-outline-variant/30 rounded-xl bg-surface-container-lowest/50">
          <div className="w-16 h-16 bg-surface-container rounded-full flex items-center justify-center mb-4 text-outline">
            <span className="material-symbols-outlined text-3xl" aria-hidden>
              edit_document
            </span>
          </div>
          <p className="font-headline font-bold text-on-surface text-lg mb-2">
            No preview yet
          </p>
          <p className="text-sm text-on-surface-variant max-w-[280px]">
            <span className="lg:hidden">
              Share your thoughts and tap generate to see your AI-optimized
              professional post.
            </span>
            <span className="hidden lg:inline">
              Share your thoughts on the left and click generate to see your
              AI-optimized professional post.
            </span>
          </p>
          <button
            type="button"
            className="lg:hidden mt-6 min-h-[44px] px-5 rounded-xl bg-primary-container text-on-primary font-headline font-bold text-sm shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest/50"
            onClick={() => setMobilePanel('compose')}
          >
            Go to compose
          </button>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl p-4 sm:p-6 border border-surface-container shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              {showOAuthAvatar ? (
                <img
                  src={oauthAvatarUrl}
                  alt=""
                  width={40}
                  height={40}
                  className="w-10 h-10 rounded-full object-cover shrink-0 bg-surface-container"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewAvatarFailed(true)}
                />
              ) : (
                <div
                  className="w-10 h-10 rounded-full shrink-0 bg-primary/15 text-primary flex items-center justify-center text-sm font-headline font-bold tracking-tight"
                  aria-hidden
                >
                  {initialsFromName(userName)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">
                  {userName}
                </p>
                <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold truncate">
                  {userRole}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-on-surface font-body leading-relaxed text-sm whitespace-pre-wrap">
              {generatedText}
            </div>

            <div className="pt-4 border-t border-surface-container flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
              <div className="flex gap-4">
                <button
                  type="button"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:text-primary transition-colors"
                  aria-label="Like"
                >
                  <span className="material-symbols-outlined text-outline text-lg">
                    thumb_up
                  </span>
                </button>
                <button
                  type="button"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:text-primary transition-colors"
                  aria-label="Comment"
                >
                  <span className="material-symbols-outlined text-outline text-lg">
                    comment
                  </span>
                </button>
                <button
                  type="button"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:text-primary transition-colors"
                  aria-label="Share"
                >
                  <span className="material-symbols-outlined text-outline text-lg">
                    share
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (generatedText)
                    void navigator.clipboard.writeText(generatedText);
                }}
                className="text-primary text-xs font-bold hover:bg-primary/5 px-3 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-1 min-h-[44px] self-start sm:self-auto"
              >
                <span className="material-symbols-outlined text-xs">
                  content_copy
                </span>
                Copy Content
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-surface-container-low/50 p-3 sm:p-4 rounded-xl border border-outline-variant/10">
              <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest mb-2">
                Tone Analysis
              </p>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-lg shrink-0">
                  verified
                </span>
                <span className="text-sm font-bold text-on-surface">
                  Professional
                </span>
              </div>
            </div>
            <div className="bg-surface-container-low/50 p-3 sm:p-4 rounded-xl border border-outline-variant/10">
              <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest mb-2">
                Reach Potential
              </p>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-lg shrink-0">
                  trending_up
                </span>
                <span className="text-sm font-bold text-on-surface">
                  Optimized
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <>
      <div className="px-4 sm:px-6 lg:px-10 py-8 sm:py-12 max-w-6xl mx-auto border-t border-outline-variant/10">
        <section className="mb-6 lg:mb-10">
          <div className="space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-xs" aria-hidden>
                bolt
              </span>
              Translator
            </div>
            <div>
              <h2 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-extrabold text-on-surface tracking-tight leading-[1.1]">
                Post Translator
              </h2>
              <p className="text-on-surface-variant font-body text-base sm:text-lg mt-2 max-w-[65ch]">
                Transform your daily observations into high-impact professional
                narratives.
              </p>
            </div>
          </div>
        </section>

        <div
          className="lg:hidden mb-4"
          role="tablist"
          aria-label="Composer and preview"
        >
          <div className="flex rounded-xl bg-surface-container-high/80 p-1 border border-outline-variant/20">
            <button
              type="button"
              id={tabComposeId}
              role="tab"
              aria-selected={mobilePanel === 'compose'}
              aria-controls={panelComposeId}
              className={`flex-1 min-h-[44px] rounded-lg text-sm font-headline font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset ${mobilePanel === 'compose' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant'}`}
              onClick={() => setMobilePanel('compose')}
            >
              Compose
            </button>
            <button
              type="button"
              id={tabPreviewId}
              role="tab"
              aria-selected={mobilePanel === 'preview'}
              aria-controls={panelPreviewId}
              className={`flex-1 min-h-[44px] rounded-lg text-sm font-headline font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset ${mobilePanel === 'preview' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant'}`}
              onClick={() => setMobilePanel('preview')}
            >
              Preview
            </button>
          </div>
        </div>

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {isGenerating ? 'Generating your post.' : ''}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div
            id={panelComposeId}
            role="region"
            aria-label="Compose post"
            className={`lg:col-span-7 space-y-6 sm:space-y-8 ${mobilePanel === 'preview' ? 'max-lg:hidden' : 'max-lg:block'} lg:block`}
          >
            <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-6 lg:p-8 shadow-[0_20px_50px_rgba(0,78,153,0.08)] border border-outline-variant/15 relative overflow-hidden">
              <div
                className="absolute top-0 left-0 w-1 h-full bg-primary"
                aria-hidden
              />
              <div className="space-y-6">
                <div className="space-y-3">
                  <label
                    htmlFor={composeFieldId}
                    className="font-headline font-bold text-lg sm:text-xl text-on-surface flex items-center gap-2"
                  >
                    <span
                      className="material-symbols-outlined text-primary shrink-0"
                      aria-hidden
                    >
                      edit_note
                    </span>
                    What&apos;s on your mind today?
                  </label>
                  <textarea
                    id={composeFieldId}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="w-full min-h-[180px] sm:min-h-[220px] bg-surface-container-low/30 rounded-xl border-none focus:ring-2 focus:ring-primary/40 focus-visible:ring-2 focus-visible:ring-primary/50 text-base sm:text-lg p-4 sm:p-6 resize-none placeholder:text-outline-variant transition-[box-shadow] outline-none text-on-surface"
                    placeholder="I just finished a 3-hour strategy session about our AI roadmap. We decided to prioritize ethical guardrails over speed..."
                    aria-describedby={composeHintId}
                    autoComplete="off"
                  />
                  <p
                    id={composeHintId}
                    className="text-xs text-on-surface-variant font-body"
                  >
                    Draft in your own words. Generate creates a polished
                    LinkedIn-style post in the preview.
                  </p>
                </div>

                <fieldset
                  className="space-y-3 rounded-xl border border-outline-variant/15 p-4 bg-surface-container-low/20"
                  aria-labelledby={`${langGroupId}-legend`}
                >
                  <legend
                    id={`${langGroupId}-legend`}
                    className="font-headline font-bold text-sm text-on-surface px-1"
                  >
                    Post language (this generation)
                  </legend>
                  <p className="text-xs text-on-surface-variant -mt-1">
                    Overrides saved profile defaults for this run only.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['english', 'English'],
                        ['indonesian', 'Indonesian'],
                        ['bilingual', 'Bilingual'],
                      ] as const
                    ).map(([value, label]) => (
                      <label
                        key={value}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold cursor-pointer transition-colors ${
                          languageMode === value
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-outline-variant/30 text-on-surface-variant hover:border-outline-variant/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="languageMode"
                          value={value}
                          checked={languageMode === value}
                          onChange={() => setLanguageMode(value)}
                          className="sr-only"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  {languageMode === 'bilingual' && (
                    <div className="space-y-4 pt-2">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-sm font-medium text-on-surface">
                          Indonesian{' '}
                          <span className="tabular-nums text-primary">
                            ~{idPercent}%
                          </span>
                        </span>
                        <span className="text-sm font-medium text-on-surface">
                          English{' '}
                          <span className="tabular-nums text-on-surface-variant">
                            ~{enPercent}%
                          </span>
                        </span>
                      </div>
                      <div>
                        <label
                          htmlFor={`${langGroupId}-mix`}
                          className="sr-only"
                        >
                          Mix between Indonesian and English for this generation
                          (approximate character balance)
                        </label>
                        <input
                          id={`${langGroupId}-mix`}
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={idPercent}
                          onChange={(e) =>
                            setBilingualSplit(Number(e.target.value) || 0)
                          }
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={idPercent}
                          aria-valuetext={`${idPercent}% Indonesian, ${enPercent}% English`}
                          className="w-full h-2 rounded-full bg-outline-variant/25 accent-primary cursor-pointer"
                        />
                      </div>
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        Approximate character balance for this run (always sums
                        to 100%).
                      </p>
                    </div>
                  )}
                </fieldset>

                {generateError && (
                  <div
                    className="rounded-xl bg-error-container/30 text-error px-4 py-3 text-sm"
                    role="alert"
                  >
                    {generateError}
                  </div>
                )}

                <div
                  className={`flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between py-5 border-t border-surface-container-high transition-opacity ${
                    !hasProfile ? 'opacity-50' : ''
                  }`}
                  aria-disabled={!hasProfile}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="bg-tertiary-container/10 p-2.5 rounded-xl shrink-0">
                      <span
                        className={`material-symbols-outlined text-tertiary-container ${!hasProfile ? 'opacity-70' : ''}`}
                        aria-hidden
                      >
                        psychology
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p
                        id={personaHeadingId}
                        className="font-headline font-bold text-on-surface leading-tight"
                      >
                        Apply Personal Persona
                      </p>
                      <p
                        id={personaHintId}
                        className="text-xs text-on-surface-variant font-body mt-0.5"
                      >
                        Maintain your unique professional voice
                      </p>
                      {!hasProfile && (
                        <p className="text-xs text-outline-variant font-body mt-1.5">
                          Add profile data first — persona needs your voice
                          context.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-end sm:justify-end sm:shrink-0 sm:pt-1">
                    <label
                      className={`relative inline-flex items-center gap-3 ${hasProfile ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                    >
                      <input
                        type="checkbox"
                        role="switch"
                        className="sr-only peer"
                        checked={hasProfile && applyPersona}
                        disabled={!hasProfile}
                        onChange={(e) => setApplyPersona(e.target.checked)}
                        aria-labelledby={personaHeadingId}
                        aria-describedby={
                          !hasProfile
                            ? `${personaHintId} ${personaUnavailableId}`
                            : personaHintId
                        }
                      />
                      <div
                        className="relative box-border h-7 w-[52px] shrink-0 rounded-full border border-outline-variant/35 bg-surface-container-high shadow-[inset_0_1px_3px_rgba(0,30,80,0.1)] transition-[background-color,box-shadow,border-color] duration-200 ease-out peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface-container-lowest peer-checked:border-primary/70 peer-checked:bg-primary peer-checked:shadow-[inset_0_1px_2px_rgba(0,0,0,0.18),inset_0_0_0_1px_rgba(255,255,255,0.1),0_0_14px_rgba(10,102,194,0.28)] after:pointer-events-none after:absolute after:top-1/2 after:-translate-y-1/2 after:start-[3px] after:size-[22px] after:rounded-full after:bg-surface-container-lowest after:shadow-[0_1px_2px_rgba(0,0,0,0.12),0_2px_6px_rgba(0,30,80,0.08),inset_0_1px_0_rgba(255,255,255,0.85)] after:ring-1 after:ring-outline-variant/20 after:transition-[inset-inline-start] after:duration-200 after:ease-[cubic-bezier(0.34,1.3,0.64,1)] after:content-[''] motion-reduce:after:transition-none peer-checked:after:start-[calc(100%-25px)] peer-disabled:opacity-55"
                        aria-hidden
                      />
                      {!hasProfile && (
                        <span id={personaUnavailableId} className="sr-only">
                          Persona is unavailable until profile data exists.
                        </span>
                      )}
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openPostInterview}
                  disabled={isGenerating}
                  aria-busy={isGenerating}
                  className="w-full min-h-[52px] py-4 sm:py-5 bg-gradient-to-r from-primary-container to-secondary text-on-primary font-headline font-extrabold text-lg sm:text-xl rounded-xl shadow-xl hover:shadow-primary/20 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-[transform,box-shadow] flex items-center justify-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest disabled:opacity-70 disabled:pointer-events-none"
                >
                  <span>
                    {isGenerating
                      ? 'Generating…'
                      : 'Generate Professional Post'}
                  </span>
                  <span
                    className={`material-symbols-outlined text-lg motion-reduce:group-hover:rotate-0 group-hover:rotate-12 transition-transform ${isGenerating ? 'animate-pulse' : ''}`}
                    aria-hidden
                  >
                    auto_awesome
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div
            id={panelPreviewId}
            role="region"
            aria-label="Live preview"
            className={`lg:col-span-5 space-y-6 ${mobilePanel === 'compose' ? 'max-lg:hidden' : 'max-lg:block'} lg:block`}
          >
            {previewCard}
          </div>
        </div>
      </div>

      <GenerationInterviewModal
        open={postInterviewOpen}
        onClose={() => setPostInterviewOpen(false)}
        type="post"
        profileContext={{
          fullName: (userData?.fullName as string | undefined) ?? '',
          currentRole: (userData?.currentRole as string | undefined) ?? '',
          industry: (userData?.industry as string | undefined) ?? '',
          country: (userData?.country as string | undefined) ?? '',
        }}
        onComplete={(qa) => void executePostGenerate(qa)}
      />
    </>
  );
}
