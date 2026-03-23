'use client';

import { useState, useEffect, ChangeEvent, useId } from 'react';
import { useRouter } from 'next/navigation';

export default function Onboarding() {
  const router = useRouter();
  const fieldId = useId();
  const bioHintId = useId();

  // Load initial state from localStorage if available
  const [formData, setFormData] = useState(() => {
    const saved = localStorage.getItem('onboardingData');
    return saved
      ? JSON.parse(saved)
      : {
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
        };
  });

  const [step, setStep] = useState(1);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
  };

  const nextStep = () => {
    if (step < 2) {
      console.log('[Onboarding] step 1 submitted', {
        fullName: formData.fullName,
        currentRole: formData.currentRole,
        industry: formData.industry,
        country: formData.country,
        preferredLanguage: formData.preferredLanguage,
      });
      setStep(step + 1);
    } else {
      console.log('[Onboarding] completed', formData);
      // Save to localStorage and mark as completed
      localStorage.setItem('onboardingData', JSON.stringify(formData));
      localStorage.setItem('hasCompletedOnboarding', 'true');
      router.push('/profile');
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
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
                          <option value="uk">United Kingdom</option>
                          <option value="ca">Canada</option>
                          <option value="au">Australia</option>
                          <option value="in">India</option>
                          <option value="de">Germany</option>
                          <option value="fr">France</option>
                          <option value="jp">Japan</option>
                          <option value="other">Other</option>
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
                          <option value="es">Spanish</option>
                          <option value="fr">French</option>
                          <option value="de">German</option>
                          <option value="zh">Chinese (Mandarin)</option>
                          <option value="ja">Japanese</option>
                          <option value="hi">Hindi</option>
                          <option value="other">Other</option>
                        </select>
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                          <span className="material-symbols-outlined text-outline">
                            expand_more
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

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
                    <button className="inline-flex items-center gap-2 px-5 py-2.5 bg-surface-container-lowest border border-tertiary-container/30 text-tertiary-container rounded-full font-semibold text-sm hover:bg-tertiary-container/5 transition-all ai-glow group">
                      <span
                        className="material-symbols-outlined text-[18px] group-hover:rotate-12 transition-transform"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        auto_awesome
                      </span>
                      <span>✨ AI Assist</span>
                    </button>
                  </div>

                  <p className="text-on-surface-variant mb-4 text-sm font-medium">
                    Use AI to help you articulate your value or start from
                    scratch.
                  </p>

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
  );
}
