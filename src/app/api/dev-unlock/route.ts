import { NextResponse } from 'next/server';
import {
  buildSetCookieHeader,
  createUnlockCookieValue,
  getCookieMaxAgeSeconds,
  getDevPreviewPassword,
  getDevPreviewSecret,
  isDevPreviewLockActive,
  sanitizeDevPreviewNext,
  verifyDevPreviewPassword,
} from '@/lib/dev-preview-lock/dev-preview-lock.service';

export async function POST(request: Request) {
  if (!isDevPreviewLockActive()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const secret = getDevPreviewSecret();
  const expected = getDevPreviewPassword();
  if (!secret || !expected) {
    return NextResponse.json(
      { error: 'Server misconfiguration' },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const obj =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const password = typeof obj.password === 'string' ? obj.password : '';
  const next = sanitizeDevPreviewNext(obj.next);

  const valid = await verifyDevPreviewPassword(password, expected);
  if (!valid) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
  }

  const maxAge = getCookieMaxAgeSeconds();
  const value = await createUnlockCookieValue(secret, maxAge);
  const secure = process.env.NODE_ENV === 'production';
  const setCookie = buildSetCookieHeader(value, maxAge, secure);

  const origin = new URL(request.url).origin;
  const target = new URL(next, origin);
  if (target.origin !== origin) {
    return NextResponse.json({ error: 'Invalid redirect' }, { status: 400 });
  }

  const res = NextResponse.redirect(target, 302);
  res.headers.append('Set-Cookie', setCookie);
  return res;
}
