'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AppHeader from '@/components/Layout/AppHeader';
import { useEffect, useState, type ReactNode } from 'react';

function useDashboardNavHash() {
  const pathname = usePathname();
  const [hash, setHash] = useState('');

  useEffect(() => {
    const sync = () => {
      setHash(
        typeof window !== 'undefined'
          ? window.location.hash.replace(/^#/, '')
          : '',
      );
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [pathname]);

  return { pathname, hash };
}

function sectionNavActive(
  pathname: string | null,
  hash: string,
  sectionId: string,
) {
  if (pathname !== '/dashboard') return false;
  if (hash === sectionId) return true;
  if (!hash && sectionId === 'profile-edit') return true;
  return false;
}

function SidebarSectionLink({
  sectionId,
  icon,
  label,
}: {
  sectionId: string;
  icon: string;
  label: string;
}) {
  const href = `/dashboard#${sectionId}`;
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-4 py-3 rounded-xl transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface text-on-surface-variant hover:bg-surface-container"
    >
      <span
        className="material-symbols-outlined"
        style={{ fontVariationSettings: "'FILL' 0" }}
      >
        {icon}
      </span>
      <p className="text-sm font-medium">{label}</p>
    </Link>
  );
}

function BottomSectionLink({
  sectionId,
  pathname,
  hash,
  icon,
  label,
}: {
  sectionId: string;
  pathname: string | null;
  hash: string;
  icon: string;
  label: string;
}) {
  const href = `/dashboard#${sectionId}`;
  const active = sectionNavActive(pathname, hash, sectionId);
  return (
    <Link
      href={href}
      className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-2 min-h-[48px] min-w-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-inset ${active ? 'text-primary' : 'text-on-surface-variant'}`}
      aria-current={active ? 'page' : undefined}
    >
      <span
        className="material-symbols-outlined text-[24px]"
        style={{
          fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0",
        }}
      >
        {icon}
      </span>
      <span className="text-[11px] font-semibold leading-none">{label}</span>
    </Link>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname, hash } = useDashboardNavHash();

  return (
    <div className="relative flex h-screen w-full flex-col bg-surface group/design-root overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:top-3 focus:left-4 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary-container focus:text-on-primary focus:font-headline focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div className="layout-container flex h-full grow flex-col">
        <AppHeader />

        <div className="flex flex-1 min-h-0 overflow-hidden">
          <aside className="hidden lg:flex w-64 border-r border-outline-variant/15 bg-surface p-6 flex-col gap-8 shrink-0 overflow-y-auto">
            <div className="flex flex-col gap-2">
              <SidebarSectionLink sectionId="bio" icon="badge" label="Bio" />
              <SidebarSectionLink
                sectionId="profile-edit"
                icon="edit_square"
                label="Edit profile"
              />
              <SidebarSectionLink
                sectionId="work-experience"
                icon="work"
                label="Work experience"
              />
              <SidebarSectionLink
                sectionId="post-translator"
                icon="translate"
                label="Post translator"
              />
            </div>
          </aside>

          <main
            id="main-content"
            className="flex-1 min-h-0 overflow-y-auto scroll-smooth bg-surface pb-[max(5rem,env(safe-area-inset-bottom))] lg:pb-0 motion-reduce:scroll-auto"
            tabIndex={-1}
          >
            {children}
          </main>
        </div>

        <nav
          className="fixed bottom-0 left-0 right-0 z-40 flex lg:hidden items-stretch justify-around gap-0 overflow-x-auto border-t border-outline-variant/15 bg-surface-container-lowest px-0.5 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.06)]"
          aria-label="Primary navigation"
        >
          <BottomSectionLink
            sectionId="profile-edit"
            pathname={pathname}
            hash={hash}
            icon="edit_square"
            label="Edit"
          />
          <BottomSectionLink
            sectionId="bio"
            pathname={pathname}
            hash={hash}
            icon="badge"
            label="Bio"
          />
          <BottomSectionLink
            sectionId="work-experience"
            pathname={pathname}
            hash={hash}
            icon="work"
            label="Work"
          />
          <BottomSectionLink
            sectionId="post-translator"
            pathname={pathname}
            hash={hash}
            icon="translate"
            label="Post"
          />
        </nav>
      </div>
    </div>
  );
}
