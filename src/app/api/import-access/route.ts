import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const COOKIE_NAME = 'mr_csv_access';

function getValidTokens(): string[] {
  const raw = process.env.CSV_IMPORT_ACCESS_TOKENS || '';
  return raw
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

function safeMatches(candidate: string, allowedList: string[]): boolean {
  const candidateBuf = Buffer.from(candidate);
  for (const allowed of allowedList) {
    const allowedBuf = Buffer.from(allowed);
    if (candidateBuf.length === allowedBuf.length && crypto.timingSafeEqual(candidateBuf, allowedBuf)) {
      return true;
    }
  }
  return false;
}

export async function GET() {
  const store = await cookies();
  const hasCookie = store.get(COOKIE_NAME)?.value === 'granted';
  return NextResponse.json({ unlocked: hasCookie });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { token?: unknown };
    if (typeof body.token !== 'string' || body.token.trim().length < 6) {
      return NextResponse.json(
        { unlocked: false, message: 'Please enter a valid access token.' },
        { status: 400 }
      );
    }

    const candidate = body.token.trim();
    const allowedTokens = getValidTokens();
    let isValid = allowedTokens.length > 0 && safeMatches(candidate, allowedTokens);

    // Also verify against database-backed codes created in /admin (zero redeploy)
    if (!isValid) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      try {
        const verifyRes = await fetch(`${apiBase}/api/admin/verify-code`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: candidate }),
        });
        if (verifyRes.ok) {
          const data = (await verifyRes.json()) as { valid?: boolean };
          isValid = data?.valid === true;
        }
      } catch {
        // Backend unreachable — fall back to env var result only
      }
    }

    if (!isValid) {
      return NextResponse.json(
        { unlocked: false, message: 'Invalid, revoked, or expired access code.' },
        { status: 403 }
      );
    }

    const res = NextResponse.json({ unlocked: true, message: 'CSV Import unlocked for this session.' });
    res.cookies.set(COOKIE_NAME, 'granted', {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });
    return res;
  } catch {
    return NextResponse.json({ unlocked: false, message: 'Invalid request.' }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ unlocked: false });
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
