import type { Metadata } from 'next';
import { Inter, Fraunces, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', axes: ['SOFT', 'WONK', 'opsz'] });
const ibmPlexMono = IBM_Plex_Mono({ weight: ['400', '500', '600'], subsets: ['latin'], variable: '--font-ibm-plex' });

export const metadata: Metadata = {
  metadataBase: new URL('https://marloweandrose.vercel.app'),
  alternates: {
    canonical: 'https://marloweandrose.vercel.app/',
  },
  title: {
    default: 'Marlowe & Rose — UK Salon Client Retention & Revenue Leak Tool',
    template: '%s | Marlowe & Rose',
  },
  description: 'UK salon client-retention tool for independent hair and beauty salons using Square, Vagaro, Fresha, Timely, Phorest, and GlossGenius. See what no-shows, overdue regulars, and empty chairs cost you from a simple CSV export.',
  keywords: [
    'salon no-show cost',
    'salon rebooking',
    'salon client retention UK',
    'empty salon chairs',
    'salon revenue leak report',
    'Square salon retention',
    'Vagaro Fresha Timely Phorest GlossGenius',
    'independent salon software UK',
  ],
  authors: [{ name: 'Karan Waman — Marlowe & Rose', url: 'https://marloweandrose.vercel.app' }],
  creator: 'Karan Waman',
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: 'https://marloweandrose.vercel.app',
    siteName: 'Marlowe & Rose',
    title: 'Marlowe & Rose — UK Salon Client Retention & Revenue Leak Tool',
    description: 'For UK salons on Square, Vagaro, Fresha, Timely, Phorest, and GlossGenius. Send an anonymised booking export to spot overdue regulars and revenue leaks.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Marlowe & Rose — Salon Revenue Leak Report',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Marlowe & Rose — UK Salon Client Retention & Revenue Leak Tool',
    description: 'See what no-shows, overdue regulars, and empty weekday chairs cost your UK salon.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'Marlowe & Rose',
      url: 'https://marloweandrose.vercel.app',
      email: 'marloweandrose@gmail.com',
      founder: {
        '@type': 'Person',
        name: 'Karan Waman',
      },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Marlowe & Rose',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: 'https://marloweandrose.vercel.app',
      offers: [
        {
          '@type': 'Offer',
          name: 'Free one-time Revenue Leak Check',
          price: '0',
          priceCurrency: 'GBP',
        },
        {
          '@type': 'Offer',
          name: 'Founding Rate (first 10 salons)',
          price: '39',
          priceCurrency: 'GBP',
        },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What do I send you?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Just a CSV or Excel export of your last 90 days of appointments from Fresha, Timely, Phorest, Vagaro, or Square (date, time, service, price, status, stylist, and an anonymous client ID).',
          },
        },
        {
          '@type': 'Question',
          name: "Do I need to give you my clients' names?",
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Please delete the client name, phone number, and email columns before sending the file. We match repeat visits using an anonymous client ID so you can look up the right people inside your own system.',
          },
        },
        {
          '@type': 'Question',
          name: 'What happens to my file?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'We use your export strictly to build your 1-page Leak Report, and we permanently delete the file within 7 days of sending your report—or immediately if you ask us to.',
          },
        },
        {
          '@type': 'Question',
          name: 'How fast do I get the report?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Within 24 hours of sending your anonymised export.',
          },
        },
        {
          '@type': 'Question',
          name: 'Who is behind this?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Marlowe & Rose is an independent software project built for hair and beauty salons. You can reach us directly anytime at marloweandrose@gmail.com.',
          },
        },
        {
          '@type': 'Question',
          name: 'Does this replace Fresha?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: "No. Marlowe & Rose sits alongside the booking system you already use — it's an analysis and retention layer, not a new calendar to migrate into.",
          },
        },
        {
          '@type': 'Question',
          name: 'Is my data safe?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Traffic on the site is encrypted in transit over HTTPS, you remove all personal client contact details before sending your export, and nothing is ever shared outside your salon.',
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
      </head>
      <body className={`${inter.variable} ${fraunces.variable} ${ibmPlexMono.variable}`}>
        {/* Grain overlay */}
        <div className="grain" />
        {children}
      </body>
    </html>
  );
}
