'use client';

import { useState, useEffect, useId } from 'react';
import { hasProfileContent } from '@/lib/hasProfileContent';

type MobilePanel = 'compose' | 'preview';

export default function Dashboard() {
  const tabComposeId = useId();
  const tabPreviewId = useId();
  const panelComposeId = useId();
  const panelPreviewId = useId();
  const composeFieldId = useId();
  const composeHintId = useId();
  const personaHeadingId = useId();
  const personaHintId = useId();
  const personaUnavailableId = useId();

  const [isGenerated, setIsGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [userData, setUserData] = useState<Record<string, unknown> | null>(
    null,
  );
  const [applyPersona, setApplyPersona] = useState(true);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>('compose');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('onboardingData');
      setUserData(saved ? JSON.parse(saved) : null);
    } catch {
      setUserData(null);
    }
  }, []);

  const hasProfile = hasProfileContent(userData);

  useEffect(() => {
    if (!hasProfile) setApplyPersona(false);
    else setApplyPersona(true);
  }, [hasProfile]);

  useEffect(() => {
    if (isGenerated) setMobilePanel('preview');
  }, [isGenerated]);

  function handleGenerate() {
    if (isGenerating) return;
    setIsGenerating(true);
    window.setTimeout(() => {
      setIsGenerated(true);
      setIsGenerating(false);
    }, 450);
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
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAjHUzoM_ivUEJGfs9MTnLfqjOFJkT9hRIghFmhzUCFp8yvztZAMRIWgm3m4vbukXmo7DHSr9T-iCSOXUnguSmrd4jKwSLDzpSrjGacvmPGwdvTlXk6VnlO_PYV5fbbqJI9GNA7Cj9i9lAWx84BlPTTums0nVEYlZ5SedbZD7c5nK-hQfegbbuwRc9txtXj5MY-BlZvtJFPhqs_70SmLL_RaJ8x_dHJE80nCT1kxYPOuM5QkHEKBuklrf_Z209d4J2DwULIC0sapdou"
                alt=""
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover shrink-0"
                decoding="async"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">
                  {userName}
                </p>
                <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold truncate">
                  {userRole}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-on-surface font-body leading-relaxed text-sm">
              <p>
                Speed is often the ultimate metric in tech. But today, our team
                chose a different path.
              </p>
              <p>
                We spent 3 hours debating our AI roadmap. The conclusion?
                Innovation without integrity is just risk in disguise.
              </p>
              <p>
                Setting ethical guardrails might slow us down by 5%, but it
                builds 100% more trust with our users. 🛡️
              </p>
              <p className="text-primary font-bold">
                #EthicalAI #ProductStrategy #Trust
              </p>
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
                  Authoritative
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
                  High (85%)
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-12">
      <section className="mb-6 lg:mb-10">
        <div className="space-y-3 sm:space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-bold uppercase tracking-wider">
            <span className="material-symbols-outlined text-xs" aria-hidden>
              bolt
            </span>
            Translator
          </div>
          <div>
            <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-extrabold text-on-surface tracking-tight leading-[1.1]">
              Post Translator
            </h1>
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

              <div
                className={`flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between py-5 border-t border-surface-container-high transition-opacity ${
                  !hasProfile ? 'opacity-50' : ''
                }`}
                aria-disabled={!hasProfile}
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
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
                <div className="flex justify-end sm:justify-start sm:shrink-0">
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
                    <div className="relative w-12 h-6 bg-surface-container-highest peer-focus:ring-2 peer-focus:ring-primary peer-focus:ring-offset-2 peer-focus:ring-offset-surface-container-lowest rounded-full peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all motion-reduce:after:transition-none peer-checked:bg-primary peer-disabled:opacity-60" />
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
                onClick={handleGenerate}
                disabled={isGenerating}
                aria-busy={isGenerating}
                className="w-full min-h-[52px] py-4 sm:py-5 bg-gradient-to-r from-primary-container to-secondary text-on-primary font-headline font-extrabold text-lg sm:text-xl rounded-xl shadow-xl hover:shadow-primary/20 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-[transform,box-shadow] flex items-center justify-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest disabled:opacity-70 disabled:pointer-events-none"
              >
                <span>
                  {isGenerating ? 'Generating…' : 'Generate Professional Post'}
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
  );
}
