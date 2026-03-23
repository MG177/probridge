import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import clientPromise from '@/lib/mongodb';

const MIN_PASSWORD = 8;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const { email, password, name } = body as {
    email?: string;
    password?: string;
    name?: string;
  };

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return NextResponse.json(
      { error: 'A valid email is required' },
      { status: 400 },
    );
  }

  if (!password || typeof password !== 'string') {
    return NextResponse.json(
      { error: 'Password is required' },
      { status: 400 },
    );
  }

  if (password.length < MIN_PASSWORD) {
    return NextResponse.json(
      { error: `Password must be at least ${MIN_PASSWORD} characters` },
      { status: 400 },
    );
  }

  const normalizedEmail = email.toLowerCase().trim();
  const displayName =
    typeof name === 'string' && name.trim() ? name.trim() : null;

  const client = await clientPromise;
  const users = client.db().collection('users');

  const existing = await users.findOne({ email: normalizedEmail });
  if (existing) {
    return NextResponse.json(
      { error: 'An account with this email already exists' },
      { status: 409 },
    );
  }

  const hashed = await bcrypt.hash(password, 12);
  await users.insertOne({
    email: normalizedEmail,
    name: displayName,
    emailVerified: null,
    image: null,
    password: hashed,
  });

  return NextResponse.json({ ok: true });
}
