'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from '@/components/ui/Icon';
import FaqItem from '@/components/shared/FaqItem';
import TestimonialsSection from '@/components/landing/TestimonialsSection';
import LeakReportForm from '@/components/landing/LeakReportForm';
import { revenueLeakData } from '@/data/mock';
import { money } from '@/lib/utils';

export default function Landing() {
  const router = useRouter();

  useEffect(() => {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'page_view' }),
    }).catch(() => {});
  }, []);

  const scrollToForm = () => {
    document.getElementById('request-report')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[var(--porcelain)]">
      {/* Navbar */}
      <nav className="max-w-7xl mx-auto flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[var(--ink)] flex items-center justify-center">
            <Icon name="scissors" size={14} className="text-white" />
          </div>
          <span className="font-display text-lg tracking-tight">
            Marlowe &amp; Rose <span className="text-[var(--slate)] font-sans text-xs align-middle font-medium ml-1 hidden sm:inline">Revenue Intelligence</span>
          </span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--slate)]">
          <a href="#how" className="hover:text-[var(--ink)]">How it works</a>
          <a href="#features" className="hover:text-[var(--ink)]">What&apos;s included</a>
          <a href="#pricing" className="hover:text-[var(--ink)]">Pricing</a>
          <Link href="/sample-report" className="hover:text-[var(--ink)]">Sample report</Link>
          <a href="#faq" className="hover:text-[var(--ink)]">FAQ</a>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/login')} className="text-sm font-semibold whitespace-nowrap">
            Sign in
          </button>
          <button onClick={scrollToForm} className="btn-primary text-xs sm:text-sm !py-2 !px-3.5 sm:!py-2.5 sm:!px-5 whitespace-nowrap">
            Free Leak Report
          </button>
        </div>
      </nav>

      {/* Hero */}
      <header className="max-w-7xl mx-auto px-6 pt-10 pb-24 grid lg:grid-cols-2 gap-14 items-center">
        <div className="fade-up">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)] bg-[#FBE7E9] px-3 py-1.5 rounded-full mb-6">
            <Icon name="sparkle" size={13} /> Free one-time Leak Check · First 10 salons £39/mo
          </div>
          <h1 className="font-display text-[2.5rem] sm:text-6xl leading-[1.05] tracking-tight">
            See what no-shows and empty chairs cost your salon.
          </h1>
          <p className="text-lg text-[var(--slate)] mt-6 leading-relaxed max-w-lg">
            Send one anonymised export of your past appointments from Fresha, Timely or Phorest. Within 24 hours, get a clear 1-page report showing where money leaks, who is going quiet, and which weekday chairs sit empty.
          </p>
          <div className="flex flex-wrap items-center gap-4 mt-9">
            <button onClick={scrollToForm} className="btn-primary">
              Get my free Leak Report <Icon name="chevron" size={15} />
            </button>
            <a
              href="mailto:marloweandrose@gmail.com?subject=15-min%20Marlowe%20%26%20Rose%20Demo"
              className="btn-secondary flex items-center gap-2"
            >
              Book a 15-min demo
            </a>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link href="/sample-report" className="font-semibold text-[var(--rosewood-deep)] hover:underline inline-flex items-center gap-1.5">
              See a sample report <Icon name="chevron" size={13} />
            </Link>
            <button onClick={() => router.push('/app')} className="text-[var(--slate)] hover:text-[var(--ink)] underline text-xs">
              Or preview the interactive demo
            </button>
          </div>
          <p className="mt-8 text-xs text-[var(--slate)] font-medium">
            Works alongside <span className="text-[var(--ink)] font-semibold">Fresha · Timely · Phorest · Vagaro · Square</span> — no switching booking software.
          </p>
        </div>

        {/* Hero Visual */}
        <div className="relative fade-up" style={{ animationDelay: '150ms' }}>
          <div className="absolute -inset-6 bg-gradient-to-br from-[#F1DEE1] via-transparent to-[#DCEAE3] rounded-[2rem] blur-2xl opacity-70" />
          <div className="relative card p-6 rounded-[1.75rem] shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--slate)]">Sample daily briefing · Fictional salon</p>
                <p className="font-display text-xl mt-1">Good morning, Sarah.</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-[var(--ink)] flex items-center justify-center">
                <Icon name="sparkle" size={15} className="text-white" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-[var(--paper)] rounded-xl p-3.5">
                <p className="text-[11px] uppercase text-[var(--slate)] font-semibold">Sample revenue</p>
                <p className="font-mono text-2xl mt-1">£2,840</p>
              </div>
              <div className="bg-[var(--paper)] rounded-xl p-3.5">
                <p className="text-[11px] uppercase text-[var(--slate)] font-semibold">Appointments</p>
                <p className="font-mono text-2xl mt-1">46</p>
              </div>
              <div className="bg-[#FBE7E9] rounded-xl p-3.5">
                <p className="text-[11px] uppercase text-[var(--rosewood-deep)] font-semibold">High-risk bookings</p>
                <p className="font-mono text-2xl mt-1 text-[var(--rosewood-deep)]">4</p>
              </div>
              <div className="bg-[#FCF1E1] rounded-xl p-3.5">
                <p className="text-[11px] uppercase text-[#96712A] font-semibold">Quiet regulars</p>
                <p className="font-mono text-2xl mt-1 text-[#96712A]">5</p>
              </div>
            </div>
            <div className="stitch mb-4" />
            <p className="text-xs font-semibold uppercase text-[var(--slate)] mb-2">Example actions</p>
            <ul className="space-y-2 text-sm">
              {['Confirm 11 AM colour booking', 'Offer Wednesday afternoon gap to overdue regulars', 'Check in with 2 quiet VIP clients'].map((t, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[var(--sage-soft)] flex items-center justify-center flex-shrink-0">
                    <Icon name="check" size={11} className="text-[var(--sage)]" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      {/* How it works */}
      <section id="how" className="max-w-7xl mx-auto px-6 py-20 border-t border-[var(--line)]">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)] mb-3">How it works</p>
        <h2 className="font-display text-4xl max-w-xl mb-14">Three simple steps. Zero migration.</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              t: '1. Export your last 90 days',
              d: 'Export your last 90 days of appointments from Fresha, Timely or Phorest. It takes two minutes.',
              i: 'grid',
            },
            {
              t: '2. Remove client contact columns',
              d: 'Delete the name, phone and email columns, then send the file to us by email.',
              i: 'droplet',
            },
            {
              t: '3. Get your 1-page report in 24 hours',
              d: "See what no-shows cost you, which clients went quiet and what they're worth, and which weekday chairs sat empty.",
              i: 'sparkle',
            },
          ].map((s, i) => (
            <div key={i} className="fade-up" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="w-11 h-11 rounded-full bg-[var(--ink)] flex items-center justify-center mb-5">
                <Icon name={s.i} size={19} className="text-white" />
              </div>
              <h3 className="font-display text-xl mb-2">{s.t}</h3>
              <p className="text-[var(--slate)] text-sm leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features (Only what works today, in plain words) */}
      <section id="features" className="bg-[var(--ink)] text-white py-24">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#D98094] mb-3">What&apos;s included</p>
          <h2 className="font-display text-4xl max-w-xl mb-14">Built to find money, not just show numbers.</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                t: 'Where money leaks',
                d: 'See exactly how much you lost to no-shows, late cancellations and empty weekday chairs.',
                i: 'trenddown',
              },
              {
                t: "Who's likely to no-show",
                d: 'Score upcoming bookings from past attendance history so you know who to confirm first.',
                i: 'alert',
              },
              {
                t: "Who's going quiet",
                d: 'Spot regular clients slipping past their usual booking cycle and see what they are worth.',
                i: 'users',
              },
              {
                t: 'Which stylist rebooks best',
                d: 'Compare rebooking rates and chair use across your team without digging through spreadsheets.',
                i: 'star',
              },
            ].map((f, i) => (
              <div key={i} className="card-hover border border-white/10 rounded-2xl p-6 fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                <Icon name={f.i} size={20} className="text-[#D98094] mb-4" />
                <h3 className="font-display text-lg mb-2">{f.t}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Leaks section */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)]">Leak breakdown</p>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#FCF1E1] text-amber-950 border border-amber-300/70">
                Example salon, sample data
              </span>
            </div>
            <h2 className="font-display text-4xl mb-6">Every leak has a drip. We show you where they land.</h2>
            <p className="text-[var(--slate)] leading-relaxed mb-8">
              Revenue doesn&apos;t disappear all at once — it drips away, appointment by appointment. Marlowe &amp; Rose traces every drip back to a cause and a fix, so nothing gets written off as &quot;a slow week.&quot;
            </p>
            <div className="space-y-4">
              {revenueLeakData.slice(0, 3).map((r, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium">{r.label}</span>
                    <span className="font-mono text-[var(--slate)]">{money(r.amt)}/wk <span className="text-[11px]">(sample data)</span></span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--paper)] overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${r.value * 2.2}%`, background: r.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative h-80 flex items-end justify-center gap-8">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="relative w-1.5 h-40 bg-[var(--paper)] rounded-full overflow-hidden">
                <div className="drip" style={{ left: 0, animationDelay: `${i * 0.6}s` }} />
              </div>
            ))}
            <div className="absolute bottom-0 w-full h-3 bg-[var(--paper)] rounded-full" />
          </div>
        </div>
      </section>

      {/* Founder Note & Future Testimonials */}
      <TestimonialsSection />

      {/* Pricing */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-24">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)] mb-3 text-center">Pricing</p>
        <h2 className="font-display text-4xl mb-4 text-center">Start with a free one-time Leak Check.</h2>
        <p className="text-center text-[var(--slate)] text-sm max-w-md mx-auto mb-14">
          Test it on one past export first. Only pay if you want ongoing monthly reports afterward.
        </p>
        <div className="max-w-lg mx-auto">
          <div className="bg-[var(--ink)] text-white rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden fade-up">
            {/* Free One-Time Leak Check First */}
            <div className="rounded-2xl bg-white/10 border border-white/15 p-5 mb-7">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-[var(--rosewood)] text-white px-3 py-1 rounded-full">
                  Step 1 · One-time free check
                </span>
                <span className="font-display text-2xl">£0</span>
              </div>
              <p className="text-sm text-white/90 font-medium">
                1-page Revenue Leak Report from one past export, delivered in 24 hours.
              </p>
              <p className="text-xs text-white/60 mt-1">
                No card required · Zero obligation
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D98094]">
                Founding rate · First 10 salons
              </p>
              <span className="text-xs text-white/50 line-through">Standard £79/mo</span>
            </div>
            <div className="pb-6 border-b border-white/10 flex items-baseline gap-2">
              <span className="font-display text-5xl">£39</span>
              <span className="text-white/60 text-base font-normal">/ month</span>
              <span className="text-xs text-white/40 ml-auto font-medium">£79/mo after first 10 · Cancel anytime</span>
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-[#D98094] mt-6 mb-4">Everything included:</p>
            <ul className="space-y-3 text-sm mb-8">
              {[
                'Unlimited chairs & stylist profiles',
                'Revenue leak breakdown & quiet-client list',
                'No-show risk scoring from booking history',
                'Staff rebooking & chair utilisation benchmarks',
                'AI advisor grounded in your salon numbers',
                'CSV export onboarding (Fresha, Timely, Phorest, Vagaro, Square)',
                'Direct founder support',
              ].map((f, j) => (
                <li key={j} className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                    <Icon name="check" size={13} className="text-[#D98094]" />
                  </span>
                  <span className="text-white/90">{f}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={scrollToForm}
              className="w-full text-center rounded-full py-3.5 font-semibold text-sm bg-white text-[var(--ink)] hover:bg-[#FBE7E9] transition-colors"
            >
              Get my free Leak Report
            </button>
            <p className="text-center text-xs text-white/50 mt-4">
              No hidden setup fees · No long-term lock-in
            </p>
          </div>
        </div>
      </section>

      {/* Request Form */}
      <section id="request-report" className="bg-[var(--paper)] py-24">
        <div className="max-w-2xl mx-auto px-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)] mb-3 text-center">
            Free One-Time Leak Check
          </p>
          <h2 className="font-display text-3xl sm:text-4xl mb-4 text-center">
            Get your free Leak Report
          </h2>
          <p className="text-center text-sm text-[var(--slate)] mb-10">
            Tell us which booking system you use. We&apos;ll send simple 2-minute export instructions so you don&apos;t have to share any client names, phones, or emails.
          </p>
          <LeakReportForm />
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-6 py-24">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)] mb-3 text-center">FAQ</p>
        <h2 className="font-display text-4xl mb-12 text-center">Questions, answered plainly.</h2>
        <div className="space-y-3">
          {[
            {
              q: 'What do I send you?',
              a: 'Just a CSV or Excel export of your last 90 days of appointments from Fresha, Timely, Phorest, Vagaro, or Square (date, time, service, price, status, stylist, and an anonymous client ID).',
            },
            {
              q: "Do I need to give you my clients' names?",
              a: 'No. Please delete the client name, phone number, and email columns before sending the file. We match repeat visits using an anonymous client ID so you can look up the right people inside your own system.',
            },
            {
              q: 'What happens to my file?',
              a: 'We use your export strictly to build your 1-page Leak Report, and we permanently delete the file within 7 days of sending your report—or immediately if you ask us to.',
            },
            {
              q: 'How fast do I get the report?',
              a: 'Within 24 hours of sending your anonymised export.',
            },
            {
              q: 'Who is behind this?',
              a: 'Marlowe & Rose is an independent software project built for hair and beauty salons. You can reach us directly anytime at marloweandrose@gmail.com.',
            },
            {
              q: 'Does this replace Fresha?',
              a: "No. Marlowe & Rose sits alongside the booking system you already use — it's an analysis and retention layer, not a new calendar to migrate into.",
            },
            {
              q: 'Is my data safe?',
              a: 'Yes. Traffic on the site is encrypted in transit over HTTPS, you remove all personal client contact details before sending your export, and nothing is ever shared outside your salon.',
            },
          ].map((f, i) => (
            <FaqItem key={i} f={f} />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[var(--ink)] text-white/70 py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between gap-10">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                <Icon name="scissors" size={14} className="text-white" />
              </div>
              <span className="font-display text-lg text-white">Marlowe &amp; Rose</span>
            </div>
            <p className="text-xs max-w-xs leading-relaxed">
              Revenue intelligence for independent salons across the UK &amp; US.
            </p>
            <a href="mailto:marloweandrose@gmail.com" className="text-xs text-[#D98094] hover:underline mt-2 inline-block">
              marloweandrose@gmail.com
            </a>
          </div>
          <div className="grid grid-cols-3 gap-10 text-sm">
            <div>
              <p className="text-white font-semibold mb-3 text-xs uppercase tracking-wide">Product</p>
              <ul className="space-y-2">
                <li><a href="#features" className="hover:text-white">What&apos;s included</a></li>
                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                <li><Link href="/sample-report" className="hover:text-white">Sample report</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-white font-semibold mb-3 text-xs uppercase tracking-wide">Get started</p>
              <ul className="space-y-2">
                <li><a href="#request-report" className="hover:text-white">Free Leak Report</a></li>
                <li><Link href="/login" className="hover:text-white">Sign in</Link></li>
                <li><a href="mailto:marloweandrose@gmail.com" className="hover:text-white">Contact</a></li>
              </ul>
            </div>
            <div>
              <p className="text-white font-semibold mb-3 text-xs uppercase tracking-wide">Legal</p>
              <ul className="space-y-2">
                <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-10 pt-6 border-t border-white/10 text-xs flex flex-wrap justify-between gap-2">
          <span>© 2026 Marlowe &amp; Rose. All rights reserved.</span>
          <span>Contact: marloweandrose@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
