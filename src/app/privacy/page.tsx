import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Marlowe & Rose handles salon export files and contact information.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--porcelain)] text-[var(--ink)] px-6 py-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/" className="text-sm font-semibold text-[var(--rosewood-deep)] hover:underline">
          ← Back to Marlowe &amp; Rose
        </Link>
        <h1 className="font-display text-4xl">Privacy Policy</h1>
        <p className="text-xs text-[var(--slate)]">Last updated: December 2026</p>

        <div className="card p-7 bg-white space-y-5 text-sm leading-relaxed text-[var(--slate)]">
          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">1. Who runs Marlowe &amp; Rose</h2>
            <p>
              Marlowe &amp; Rose is an independent software product built and operated by <strong className="text-[var(--ink)]">Karan Waman</strong>, based in India, serving independent salons in the UK and internationally. For any privacy questions or deletion requests, email{' '}
              <a href="mailto:marloweandrose@gmail.com" className="text-[var(--rosewood-deep)] underline">
                marloweandrose@gmail.com
              </a>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">2. What data we collect</h2>
            <p>
              When you request a free Leak Report, we collect your name, salon name, email address, booking software name, and chair count so we can send export instructions and deliver your report.
            </p>
            <p>
              When you email us a 90-day booking export, we ask you to <strong className="text-[var(--ink)]">delete client name, phone, and email columns first</strong> so only anonymous booking dates, service types, prices, and anonymous client IDs are shared.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">3. How long we keep your export file</h2>
            <p>
              Your CSV export file is used strictly to generate your Leak Report and is <strong className="text-[var(--ink)]">permanently deleted within 7 days</strong> of delivering your report—or immediately upon request. We never sell, share, or use your salon&apos;s data to train public AI models.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">4. Cookies &amp; Analytics</h2>
            <p>
              We use lightweight, cookie-free page and form conversion counts to see whether visitors understand the page. We do not use advertising trackers or third-party ad cookies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg text-[var(--ink)]">5. Your rights</h2>
            <p>
              You can request access to, correction of, or immediate deletion of your contact details or uploaded data at any time by emailing{' '}
              <a href="mailto:marloweandrose@gmail.com" className="text-[var(--rosewood-deep)] underline">
                marloweandrose@gmail.com
              </a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
