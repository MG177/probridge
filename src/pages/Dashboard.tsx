'use client';

import { useCallback, useEffect, useState } from 'react';
import DashboardBioSection from '@/components/dashboard/DashboardBioSection';
import DashboardPostTranslatorSection from '@/components/dashboard/DashboardPostTranslatorSection';
import DashboardProfileEditSection from '@/components/dashboard/DashboardProfileEditSection';
import DashboardWorkExperienceSection from '@/components/dashboard/DashboardWorkExperienceSection';
import { PROFILE_UPDATED_EVENT } from '@/lib/profile-events';

const SECTION_SCROLL =
  'scroll-mt-[5.5rem] lg:scroll-mt-6 motion-reduce:scroll-mt-0';

export default function Dashboard() {
  const [userData, setUserData] = useState<Record<string, unknown> | null>(
    null,
  );
  const [hydrated, setHydrated] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/profile', { credentials: 'include' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        profile: Record<string, unknown> | null;
      };
      setUserData(data.profile ?? null);
    } catch {
      setUserData(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfile();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT));
    }
  }, [loadProfile]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadProfile();
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadProfile]);

  const scrollToId = useCallback((id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  useEffect(() => {
    const scrollToHash = () => {
      const id = window.location.hash.replace(/^#/, '');
      if (!id) return;
      requestAnimationFrame(() => {
        document
          .getElementById(id)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    };
    scrollToHash();
    window.addEventListener('hashchange', scrollToHash);
    return () => window.removeEventListener('hashchange', scrollToHash);
  }, []);

  return (
    <div className="relative">
      <section id="profile-edit" className={SECTION_SCROLL}>
        <DashboardProfileEditSection
          profile={userData}
          hydrated={hydrated}
          onRefresh={refreshProfile}
        />
      </section>
      <section id="bio" className={SECTION_SCROLL}>
        <DashboardBioSection
          userData={userData}
          hydrated={hydrated}
          onProfileUpdated={refreshProfile}
          scrollToProfileEdit={() => scrollToId('profile-edit')}
        />
      </section>
      <section id="work-experience" className={SECTION_SCROLL}>
        <DashboardWorkExperienceSection
          userData={userData}
          hydrated={hydrated}
          onExperiencesSaved={refreshProfile}
          scrollToProfileEdit={() => scrollToId('profile-edit')}
        />
      </section>
      <section id="post-translator" className={SECTION_SCROLL}>
        <DashboardPostTranslatorSection
          userData={userData}
          hydrated={hydrated}
        />
      </section>
    </div>
  );
}
