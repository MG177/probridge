import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import {
  DEV_PREVIEW_COOKIE_NAME,
  isDevPreviewLockActive,
  verifyUnlockCookie,
} from '@/lib/dev-preview-lock/dev-preview-lock.service';

const APP_PATHS = ['/dashboard', '/onboarding'];

function isAppPath(pathname: string) {
  return APP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isDevPreviewLockActive()) {
    const skipDevLock =
      pathname.startsWith('/_next') ||
      pathname === '/favicon.ico' ||
      pathname === '/api/dev-unlock' ||
      pathname === '/dev-lock' ||
      pathname.startsWith('/api/auth') ||
      pathname === '/api/register' ||
      pathname.startsWith('/api/profile') ||
      pathname.startsWith('/api/generate') ||
      pathname.startsWith('/api/interview');

    if (!skipDevLock) {
      const secret = process.env.DEV_PREVIEW_SECRET;
      const cookie = request.cookies.get(DEV_PREVIEW_COOKIE_NAME)?.value;
      const ok = await verifyUnlockCookie(cookie, secret);
      if (!ok) {
        const url = request.nextUrl.clone();
        url.pathname = '/dev-lock';
        const returnTo =
          request.nextUrl.pathname + (request.nextUrl.search || '');
        url.searchParams.set('next', returnTo);
        return NextResponse.redirect(url);
      }
    }
  }

  if (
    pathname.startsWith('/api/auth') ||
    pathname === '/api/register' ||
    pathname.startsWith('/api/profile') ||
    pathname.startsWith('/api/generate') ||
    pathname.startsWith('/api/interview')
  ) {
    return NextResponse.next();
  }

  if (isAppPath(pathname)) {
    const token = await getToken({
      req: request,
      secret: process.env.AUTH_SECRET,
    });

    if (!token) {
      const url = new URL('/auth/sign-in', request.url);
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }

    const onboardingEnabled = process.env.VERCEL_ENV === 'production';
    const completed = token.hasCompletedOnboarding === true;
    if (onboardingEnabled && pathname !== '/onboarding' && !completed) {
      return NextResponse.redirect(new URL('/onboarding', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|ico|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
