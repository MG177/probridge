'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ProfileClientView } from '@/lib/profile.view';

type EditableProfile = Pick<
  ProfileClientView,
  | 'fullName'
  | 'currentRole'
  | 'industry'
  | 'country'
  | 'preferredLanguage'
  | 'idPercent'
  | 'enPercent'
>;

const EMPTY_PROFILE: EditableProfile = {
  fullName: '',
  currentRole: '',
  industry: '',
  country: '',
  preferredLanguage: 'en',
  idPercent: 70,
  enPercent: 30,
};

const SUPPORTED_COUNTRIES = ['id', 'us'] as const;
const SUPPORTED_LANGS = ['id', 'en', 'bilingual'] as const;
const INDUSTRY_OPTIONS = [
  'Technology',
  'Finance',
  'Marketing',
  'Sales',
  'Design',
  'Product',
  'Operations',
  'Consulting',
  'Healthcare',
  'Education',
  'Other',
] as const;

const AUTH_CALLBACK = '/dashboard#profile-edit';

function toLanguageMode(
  preferredLanguage: EditableProfile['preferredLanguage'],
) {
  if (preferredLanguage === 'id') return 'indonesian';
  if (preferredLanguage === 'en') return 'english';
  return 'bilingual';
}

function profileRecordToForm(
  p: Record<string, unknown> | null,
): EditableProfile {
  if (!p) return { ...EMPTY_PROFILE };

  const country = SUPPORTED_COUNTRIES.includes(
    String(p.country) as (typeof SUPPORTED_COUNTRIES)[number],
  )
    ? String(p.country)
    : '';
  const lm = p.languageMode as ProfileClientView['languageMode'] | undefined;
  const preferredLanguage = SUPPORTED_LANGS.includes(
    String(p.preferredLanguage) as (typeof SUPPORTED_LANGS)[number],
  )
    ? (String(p.preferredLanguage) as EditableProfile['preferredLanguage'])
    : lm === 'indonesian'
      ? 'id'
      : lm === 'bilingual'
        ? 'bilingual'
        : 'en';

  return {
    fullName: String(p.fullName ?? ''),
    currentRole: String(p.currentRole ?? ''),
    industry: String(p.industry ?? ''),
    country,
    preferredLanguage,
    idPercent:
      typeof p.idPercent === 'number' && Number.isFinite(p.idPercent)
        ? p.idPercent
        : 70,
    enPercent:
      typeof p.enPercent === 'number' && Number.isFinite(p.enPercent)
        ? p.enPercent
        : 30,
  };
}

type Props = {
  profile: Record<string, unknown> | null;
  hydrated: boolean;
  onRefresh: () => Promise<void>;
};

export default function DashboardProfileEditSection({
  profile,
  hydrated,
  onRefresh,
}: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState<EditableProfile>(EMPTY_PROFILE);

  useEffect(() => {
    if (!hydrated) return;
    setForm(profileRecordToForm(profile));
  }, [profile, hydrated]);

  function onFieldChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) {
    const { name, value } = e.target;
    setSuccess(null);
    setError(null);

    if (name === 'preferredLanguage') {
      setForm((prev) => ({
        ...prev,
        preferredLanguage: value as EditableProfile['preferredLanguage'],
      }));
      return;
    }

    if (name === 'idPercent') {
      const idPercent = Math.max(0, Math.min(100, Number(value) || 0));
      setForm((prev) => ({
        ...prev,
        idPercent,
        enPercent: 100 - idPercent,
      }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    if (
      form.preferredLanguage === 'bilingual' &&
      form.idPercent + form.enPercent !== 100
    ) {
      setError('Indonesian and English percentages must sum to 100.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        currentRole: form.currentRole.trim(),
        industry: form.industry.trim(),
        country: form.country,
        preferredLanguage: form.preferredLanguage,
        languageMode: toLanguageMode(form.preferredLanguage),
        idPercent: form.idPercent,
        enPercent: form.enPercent,
      };

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        if (res.status === 401) {
          router.push(
            `/auth/sign-in?callbackUrl=${encodeURIComponent(AUTH_CALLBACK)}`,
          );
          return;
        }
        setError(data.error || 'Could not save your profile.');
        return;
      }

      setSuccess('Profile updated.');
      await onRefresh();
      router.refresh();
    } catch {
      setError('Network error. Try again.');
    } finally {
      setSaving(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center bg-surface py-12">
        <div
          className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      </div>
    );
  }

  const industryInList = (INDUSTRY_OPTIONS as readonly string[]).includes(
    form.industry,
  );

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-8 sm:py-12 max-w-6xl mx-auto w-full">
      <div className="mb-8">
        <h2 className="text-on-surface font-headline text-2xl sm:text-3xl font-extrabold tracking-tight">
          Edit profile
        </h2>
        <p className="mt-2 text-sm text-on-surface-variant">
          Update your profile data used by the Bio and Post generators.
        </p>
      </div>

      <form
        onSubmit={onSave}
        className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-2">
            <span className="text-sm font-medium text-on-surface">
              Full name
            </span>
            <input
              name="fullName"
              value={form.fullName}
              onChange={onFieldChange}
              className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2.5"
              placeholder="Your full name"
            />
          </label>
          <label className="space-y-2">
            <span className="text-sm font-medium text-on-surface">
              Current role
            </span>
            <input
              name="currentRole"
              value={form.currentRole}
              onChange={onFieldChange}
              className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2.5"
              placeholder="e.g. Product Manager"
            />
          </label>
          <label className="space-y-2">
            <span className="text-sm font-medium text-on-surface">
              Industry
            </span>
            <select
              name="industry"
              value={form.industry}
              onChange={onFieldChange}
              className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2.5"
            >
              <option value="">Select industry</option>
              {form.industry && !industryInList ? (
                <option value={form.industry}>{form.industry} (saved)</option>
              ) : null}
              {INDUSTRY_OPTIONS.map((industry) => (
                <option key={industry} value={industry}>
                  {industry}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span className="text-sm font-medium text-on-surface">Country</span>
            <select
              name="country"
              value={form.country}
              onChange={onFieldChange}
              className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2.5"
            >
              <option value="">Select country</option>
              <option value="id">Indonesia</option>
              <option value="us">United States</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-2">
            <span className="text-sm font-medium text-on-surface">
              Preferred language
            </span>
            <select
              name="preferredLanguage"
              value={form.preferredLanguage}
              onChange={onFieldChange}
              className="w-full rounded-xl border border-outline-variant/30 bg-surface px-3 py-2.5"
            >
              <option value="en">English</option>
              <option value="id">Bahasa Indonesia</option>
              <option value="bilingual">Bilingual</option>
            </select>
          </label>

          {form.preferredLanguage === 'bilingual' ? (
            <label className="space-y-2">
              <span className="text-sm font-medium text-on-surface">
                Language split ({form.idPercent}% ID / {form.enPercent}% EN)
              </span>
              <input
                type="range"
                name="idPercent"
                min={0}
                max={100}
                value={form.idPercent}
                onChange={onFieldChange}
                className="w-full"
              />
            </label>
          ) : (
            <div />
          )}
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        {success ? <p className="text-sm text-green-600">{success}</p> : null}

        <div className="flex flex-wrap gap-3 justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white ai-gradient disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
