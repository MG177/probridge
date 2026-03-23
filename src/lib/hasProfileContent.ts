/** True when onboarding/local profile has at least one meaningful field. */
export function hasProfileContent(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  const nonempty = (v: unknown) =>
    typeof v === 'string' && v.trim().length > 0;
  if (nonempty(d.fullName)) return true;
  if (nonempty(d.currentRole)) return true;
  if (nonempty(d.industry)) return true;
  if (nonempty(d.bio)) return true;
  if (Array.isArray(d.experiences) && d.experiences.length > 0) return true;
  return false;
}
