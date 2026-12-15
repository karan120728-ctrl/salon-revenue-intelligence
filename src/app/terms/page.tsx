import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of service for Marlowe & Rose free Leak Reports and monthly plans.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--porcelain)] text-[var(--ink)] px-6 py-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/" className="text-sm font-semibold text-[var(--rosewood-deep)] hover:underline">
          ← Back to Marlowe &amp; Rose
        </Link>
        <h1 className="font-display text-4xl">Terms of Service</h1>
        <p className="text-xs text-[var(--slate)]">Last updated: December 2026</p>

        <div className="card p-7 bg-white space-y-5 text-sm leading-relaxed text-[var(--slate)]">
          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">1. Service Overview</h2>
            <p>
              Marlowe &amp; Rose is operated by <strong className="text-[var(--ink)]">Karan Waman</strong> (based in India) and provides salon revenue analysis, free Leak Reports, and software tools to help independent salons spot no-show costs, quiet regulars, and empty chair gaps.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">2. Free Leak Report</h2>
            <p>
              The one-time free Leak Check carries zero obligation and requires no payment details. You are responsible for ensuring you remove personal client identifiers (names, phone numbers, emails) from any CSV file before emailing it to us, in line with your local data protection laws.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">3. Monthly Subscription</h2>
            <p>
              If you choose to continue after your free one-time check, founding salons (first 10 salons) pay £39/month and standard plans are £79/month. Subscriptions are billed monthly and can be cancelled at any time before the next billing date by emailing{' '}
              <a href="mailto:marloweandrose@gmail.com" className="text-[var(--rosewood-deep)] underline">
                marloweandrose@gmail.com
              </a>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">4. Advisory Estimates</h2>
            <p>
              All revenue leak figures, no-show risk scores, and recommendations are decision-support estimates based on the booking history you provide. Final pricing, deposit policies, and client communications remain under your salon&apos;s control.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
