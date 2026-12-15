import { NextResponse } from 'next/server';

const requestHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = requestHits.get(ip);
  if (!entry || entry.resetAt <= now) {
    requestHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 10;
}

const ALLOWED_SYSTEMS = new Set([
  'Fresha',
  'Timely',
  'Phorest',
  'Vagaro',
  'Square',
  'GlossGenius',
  'Other',
]);

export async function POST(req: Request) {
  try {
    const forwarded = req.headers.get('x-forwarded-for');
    const ip = (forwarded ? forwarded.split(',')[0] : req.headers.get('x-real-ip'))?.trim() || 'unknown';
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { success: false, message: 'Too many requests. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const ownerName = typeof body.ownerName === 'string' ? body.ownerName.trim() : '';
    const salonName = typeof body.salonName === 'string' ? body.salonName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const bookingSystem = typeof body.bookingSystem === 'string' ? body.bookingSystem.trim() : '';
    const chairs = Number(body.chairs);
    const consent = body.consent === true;

    if (!ownerName || ownerName.length > 100) {
      return NextResponse.json({ success: false, message: 'Please enter your name.' }, { status: 400 });
    }
    if (!salonName || salonName.length > 120) {
      return NextResponse.json({ success: false, message: 'Please enter your salon name.' }, { status: 400 });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: false, message: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!ALLOWED_SYSTEMS.has(bookingSystem)) {
      return NextResponse.json({ success: false, message: 'Please select your booking system.' }, { status: 400 });
    }
    if (!Number.isFinite(chairs) || chairs < 1 || chairs > 200) {
      return NextResponse.json({ success: false, message: 'Please enter a valid number of chairs.' }, { status: 400 });
    }
    if (!consent) {
      return NextResponse.json({ success: false, message: 'Please tick the consent box to continue.' }, { status: 400 });
    }

    console.info('[LeakReportRequest]', {
      ownerName,
      salonName,
      email,
      bookingSystem,
      chairs: Math.round(chairs),
      timestamp: new Date().toISOString(),
    });

    // Optional automatic email via Resend if RESEND_API_KEY is configured
    let emailSent = false;
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${resendKey.trim()}`,
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM || 'Marlowe & Rose <onboarding@resend.dev>',
            to: [email],
            reply_to: 'marloweandrose@gmail.com',
            subject: `How to export your 90-day ${bookingSystem} file for your free Leak Report`,
            text: [
              `Hi ${ownerName},`,
              '',
              `Thanks for requesting a free Revenue Leak Report for ${salonName}!`,
              '',
              'Here are the 3 quick steps (takes ~2 minutes):',
              `1. Export your last 90 days of appointments from ${bookingSystem} as CSV or Excel.`,
              '2. Delete the client Name, Phone, and Email columns so no personal client details are shared.',
              '3. Reply to marloweandrose@gmail.com with the file attached.',
              '',
              'You will receive your 1-page Leak Report within 24 hours, and we permanently delete your file within 7 days.',
              '',
              'Best,',
              'Karan Waman',
              'Founder, Marlowe & Rose',
            ].join('\n'),
          }),
        });
        emailSent = res.ok;
      } catch (err) {
        console.warn('[LeakReportRequest] Resend email failed:', err);
      }
    }

    return NextResponse.json({
      success: true,
      emailSent,
      message: 'Thanks, check your email for export instructions.',
    });
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request.' }, { status: 400 });
  }
}
