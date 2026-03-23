/**
 * Dev preview site lock — Next.js App Router (Edge-safe cookie verification).
 * Password checks run in Route Handlers only; middleware only verifies the signed cookie.
 */

export const DEV_PREVIEW_COOKIE_NAME = 'dev_preview_unlock';

const DEFAULT_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const MIN_SECRET_LENGTH = 16;

function getEnv(): NodeJS.ProcessEnv {
  return process.env;
}

export function isDevPreviewLockEnabled(): boolean {
  const v = getEnv().DEV_PREVIEW_ENABLED;
  return v === 'true' || v === '1';
}

/** Gate is on and env has password + sufficiently long signing secret. */
export function isDevPreviewLockActive(): boolean {
  if (!isDevPreviewLockEnabled()) return false;
  const pw = getDevPreviewPassword();
  const sec = getDevPreviewSecret();
  return Boolean(pw && sec && sec.length >= MIN_SECRET_LENGTH);
}

export function getDevPreviewPassword(): string | undefined {
  const p = getEnv().DEV_PREVIEW_PASSWORD;
  return p && p.length > 0 ? p : undefined;
}

export function getDevPreviewSecret(): string | undefined {
  const s = getEnv().DEV_PREVIEW_SECRET;
  return s && s.length > 0 ? s : undefined;
}

export function getCookieMaxAgeSeconds(): number {
  const raw = getEnv().DEV_PREVIEW_COOKIE_MAX_AGE;
  if (!raw) return DEFAULT_MAX_AGE_SEC;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_AGE_SEC;
}

function utf8Bytes(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(buf);
}

/** Constant-time compare of digests (Edge + Node). */
async function timingSafeEqualBytes(
  a: Uint8Array,
  b: Uint8Array,
): Promise<boolean> {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

/**
 * Verifies password against env (compare SHA-256 digests in constant time).
 * Use only in Route Handlers / Server Actions, not in middleware.
 */
export async function verifyDevPreviewPassword(
  input: string,
  expected: string | undefined,
): Promise<boolean> {
  if (!expected) return false;
  const [ha, hb] = await Promise.all([
    sha256(utf8Bytes(input)),
    sha256(utf8Bytes(expected)),
  ]);
  return timingSafeEqualBytes(ha, hb);
}

function base64UrlEncode(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]!);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecodeToBytes(s: string): Uint8Array | null {
  try {
    const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + pad;
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    utf8Bytes(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export type DevPreviewCookiePayload = {
  exp: number;
};

export async function createUnlockCookieValue(
  secret: string,
  maxAgeSeconds: number,
): Promise<string> {
  const exp = Date.now() + maxAgeSeconds * 1000;
  const payload: DevPreviewCookiePayload = { exp };
  const payloadStr = JSON.stringify(payload);
  const payloadBytes = utf8Bytes(payloadStr);
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, payloadBytes);
  const sig = new Uint8Array(sigBuf);
  return `${base64UrlEncode(payloadBytes)}.${base64UrlEncode(sig)}`;
}

export async function verifyUnlockCookie(
  cookieValue: string | undefined,
  secret: string | undefined,
): Promise<boolean> {
  if (!cookieValue || !secret) return false;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;
  const payloadBytes = base64UrlDecodeToBytes(payloadB64);
  const sigBytes = base64UrlDecodeToBytes(sigB64);
  if (!payloadBytes || !sigBytes) return false;

  let payloadStr: string;
  try {
    payloadStr = new TextDecoder().decode(payloadBytes);
  } catch {
    return false;
  }

  const key = await importHmacKey(secret);
  const ok = await crypto.subtle.verify('HMAC', key, sigBytes, payloadBytes);
  if (!ok) return false;

  let parsed: DevPreviewCookiePayload;
  try {
    parsed = JSON.parse(payloadStr) as DevPreviewCookiePayload;
  } catch {
    return false;
  }

  if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
    return false;
  }

  return true;
}

export function sanitizeDevPreviewNext(next: unknown): string {
  if (typeof next !== 'string' || next.length === 0) return '/';
  if (!next.startsWith('/') || next.startsWith('//')) return '/';
  return next;
}

export function buildSetCookieHeader(
  value: string,
  maxAgeSeconds: number,
  secure: boolean,
): string {
  const parts = [
    `${DEV_PREVIEW_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
