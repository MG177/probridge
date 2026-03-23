import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import {
  DEV_PREVIEW_COOKIE_NAME,
  isDevPreviewLockActive,
  verifyUnlockCookie,
} from '@/lib/dev-preview-lock/dev-preview-lock.service';

export async function middleware(request: NextRequest) {
  if (!isDevPreviewLockActive()) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/_next')) {
    return NextResponse.next();
  }

  if (pathname === '/favicon.ico') {
    return NextResponse.next();
  }

  if (pathname === '/api/dev-unlock') {
    return NextResponse.next();
  }

  if (pathname === '/dev-lock') {
    return NextResponse.next();
  }

  const secret = process.env.DEV_PREVIEW_SECRET;
  const cookie = request.cookies.get(DEV_PREVIEW_COOKIE_NAME)?.value;
  const ok = await verifyUnlockCookie(cookie, secret);

  if (ok) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = '/dev-lock';
  const returnTo = request.nextUrl.pathname + (request.nextUrl.search || '');
  url.searchParams.set('next', returnTo);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|ico|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
