'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

// Onboarding gate is off: the app is for personal use for now, not open to the public yet.
// Flip to true when you want to force first-time users through /onboarding again.
const ONBOARDING_ENABLED = false;

function SidebarNavLink({
  href,
  pathname,
  icon,
  label,
}: {
  href: string;
  pathname: string | null;
  icon: string;
  label: string;
}) {
  const active = pathname === href;
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${active ? 'bg-primary-container text-on-primary shadow-lg shadow-primary/20' : 'text-on-surface-variant hover:bg-surface-container'}`}
      aria-current={active ? 'page' : undefined}
    >
      <span
        className="material-symbols-outlined"
        style={{
          fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0",
        }}
      >
        {icon}
      </span>
      <p className="text-sm font-medium">{label}</p>
    </Link>
  );
}

function BottomNavLink({
  href,
  pathname,
  icon,
  label,
}: {
  href: string;
  pathname: string | null;
  icon: string;
  label: string;
}) {
  const active = pathname === href;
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
  const pathname = usePathname();
  const router = useRouter();
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<
    boolean | null
  >(ONBOARDING_ENABLED ? null : true);

  useEffect(() => {
    if (!ONBOARDING_ENABLED) return;
    setHasCompletedOnboarding(
      localStorage.getItem('hasCompletedOnboarding') === 'true',
    );
  }, []);

  useEffect(() => {
    if (!ONBOARDING_ENABLED) return;
    if (hasCompletedOnboarding === null) return;
    if (!hasCompletedOnboarding && pathname !== '/onboarding') {
      router.replace('/onboarding');
    }
  }, [hasCompletedOnboarding, pathname, router]);

  if (ONBOARDING_ENABLED && hasCompletedOnboarding === null) {
    return <div className="min-h-screen w-full bg-surface" aria-hidden />;
  }

  if (
    ONBOARDING_ENABLED &&
    !hasCompletedOnboarding &&
    pathname !== '/onboarding'
  ) {
    return null;
  }

  return (
    <div className="relative flex h-screen w-full flex-col bg-surface group/design-root overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:top-3 focus:left-4 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary-container focus:text-on-primary focus:font-headline focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div className="layout-container flex h-full grow flex-col">
        <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-outline-variant/15 bg-surface-container-lowest px-4 sm:px-6 lg:px-10 py-3 shrink-0">
          <div className="flex items-center gap-8 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-3 sm:gap-4 text-on-surface min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest"
            >
              <div className="size-6 shrink-0 text-primary">
                <svg
                  fill="none"
                  viewBox="0 0 48 48"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    clipRule="evenodd"
                    d="M39.475 21.6262C40.358 21.4363 40.6863 21.5589 40.7581 21.5934C40.7876 21.655 40.8547 21.857 40.8082 22.3336C40.7408 23.0255 40.4502 24.0046 39.8572 25.2301C38.6799 27.6631 36.5085 30.6631 33.5858 33.5858C30.6631 36.5085 27.6632 38.6799 25.2301 39.8572C24.0046 40.4502 23.0255 40.7407 22.3336 40.8082C21.8571 40.8547 21.6551 40.7875 21.5934 40.7581C21.5589 40.6863 21.4363 40.358 21.6262 39.475C21.8562 38.4054 22.4689 36.9657 23.5038 35.2817C24.7575 33.2417 26.5497 30.9744 28.7621 28.762C30.9744 26.5497 33.2417 24.7574 35.2817 23.5037C36.9657 22.4689 38.4054 21.8562 39.475 21.6262ZM4.41189 29.2403L18.7597 43.5881C19.8813 44.7097 21.4027 44.9179 22.7217 44.7893C24.0585 44.659 25.5148 44.1631 26.9723 43.4579C29.9052 42.0387 33.2618 39.5667 36.4142 36.4142C39.5667 33.2618 42.0387 29.9052 43.4579 26.9723C44.1631 25.5148 44.659 24.0585 44.7893 22.7217C44.9179 21.4027 44.7097 19.8813 43.5881 18.7597L29.2403 4.41187C27.8527 3.02428 25.8765 3.02573 24.2861 3.36776C22.6081 3.72863 20.7334 4.58419 18.8396 5.74801C16.4978 7.18716 13.9881 9.18353 11.5858 11.5858C9.18354 13.988 7.18717 16.4978 5.74802 18.8396C4.58421 20.7334 3.72865 22.6081 3.36778 24.2861C3.02574 25.8765 3.02429 27.8527 4.41189 29.2403Z"
                    fill="currentColor"
                    fillRule="evenodd"
                  ></path>
                </svg>
              </div>
              <span className="text-on-surface text-lg sm:text-xl font-headline font-extrabold tracking-tight truncate">
                ProBridge
              </span>
            </Link>
          </div>
        </header>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          <aside className="hidden lg:flex w-64 border-r border-outline-variant/15 bg-surface p-6 flex-col gap-8 shrink-0 overflow-y-auto">
            <div className="flex flex-col gap-2">
              <SidebarNavLink
                href="/profile"
                pathname={pathname}
                icon="person"
                label="Profile"
              />
              <SidebarNavLink
                href="/dashboard"
                pathname={pathname}
                icon="translate"
                label="Translator"
              />
            </div>
          </aside>

          <main
            id="main-content"
            className="flex-1 min-h-0 overflow-y-auto bg-surface pb-[max(5rem,env(safe-area-inset-bottom))] lg:pb-0"
            tabIndex={-1}
          >
            {children}
          </main>
        </div>

        <nav
          className="fixed bottom-0 left-0 right-0 z-40 flex lg:hidden items-stretch justify-around border-t border-outline-variant/15 bg-surface-container-lowest px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.06)]"
          aria-label="Primary navigation"
        >
          <BottomNavLink
            href="/dashboard"
            pathname={pathname}
            icon="translate"
            label="Translator"
          />
          <BottomNavLink
            href="/profile"
            pathname={pathname}
            icon="person"
            label="Profile"
          />
        </nav>
      </div>
    </div>
  );
}
