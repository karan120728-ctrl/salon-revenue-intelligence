import Link from 'next/link';
import type { Metadata } from 'next';
import Icon from '@/components/ui/Icon';

export const metadata: Metadata = {
  title: 'Sample Leak Report (Fictional Salon)',
  description: 'See an example 1-page salon revenue leak report showing no-show costs, quiet regulars, and empty chair hours.',
};

const FICTIONAL_LAPSED_CLIENTS = [
  { id: 'Client #104', usualCycle: 'Every 6 weeks', lastVisit: '11 weeks ago', overdue: '5 weeks overdue', estLtv: '£1,840', action: 'Personal check-in + priority weekday slot' },
  { id: 'Client #219', usualCycle: 'Every 6 weeks', lastVisit: '14 weeks ago', overdue: '8 weeks overdue', estLtv: '£2,210', action: 'Warm SMS with 2 open times next week' },
  { id: 'Client #087', usualCycle: 'Every 5 weeks', lastVisit: '9 weeks ago', overdue: '4 weeks overdue', estLtv: '£1,120', action: 'Complimentary gloss add-on incentive' },
  { id: 'Client #312', usualCycle: 'Every 6 weeks', lastVisit: '10 weeks ago', overdue: '4 weeks overdue', estLtv: '£1,360', action: 'Stylist check-in message' },
  { id: 'Client #156', usualCycle: 'Every 6 weeks', lastVisit: '7 weeks ago', overdue: '1 week overdue', estLtv: '£960', action: 'Gentle rebooking nudge' },
];

export default function SampleReportPage() {
  return (
    <div className="min-h-screen bg-[var(--porcelain)] text-[var(--ink)]">
      {/* Top Bar */}
      <nav className="max-w-5xl mx-auto flex items-center justify-between px-6 py-6 border-b border-[var(--line)]">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[var(--ink)] flex items-center justify-center">
            <Icon name="scissors" size={14} className="text-white" />
          </div>
          <span className="font-display text-lg tracking-tight">Marlowe &amp; Rose</span>
        </Link>
        <Link href="/#request-report" className="btn-primary text-sm !py-2.5 !px-5">
          Get my free Leak Report
        </Link>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-12 space-y-10">
        {/* Fictional Label Banner */}
        <div className="rounded-2xl bg-[#FCF1E1] border border-amber-300/80 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider bg-amber-900 text-white px-2.5 py-1 rounded-full">
              Sample, fictional salon
            </span>
            <p className="text-sm text-amber-950 font-medium">
              All numbers and client IDs below belong to a fictional 4-chair salon to show what your report looks like.
            </p>
          </div>
          <Link href="/" className="text-xs font-semibold underline text-amber-950">
            Back to home
          </Link>
        </div>

        {/* Report Header */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)] mb-2">
            90-Day Revenue Leak Report · Sample
          </p>
          <h1 className="font-display text-3xl sm:text-4xl">
            The Copper Comb (Fictional 4-Chair Salon)
          </h1>
          <p className="text-sm text-[var(--slate)] mt-2">
            Generated from a 90-day anonymised booking export (client names, phones, and emails removed).
          </p>
        </div>

        {/* 3 Core Leak Summary Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="card p-6 bg-white">
            <p className="text-xs uppercase font-semibold text-[var(--rosewood-deep)]">What no-shows cost (90 days)</p>
            <p className="font-mono text-3xl mt-2">£2,940</p>
            <p className="text-xs text-[var(--slate)] mt-2">19 missed slots · mostly first-time colour bookings</p>
          </div>
          <div className="card p-6 bg-white">
            <p className="text-xs uppercase font-semibold text-[var(--gold)]">Clients going quiet (at risk)</p>
            <p className="font-mono text-3xl mt-2">£7,490</p>
            <p className="text-xs text-[var(--slate)] mt-2">Combined lifetime value of 5 overdue regulars</p>
          </div>
          <div className="card p-6 bg-white">
            <p className="text-xs uppercase font-semibold text-[var(--slate)]">Empty weekday chair hours</p>
            <p className="font-mono text-3xl mt-2">38 hrs</p>
            <p className="text-xs text-[var(--slate)] mt-2">Heaviest gap: Tuesday &amp; Wednesday 1 PM – 4 PM</p>
          </div>
        </div>

        {/* Table of Lapsed Clients */}
        <div className="card p-6 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-xl">Quiet regular clients to re-engage</h2>
              <p className="text-xs text-[var(--slate)]">
                Matched by anonymous Client ID so you can look them up in your own system without sharing personal details.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--paper)] text-[var(--slate)]">
              Sample, fictional salon
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-[var(--slate)] border-b border-[var(--line)]">
                  <th className="py-2.5 pr-4">Client ID</th>
                  <th className="py-2.5 pr-4">Usual cycle</th>
                  <th className="py-2.5 pr-4">Last visit</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Est. LTV</th>
                  <th className="py-2.5">Suggested next step</th>
                </tr>
              </thead>
              <tbody>
                {FICTIONAL_LAPSED_CLIENTS.map((c) => (
                  <tr key={c.id} className="border-b border-[var(--line)] last:border-0">
                    <td className="py-3 pr-4 font-mono font-semibold">{c.id}</td>
                    <td className="py-3 pr-4 text-[var(--slate)]">{c.usualCycle}</td>
                    <td className="py-3 pr-4 text-[var(--slate)]">{c.lastVisit}</td>
                    <td className="py-3 pr-4">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-[var(--rosewood-deep)]">
                        {c.overdue}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono font-semibold">{c.estLtv}</td>
                    <td className="py-3 text-[var(--slate)]">{c.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="bg-[var(--ink)] text-white rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl">Want this report for your own salon?</h2>
            <p className="text-sm text-white/70 mt-2 max-w-xl">
              Start with a free one-time Leak Check (£0). Delete client names, phones, and emails before sending — get your 1-page report within 24 hours (£39/mo for the first 10 salons if you continue).
            </p>
          </div>
          <Link
            href="/#request-report"
            className="rounded-full px-6 py-3.5 text-sm font-semibold bg-white text-[var(--ink)] hover:bg-[#FBE7E9] transition-colors flex-shrink-0"
          >
            Get my free Leak Report
          </Link>
        </div>
      </main>
    </div>
  );
}
