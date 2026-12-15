'use client';

import Icon from '@/components/ui/Icon';

// Switch to true only once real salons provide verified quotes.
const SHOW_TESTIMONIALS = false;

const REAL_TESTIMONIALS: Array<{ q: string; n: string; s: string }> = [];

export default function TestimonialsSection() {
  return (
    <section className="bg-[var(--paper)] py-24">
      <div className="max-w-4xl mx-auto px-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rosewood-deep)] mb-3 text-center">
          Founder Note
        </p>
        <h2 className="font-display text-3xl sm:text-4xl mb-8 text-center">
          Honest, early-stage &amp; built directly with salon owners.
        </h2>

        <div className="card p-7 sm:p-10 bg-white">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-full bg-[var(--ink)] text-white flex items-center justify-center flex-shrink-0 font-display text-lg">
              K
            </div>
            <div>
              <p className="font-display text-xl sm:text-2xl leading-snug text-[var(--ink)]">
                &ldquo;I built this because salon owners lose money in places their booking system doesn&apos;t show them. I&apos;m offering a free one-time Leak Check, and £39/mo for the first 10 salons.&rdquo;
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-semibold text-[var(--ink)]">Karan Waman</span>
                <span className="text-[var(--slate)]">Founder, Marlowe &amp; Rose · Based in India</span>
                <a
                  href="mailto:marloweandrose@gmail.com"
                  className="text-[var(--rosewood-deep)] font-medium hover:underline"
                >
                  marloweandrose@gmail.com
                </a>
              </div>
            </div>
          </div>
        </div>

        {SHOW_TESTIMONIALS && REAL_TESTIMONIALS.length > 0 && (
          <div className="grid md:grid-cols-3 gap-6 mt-10">
            {REAL_TESTIMONIALS.map((t, i) => (
              <div key={i} className="card p-7">
                <div className="flex gap-0.5 mb-4 text-[var(--gold)]">
                  {[...Array(5)].map((_, j) => (
                    <Icon key={j} name="star" size={14} />
                  ))}
                </div>
                <p className="font-display text-lg leading-snug mb-6">&quot;{t.q}&quot;</p>
                <p className="text-sm font-semibold">{t.n}</p>
                <p className="text-xs text-[var(--slate)]">{t.s}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
