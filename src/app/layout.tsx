import type { Metadata } from 'next';
import { Inter, Fraunces, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', axes: ['SOFT', 'WONK', 'opsz'] });
const ibmPlexMono = IBM_Plex_Mono({ weight: ['400', '500', '600'], subsets: ['latin'], variable: '--font-ibm-plex' });

export const metadata: Metadata = {
  metadataBase: new URL('https://marloweandrose.vercel.app'),
  title: {
    default: 'Marlowe & Rose — See What No-Shows & Empty Chairs Cost Your Salon',
    template: '%s | Marlowe & Rose',
  },
  description: 'See what no-shows, quiet regulars, and empty weekday chairs cost your salon. Get a free 1-page 90-day Leak Report from your Fresha, Timely, or Phorest export.',
  keywords: [
    'salon no-show cost',
    'salon rebooking',
    'salon client retention UK',
    'empty salon chairs',
    'salon revenue leak report',
    'hair salon analytics UK',
    'salon churn reduction',
    'independent salon software UK',
  ],
  authors: [{ name: 'Karan Waman — Marlowe & Rose', url: 'https://marloweandrose.vercel.app' }],
  creator: 'Karan Waman',
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: 'https://marloweandrose.vercel.app',
    siteName: 'Marlowe & Rose',
    title: 'Marlowe & Rose — See What No-Shows & Empty Chairs Cost Your Salon',
    description: 'Send an anonymised 90-day export and see what no-shows, quiet regulars, and empty weekday chairs cost your salon.',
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
    title: 'Marlowe & Rose — See What No-Shows & Empty Chairs Cost Your Salon',
    description: 'See what no-shows, quiet regulars, and empty weekday chairs cost your salon.',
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${fraunces.variable} ${ibmPlexMono.variable}`}>
        {/* Grain overlay */}
        <div className="grain" />
        {children}
      </body>
    </html>
  );
}
