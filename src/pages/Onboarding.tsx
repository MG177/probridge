'use client';

import { useState, useEffect, ChangeEvent, useId } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import GenerationInterviewModal from '@/components/GenerationInterviewModal';
import type { InterviewQAPair } from '@/lib/interview';
import type { LanguageMode } from '@/lib/profile.repository';

const emptyForm = {
  fullName: '',
  currentRole: '',
  industry: '',
  country: '',
  preferredLanguage: '',
  bio: '',
  companyName: '',
  roleTitle: '',
  fromDate: '',
  toDate: '',
  description: '',
  languageMode: 'english' as LanguageMode,
  idPercent: 70,
  enPercent: 30,
};

const SUPPORTED_COUNTRIES = ['us', 'id'] as const;
const SUPPORTED_PREFERRED_LANG = ['en', 'id', 'bilingual'] as const;

const toLanguageMode = (preferredLanguage: string): LanguageMode => {
  if (preferredLanguage === 'bilingual') return 'bilingual';
  if (preferredLanguage === 'id') return 'indonesian';
  if (preferredLanguage === 'en') return 'english';
  return 'bilingual';
};

export default function Onboarding() {
  const router = useRouter();
  const pathname = usePathname();
  const { update } = useSession();
  const fieldId = useId();
  const bioHintId = useId();

  const [formData, setFormData] = useState(emptyForm);
  const [loaded, setLoaded] = useState(false);
  const [bioAssistLoading, setBioAssistLoading] = useState(false);
  const [bioAssistError, setBioAssistError] = useState<string | null>(null);
  const [bioInterviewOpen, setBioInterviewOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (res.status === 401) {
          router.push(
            `/auth/sign-in?callbackUrl=${encodeURIComponent(pathname || '/onboarding')}`,
          );
          return;
        }
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          profile: Record<string, unknown> | null;
        };
        const p = data.profile;
        if (!p || cancelled) {
          setLoaded(true);
          return;
        }
        const lm = p.languageMode as LanguageMode | undefined;
        const rawCountry = String(p.country ?? '');
        const country = SUPPORTED_COUNTRIES.includes(
          rawCountry as (typeof SUPPORTED_COUNTRIES)[number],
        )
          ? rawCountry
          : '';

        let preferredLanguage = String(p.preferredLanguage ?? '');
        const plOk = SUPPORTED_PREFERRED_LANG.includes(
          preferredLanguage as (typeof SUPPORTED_PREFERRED_LANG)[number],
        );
        if (!plOk) {
          preferredLanguage =
            lm === 'indonesian'
              ? 'id'
              : lm === 'english'
                ? 'en'
                : lm === 'bilingual'
                  ? 'bilingual'
                  : '';
        }

        setFormData((prev) => ({
          ...prev,
          fullName: String(p.fullName ?? ''),
          currentRole: String(p.currentRole ?? ''),
          industry: String(p.industry ?? ''),
          country,
          preferredLanguage,
          bio: String(p.bio ?? ''),
          languageMode: preferredLanguage
            ? toLanguageMode(preferredLanguage)
            : lm === 'english' || lm === 'indonesian' || lm === 'bilingual'
              ? lm
              : prev.languageMode,
          idPercent:
            typeof p.idPercent === 'number' ? p.idPercent : prev.idPercent,
          enPercent:
            typeof p.enPercent === 'number' ? p.enPercent : prev.enPercent,
        }));
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  const [step, setStep] = useState(1);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    if (name === 'preferredLanguage') {
      setFormData((prev: typeof emptyForm) => ({
        ...prev,
        preferredLanguage: value,
        languageMode: toLanguageMode(value),
      }));
      return;
    }

    if (name === 'idPercent' || name === 'enPercent') {
      const n = parseInt(value, 10);
      const safe = Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
      if (name === 'idPercent') {
        setFormData((prev: typeof emptyForm) => ({
          ...prev,
          idPercent: safe,
          enPercent: 100 - safe,
        }));
      } else {
        setFormData((prev: typeof emptyForm) => ({
          ...prev,
          enPercent: safe,
          idPercent: 100 - safe,
        }));
      }
      return;
    }
    setFormData((prev: typeof emptyForm) => ({ ...prev, [name]: value }));
  };

  const nextStep = async () => {
    if (step < 2) {
      setStep(step + 1);
      return;
    }

    if (
      formData.languageMode === 'bilingual' &&
      formData.idPercent + formData.enPercent !== 100
    ) {
      return;
    }

    const payload = {
      fullName: formData.fullName,
      currentRole: formData.currentRole,
      industry: formData.industry,
      country: formData.country,
      preferredLanguage: formData.preferredLanguage,
      bio: formData.bio,
      languageMode: toLanguageMode(formData.preferredLanguage),
      idPercent: formData.idPercent,
      enPercent: formData.enPercent,
      hasCompletedOnboarding: true,
    };

    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return;
    }
    await update({ hasCompletedOnboarding: true });
    router.push('/dashboard');
    router.refresh();
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const openBioInterview = () => {
    if (bioAssistLoading) return;
    setBioAssistError(null);
    setBioInterviewOpen(true);
  };

  const runBioGenerateWithInterview = async (qa: InterviewQAPair[]) => {
    setBioAssistError(null);
    setBioAssistLoading(true);
    try {
      const res = await fetch('/api/generate-bio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName: formData.fullName,
          currentRole: formData.currentRole,
          industry: formData.industry,
          country: formData.country,
          preferredLanguage: formData.preferredLanguage,
          idPercent: formData.idPercent,
          enPercent: formData.enPercent,
          existingBio: formData.bio,
          ...(qa.length > 0 ? { interviewQA: qa } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 401) {
          router.push(
            `/auth/sign-in?callbackUrl=${encodeURIComponent(pathname || '/onboarding')}`,
          );
          return;
        }
        setBioAssistError(data.error || 'Could not generate bio.');
        return;
      }
      if (!data.text?.trim()) {
        setBioAssistError('Empty response.');
        return;
      }
      const nextBio = data.text.trim().slice(0, 2000);
      setFormData((prev) => ({
        ...prev,
        bio: nextBio,
      }));
      const lm = toLanguageMode(formData.preferredLanguage);
      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName: formData.fullName,
          currentRole: formData.currentRole,
          industry: formData.industry,
          country: formData.country,
          preferredLanguage: formData.preferredLanguage,
          languageMode: lm,
          idPercent: formData.idPercent,
          enPercent: formData.enPercent,
          bio: nextBio,
        }),
      });
    } catch {
      setBioAssistError('Network error. Try again.');
    } finally {
      setBioAssistLoading(false);
    }
  };

  if (!loaded) {
    return (
      <div
        className="min-h-[60vh] flex items-center justify-center bg-surface"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <span className="sr-only">Loading onboarding</span>
        <div
          className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      </div>
    );
  }

  return (
    <>
      <div className="min-h-full flex flex-col">
        {/* Global Progress Stepper at top */}
        <div className="w-full bg-surface-container-low/50 border-b border-outline-variant/10 shrink-0">
          <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="text-primary font-headline font-extrabold text-sm tracking-widest uppercase">
                Step {step} of 2
              </span>
              <div className="flex gap-1.5">
                <div
                  className={`h-2 w-16 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-primary/20'}`}
                ></div>
                <div
                  className={`h-2 w-16 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-surface-container-highest'}`}
                ></div>
              </div>
            </div>
            <div className="text-on-surface-variant text-sm font-medium">
              {step === 1 && 'Basic Profile'}
              {step === 2 && 'Professional Identity'}
            </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-6 py-12">
          {step === 1 && (
            <div className="w-full max-w-5xl flex flex-col md:flex-row gap-12 items-stretch">
              {/* Left Side: Editorial Content */}
              <div className="flex-1 flex flex-col justify-center space-y-8 pr-0 md:pr-12">
                <div className="space-y-4">
                  <span className="inline-block bg-tertiary/10 text-tertiary px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase">
                    Onboarding
                  </span>
                  <h1 className="text-5xl md:text-6xl font-extrabold font-headline text-on-surface leading-tight tracking-tight">
                    Let's build your{' '}
                    <span className="text-primary">professional</span> identity.
                  </h1>
                  <p className="text-on-surface-variant text-lg leading-relaxed max-w-md">
                    Your profile is the bridge between your experience and your
                    next big opportunity. Start with the basics.
                  </p>
                </div>
              </div>

              {/* Right Side: Form Card */}
              <div className="flex-1">
                <div className="bg-surface-container-lowest p-10 md:p-12 rounded-[2rem] shadow-[0_12px_40px_rgba(0,78,153,0.06)] relative overflow-hidden">
                  <form
                    className="space-y-10"
                    onSubmit={(e) => {
                      e.preventDefault();
                      nextStep();
                    }}
                  >
                    {/* Full Name */}
                    <div className="space-y-2 group">
                      <label
                        htmlFor={`${fieldId}-fullName`}
                        className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/60 ml-1"
                      >
                        Full Name
                      </label>
                      <input
                        id={`${fieldId}-fullName`}
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        className="w-full bg-transparent border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 px-1 py-3 text-lg transition-all duration-300 placeholder:text-surface-container-highest outline-none"
                        placeholder="e.g. Alexander Bennett"
                        autoComplete="name"
                        required
                      />
                    </div>

                    {/* Current Role */}
                    <div className="space-y-2 group">
                      <label
                        htmlFor={`${fieldId}-currentRole`}
                        className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/60 ml-1"
                      >
                        Current Role
                      </label>
                      <input
                        id={`${fieldId}-currentRole`}
                        type="text"
                        name="currentRole"
                        value={formData.currentRole}
                        onChange={handleChange}
                        className="w-full bg-transparent border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 px-1 py-3 text-lg transition-all duration-300 placeholder:text-surface-container-highest outline-none"
                        placeholder="e.g. Senior Strategy Consultant"
                        autoComplete="organization-title"
                        required
                      />
                    </div>

                    {/* Industry Dropdown */}
                    <div className="space-y-2 group">
                      <label
                        htmlFor={`${fieldId}-industry`}
                        className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/60 ml-1"
                      >
                        Industry
                      </label>
                      <div className="relative">
                        <select
                          id={`${fieldId}-industry`}
                          name="industry"
                          value={formData.industry}
                          onChange={handleChange}
                          className="appearance-none w-full bg-transparent border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 px-1 py-3 text-lg transition-all duration-300 cursor-pointer text-on-surface-variant outline-none"
                          required
                        >
                          <option value="" disabled>
                            Select your industry
                          </option>
                          <option value="tech">Technology & Software</option>
                          <option value="finance">Finance & Banking</option>
                          <option value="healthcare">Healthcare</option>
                          <option value="creative">Creative & Design</option>
                          <option value="marketing">
                            Marketing & Advertising
                          </option>
                        </select>
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                          <span className="material-symbols-outlined text-outline">
                            expand_more
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Country Dropdown */}
                      <div className="space-y-2 group">
                        <label
                          htmlFor={`${fieldId}-country`}
                          className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/60 ml-1"
                        >
                          Country
                        </label>
                        <div className="relative">
                          <select
                            id={`${fieldId}-country`}
                            name="country"
                            value={formData.country}
                            onChange={handleChange}
                            className="appearance-none w-full bg-transparent border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 px-1 py-3 text-lg transition-all duration-300 cursor-pointer text-on-surface-variant outline-none"
                            required
                          >
                            <option value="" disabled>
                              Select country
                            </option>
                            <option value="us">United States</option>
                            <option value="id">Indonesia</option>
                          </select>
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                            <span className="material-symbols-outlined text-outline">
                              expand_more
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Preferred Language Dropdown */}
                      <div className="space-y-2 group">
                        <label
                          htmlFor={`${fieldId}-preferredLanguage`}
                          className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/60 ml-1"
                        >
                          Preferred Language
                        </label>
                        <div className="relative">
                          <select
                            id={`${fieldId}-preferredLanguage`}
                            name="preferredLanguage"
                            value={formData.preferredLanguage}
                            onChange={handleChange}
                            className="appearance-none w-full bg-transparent border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 px-1 py-3 text-lg transition-all duration-300 cursor-pointer text-on-surface-variant outline-none"
                            required
                          >
                            <option value="" disabled>
                              Select language
                            </option>
                            <option value="en">English</option>
                            <option value="id">Indonesian</option>
                            <option value="bilingual">Bilingual</option>
                          </select>
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                            <span className="material-symbols-outlined text-outline">
                              expand_more
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {formData.preferredLanguage === 'bilingual' && (
                      <div className="pt-6 space-y-4 border-t border-outline-variant/10">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant/60 ml-1">
                          Bilingual mix
                        </p>
                        <div className="space-y-4">
                          <div className="flex items-baseline justify-between gap-4 px-1">
                            <span className="text-sm font-medium text-on-surface">
                              Indonesian{' '}
                              <span className="tabular-nums text-primary">
                                ~{formData.idPercent}%
                              </span>
                            </span>
                            <span className="text-sm font-medium text-on-surface">
                              English{' '}
                              <span className="tabular-nums text-on-surface-variant">
                                ~{formData.enPercent}%
                              </span>
                            </span>
                          </div>
                          <div className="px-1">
                            <label
                              htmlFor={`${fieldId}-idPercent`}
                              className="sr-only"
                            >
                              Mix between Indonesian and English in the
                              generated post (approximate character balance)
                            </label>
                            <input
                              id={`${fieldId}-idPercent`}
                              type="range"
                              name="idPercent"
                              min={0}
                              max={100}
                              step={1}
                              value={formData.idPercent}
                              onChange={handleChange}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={formData.idPercent}
                              aria-valuetext={`${formData.idPercent}% Indonesian, ${formData.enPercent}% English`}
                              className="w-full h-2 rounded-full bg-outline-variant/25 accent-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          </div>
                          <p className="text-xs text-on-surface-variant px-1 leading-relaxed">
                            Approximate character balance in generated posts
                            (always sums to 100%).
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Action Button */}
                    <div className="pt-6">
                      <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-primary-container to-secondary text-on-primary font-headline font-bold py-5 rounded-xl shadow-lg hover:shadow-primary/20 hover:opacity-95 active:scale-[0.98] transition-all flex justify-center items-center gap-2 text-lg"
                      >
                        Next Step
                        <span className="material-symbols-outlined text-xl">
                          arrow_forward
                        </span>
                      </button>
                      <button
                        type="button"
                        className="w-full mt-4 text-on-surface-variant font-label text-sm hover:text-primary transition-colors py-2 min-h-[44px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        onClick={() => router.push('/dashboard')}
                      >
                        I&apos;ll do this later
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="w-full max-w-7xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Left Narrative Column */}
                <div className="lg:col-span-5 flex flex-col justify-start pt-8">
                  <h1 className="font-headline text-5xl font-extrabold text-on-surface leading-[1.1] mb-6">
                    Define your <br />
                    <span className="text-primary">Professional Identity.</span>
                  </h1>
                  <p className="text-on-surface-variant text-lg leading-relaxed max-w-md">
                    Your bio is the first thing recruiters and partners read.
                    Let’s make it impactful, concise, and authentically you.
                  </p>
                </div>

                {/* Right Input Column */}
                <div className="lg:col-span-7">
                  <div className="bg-surface-container-lowest rounded-xl shadow-[0_12px_40px_rgba(0,78,153,0.06)] p-8 lg:p-10 relative">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                      <h2
                        id={`${fieldId}-bio-heading`}
                        className="font-headline text-xl font-bold"
                      >
                        Write your bio
                      </h2>
                      {/* AI Assist Button */}
                      <button
                        type="button"
                        onClick={openBioInterview}
                        disabled={bioAssistLoading}
                        aria-busy={bioAssistLoading}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-surface-container-lowest border border-tertiary-container/30 text-tertiary-container rounded-full font-semibold text-sm hover:bg-tertiary-container/5 transition-all ai-glow group disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <span
                          className="material-symbols-outlined text-[18px] group-hover:rotate-12 transition-transform"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          auto_awesome
                        </span>
                        <span>
                          {bioAssistLoading ? 'Generating...' : '✨ AI Assist'}
                        </span>
                      </button>
                    </div>

                    <p className="text-on-surface-variant mb-4 text-sm font-medium">
                      Use AI to help you articulate your value or start from
                      scratch.
                    </p>
                    {bioAssistError ? (
                      <p
                        className="mb-4 text-sm text-error"
                        role="alert"
                        aria-live="polite"
                      >
                        {bioAssistError}
                      </p>
                    ) : null}

                    <div className="relative group">
                      <textarea
                        id={`${fieldId}-bio`}
                        name="bio"
                        value={formData.bio}
                        onChange={handleChange}
                        maxLength={2000}
                        aria-labelledby={`${fieldId}-bio-heading`}
                        aria-describedby={bioHintId}
                        className="w-full min-h-[320px] bg-surface-container-lowest border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 text-on-surface font-body text-lg leading-relaxed placeholder:text-outline-variant transition-colors p-0 pt-2 resize-none outline-none"
                        placeholder="I am a strategic product leader with a focus on human-centric AI design..."
                      />
                      {/* Abstract watermark/visual flair */}
                      <div className="absolute bottom-4 right-4 opacity-5 pointer-events-none select-none">
                        <span className="material-symbols-outlined text-8xl">
                          edit_note
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-8 pt-8 border-t border-surface-container">
                      <div
                        id={bioHintId}
                        className="flex items-center gap-2 text-on-surface-variant text-xs font-medium"
                      >
                        <span
                          className="material-symbols-outlined text-base"
                          aria-hidden
                        >
                          info
                        </span>
                        <span>
                          {String(formData.bio ?? '').length} / 2,000 characters
                        </span>
                      </div>
                      <div className="flex gap-4">
                        <button
                          onClick={prevStep}
                          className="px-8 py-3 rounded-full font-bold text-on-surface-variant hover:bg-surface-container transition-all flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-lg">
                            arrow_back
                          </span>
                          Back
                        </button>
                        <button
                          onClick={nextStep}
                          className="px-10 py-3 bg-gradient-to-br from-primary-container to-secondary rounded-full font-bold text-on-primary shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
                        >
                          Finish
                          <span className="material-symbols-outlined text-lg">
                            check
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Secondary Suggestion Grid */}
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-surface-container rounded-xl flex items-center gap-4 cursor-pointer hover:bg-surface-container-high transition-colors">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined">
                          import_contacts
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-on-surface">
                          Import from LinkedIn
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          Sync your existing profile
                        </p>
                      </div>
                    </div>
                    <div className="p-4 bg-surface-container rounded-xl flex items-center gap-4 cursor-pointer hover:bg-surface-container-high transition-colors">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-tertiary">
                        <span className="material-symbols-outlined">
                          history_edu
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-on-surface">
                          Browse Templates
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          Industry-specific examples
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <GenerationInterviewModal
        open={bioInterviewOpen}
        onClose={() => setBioInterviewOpen(false)}
        type="bio"
        profileContext={{
          fullName: formData.fullName,
          currentRole: formData.currentRole,
          industry: formData.industry,
          country: formData.country,
        }}
        onComplete={(qa) => void runBioGenerateWithInterview(qa)}
      />
    </>
  );
}
