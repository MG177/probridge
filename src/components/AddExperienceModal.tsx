'use client';

import { useState, useEffect, useRef, useId, ChangeEvent } from 'react';
import GenerationInterviewModal from '@/components/GenerationInterviewModal';
import type { InterviewProfileContext, InterviewQAPair } from '@/lib/interview';

interface AddExperienceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (experience: any) => void;
  /** When set, enables “Write with AI” + interview flow for description. */
  aiLanguagePrefs?: {
    preferredLanguage: string;
    idPercent: number;
    enPercent: number;
  } | null;
  aiProfileContext?: InterviewProfileContext | null;
}

export default function AddExperienceModal({
  isOpen,
  onClose,
  onSave,
  aiLanguagePrefs,
  aiProfileContext,
}: AddExperienceModalProps) {
  const titleId = useId();
  const baseFieldId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  const [experienceInterviewOpen, setExperienceInterviewOpen] = useState(false);
  const [expAssistLoading, setExpAssistLoading] = useState(false);

  const [formData, setFormData] = useState({
    companyName: '',
    roleTitle: '',
    location: '',
    employmentType: 'full-time',
    fromDate: '',
    toDate: '',
    currentRole: false,
    description: '',
  });

  useEffect(() => {
    if (!isOpen) {
      setExperienceInterviewOpen(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !experienceInterviewOpen) onClose();
    };
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, experienceInterviewOpen]);

  const aiEnabled =
    Boolean(aiLanguagePrefs?.preferredLanguage?.trim()) && !expAssistLoading;

  const openExperienceInterview = () => {
    if (!aiEnabled || !aiLanguagePrefs) return;
    if (!formData.companyName.trim() || !formData.roleTitle.trim()) {
      return;
    }
    setExperienceInterviewOpen(true);
  };

  const runExperienceGenerate = async (qa: InterviewQAPair[]) => {
    if (!aiLanguagePrefs?.preferredLanguage) return;
    setExpAssistLoading(true);
    try {
      const res = await fetch('/api/generate-experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          companyName: formData.companyName.trim(),
          roleTitle: formData.roleTitle.trim(),
          location: formData.location.trim(),
          fromDate: formData.fromDate,
          toDate: formData.currentRole ? 'Present' : formData.toDate,
          employmentType: formData.employmentType,
          preferredLanguage: aiLanguagePrefs.preferredLanguage,
          idPercent: aiLanguagePrefs.idPercent,
          enPercent: aiLanguagePrefs.enPercent,
          profileContext: aiProfileContext ?? {},
          ...(qa.length > 0 ? { interviewQA: qa } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        error?: string;
      };
      if (!res.ok) return;
      const text = data.text?.trim();
      if (text) {
        setFormData((prev) => ({
          ...prev,
          description: text.slice(0, 4000),
        }));
      }
    } finally {
      setExpAssistLoading(false);
    }
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    // Create new experience object
    const newExperience = {
      id: Date.now().toString(),
      companyName: formData.companyName,
      roleTitle: formData.roleTitle,
      location: formData.location,
      employmentType: formData.employmentType,
      fromDate: formData.fromDate,
      toDate: formData.currentRole ? 'Present' : formData.toDate,
      currentRole: formData.currentRole,
      description: formData.description,
    };

    onSave(newExperience);

    // Reset form
    setFormData({
      companyName: '',
      roleTitle: '',
      location: '',
      employmentType: 'full-time',
      fromDate: '',
      toDate: '',
      currentRole: false,
      description: '',
    });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm"
          role="presentation"
          onClick={() => !experienceInterviewOpen && onClose()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-3xl max-h-[min(90dvh,calc(100dvh-env(safe-area-inset-bottom)))] flex flex-col min-h-0 border border-outline-variant/20 sm:max-h-[90dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 bg-surface-container-lowest/95 backdrop-blur z-10 px-4 sm:px-8 py-4 sm:py-6 border-b border-outline-variant/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-headline text-xl sm:text-2xl font-extrabold text-on-surface"
                >
                  Add Experience
                </h2>
                <p className="text-on-surface-variant text-sm mt-1">
                  Detail your professional journey
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="p-2 min-h-[44px] min-w-[44px] shrink-0 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest"
                aria-label="Close dialog"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain px-4 sm:px-8 py-6 sm:py-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <form onSubmit={handleSave} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label
                      htmlFor={`${baseFieldId}-roleTitle`}
                      className="block text-sm font-bold text-on-surface"
                    >
                      Title *
                    </label>
                    <input
                      id={`${baseFieldId}-roleTitle`}
                      type="text"
                      name="roleTitle"
                      value={formData.roleTitle}
                      onChange={handleChange}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all"
                      placeholder="Ex: Retail Sales Manager"
                      autoComplete="organization-title"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor={`${baseFieldId}-employmentType`}
                      className="block text-sm font-bold text-on-surface"
                    >
                      Employment type
                    </label>
                    <div className="relative">
                      <select
                        id={`${baseFieldId}-employmentType`}
                        name="employmentType"
                        value={formData.employmentType}
                        onChange={handleChange}
                        className="appearance-none w-full bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all cursor-pointer"
                      >
                        <option value="full-time">Full-time</option>
                        <option value="part-time">Part-time</option>
                        <option value="self-employed">Self-employed</option>
                        <option value="freelance">Freelance</option>
                        <option value="contract">Contract</option>
                        <option value="internship">Internship</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                        <span className="material-symbols-outlined text-outline">
                          expand_more
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label
                      htmlFor={`${baseFieldId}-companyName`}
                      className="block text-sm font-bold text-on-surface"
                    >
                      Company name *
                    </label>
                    <input
                      id={`${baseFieldId}-companyName`}
                      type="text"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleChange}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all"
                      placeholder="Ex: Microsoft"
                      autoComplete="organization"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor={`${baseFieldId}-location`}
                      className="block text-sm font-bold text-on-surface"
                    >
                      Location
                    </label>
                    <input
                      id={`${baseFieldId}-location`}
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all"
                      placeholder="Ex: London, United Kingdom"
                      autoComplete="address-level2"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className="relative flex items-center">
                      <input
                        id={`${baseFieldId}-currentRole`}
                        type="checkbox"
                        name="currentRole"
                        checked={formData.currentRole}
                        onChange={handleChange}
                        className="peer sr-only"
                      />
                      <div className="w-5 h-5 border-2 border-outline rounded flex items-center justify-center peer-checked:bg-primary peer-checked:border-primary transition-colors">
                        <span className="material-symbols-outlined text-white text-[16px] opacity-0 peer-checked:opacity-100 transition-opacity">
                          check
                        </span>
                      </div>
                    </div>
                    <span className="text-on-surface font-medium group-hover:text-primary transition-colors">
                      I am currently working in this role
                    </span>
                  </label>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-2">
                      <label
                        htmlFor={`${baseFieldId}-fromDate`}
                        className="block text-sm font-bold text-on-surface"
                      >
                        Start date *
                      </label>
                      <input
                        id={`${baseFieldId}-fromDate`}
                        type="month"
                        name="fromDate"
                        value={formData.fromDate}
                        onChange={handleChange}
                        className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all"
                        required
                      />
                    </div>

                    {!formData.currentRole && (
                      <div className="space-y-2">
                        <label
                          htmlFor={`${baseFieldId}-toDate`}
                          className="block text-sm font-bold text-on-surface"
                        >
                          End date *
                        </label>
                        <input
                          id={`${baseFieldId}-toDate`}
                          type="month"
                          name="toDate"
                          value={formData.toDate}
                          onChange={handleChange}
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all"
                          required={!formData.currentRole}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`${baseFieldId}-description`}
                      className="block text-sm font-bold text-on-surface"
                    >
                      Description
                    </label>
                    <button
                      type="button"
                      disabled={!aiEnabled}
                      onClick={openExperienceInterview}
                      title={
                        !aiLanguagePrefs?.preferredLanguage
                          ? 'Profile language is required for AI'
                          : !formData.companyName.trim() ||
                              !formData.roleTitle.trim()
                            ? 'Add company and title first'
                            : undefined
                      }
                      className="flex items-center gap-1.5 text-tertiary font-bold text-xs hover:bg-tertiary/10 px-3 py-1.5 rounded-full transition-colors disabled:opacity-40 disabled:pointer-events-none"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        auto_awesome
                      </span>
                      {expAssistLoading ? 'Generating…' : 'Write with AI'}
                    </button>
                  </div>
                  <textarea
                    id={`${baseFieldId}-description`}
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    className="w-full min-h-[160px] bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all resize-y"
                    placeholder="Describe your responsibilities, achievements, and the impact you made..."
                  />
                </div>

                <div className="pt-6 border-t border-outline-variant/10 flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-6 py-3 min-h-[44px] rounded-full font-bold text-on-surface-variant hover:bg-surface-container transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-8 py-3 min-h-[44px] rounded-full bg-primary text-on-primary font-bold shadow-md hover:shadow-lg hover:bg-primary/90 transition-all active:scale-[0.98]"
                  >
                    Save Experience
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <GenerationInterviewModal
        open={experienceInterviewOpen}
        onClose={() => setExperienceInterviewOpen(false)}
        type="experience"
        profileContext={aiProfileContext ?? {}}
        experienceDraft={{
          companyName: formData.companyName,
          roleTitle: formData.roleTitle,
          location: formData.location,
        }}
        onComplete={(qa) => void runExperienceGenerate(qa)}
      />
    </>
  );
}
