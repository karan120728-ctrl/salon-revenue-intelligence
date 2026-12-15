import { NextResponse } from 'next/server';

// Cookie-free, privacy-first in-memory event counter (no cookies, no PII).
const counters = {
  page_view: 0,
  form_submit: 0,
};

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { event?: unknown };
    if (body.event === 'page_view') counters.page_view += 1;
    else if (body.event === 'form_submit') counters.form_submit += 1;
    else return NextResponse.json({ ok: false }, { status: 400 });

    console.info('[Metrics]', { event: body.event, ...counters });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
