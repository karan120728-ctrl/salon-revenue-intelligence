'use client';

import { useState } from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/Icon';

const SYSTEMS = ['Fresha', 'Timely', 'Phorest', 'Vagaro', 'Square', 'GlossGenius', 'Other'];

export default function LeakReportForm() {
  const [ownerName, setOwnerName] = useState('');
  const [salonName, setSalonName] = useState('');
  const [email, setEmail] = useState('');
  const [bookingSystem, setBookingSystem] = useState('Fresha');
  const [chairs, setChairs] = useState('3');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/leak-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerName,
          salonName,
          email,
          bookingSystem,
          chairs: Number(chairs),
          consent,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || 'Please check your details and try again.');
        return;
      }

      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'form_submit' }),
      }).catch(() => {});

      setSubmitted(true);
    } catch {
      setError('Something went wrong. Please email marloweandrose@gmail.com directly.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="card p-7 sm:p-10 bg-white space-y-5">
        <div className="w-11 h-11 rounded-full bg-[var(--sage-soft)] flex items-center justify-center">
          <Icon name="check" size={20} className="text-[var(--sage)]" />
        </div>
        <h3 className="font-display text-2xl sm:text-3xl text-[var(--ink)]">
          Thanks, check your email for export instructions.
        </h3>
        <p className="text-sm text-[var(--slate)] leading-relaxed">
          You can also follow these 3 quick steps right now for <strong className="text-[var(--ink)]">{salonName}</strong> ({bookingSystem}):
        </p>
        <ol className="space-y-2.5 text-sm text-[var(--ink)] list-decimal pl-5">
          <li>Export your last 90 days of appointments from <strong>{bookingSystem}</strong> (takes ~2 minutes).</li>
          <li><strong>Delete the client Name, Phone, and Email columns</strong> so no personal client details are shared.</li>
          <li>
            Email the file to{' '}
            <a href="mailto:marloweandrose@gmail.com" className="text-[var(--rosewood-deep)] font-semibold underline">
              marloweandrose@gmail.com
            </a>
            . You&apos;ll get your 1-page report within 24 hours.
          </li>
        </ol>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card p-7 sm:p-10 bg-white space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="owner-name" className="block text-xs font-semibold uppercase tracking-wide text-[var(--slate)] mb-1.5">
            Your name
          </label>
          <input
            id="owner-name"
            type="text"
            required
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="e.g. Sarah Mitchell"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
          />
        </div>
        <div>
          <label htmlFor="salon-name" className="block text-xs font-semibold uppercase tracking-wide text-[var(--slate)] mb-1.5">
            Salon name
          </label>
          <input
            id="salon-name"
            type="text"
            required
            value={salonName}
            onChange={(e) => setSalonName(e.target.value)}
            placeholder="e.g. Studio 164"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="owner-email" className="block text-xs font-semibold uppercase tracking-wide text-[var(--slate)] mb-1.5">
          Email address
        </label>
        <input
          id="owner-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@yoursalon.co.uk"
          className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="booking-system" className="block text-xs font-semibold uppercase tracking-wide text-[var(--slate)] mb-1.5">
            Booking system
          </label>
          <select
            id="booking-system"
            value={bookingSystem}
            onChange={(e) => setBookingSystem(e.target.value)}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
          >
            {SYSTEMS.map((sys) => (
              <option key={sys} value={sys}>
                {sys}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="chair-count" className="block text-xs font-semibold uppercase tracking-wide text-[var(--slate)] mb-1.5">
            Number of chairs
          </label>
          <input
            id="chair-count"
            type="number"
            min={1}
            max={200}
            required
            value={chairs}
            onChange={(e) => setChairs(e.target.value)}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
          />
        </div>
      </div>

      <label className="flex items-start gap-2.5 pt-1 text-xs text-[var(--slate)] cursor-pointer">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 rounded border-[var(--line)]"
        />
        <span>
          I agree to receive export instructions and my free Leak Report from Marlowe &amp; Rose, and have read the{' '}
          <Link href="/privacy" className="underline text-[var(--ink)]">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      {error && (
        <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full btn-primary justify-center disabled:opacity-50"
      >
        {submitting ? 'Sending instructions...' : 'Get my free Leak Report'}
      </button>
    </form>
  );
}
