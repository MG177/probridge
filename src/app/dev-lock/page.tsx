import DevLockWrapper from '@/components/Layout/DevLockWrapper';
import { sanitizeDevPreviewNext } from '@/lib/dev-preview-lock/dev-preview-lock.service';

type DevLockPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function DevLockPage({ searchParams }: DevLockPageProps) {
  const sp = await searchParams;
  const raw = sp.next;
  const nextParam = Array.isArray(raw) ? raw[0] : raw;
  const nextPath = sanitizeDevPreviewNext(nextParam);

  return <DevLockWrapper nextPath={nextPath} />;
}
