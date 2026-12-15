import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/sample-report', '/privacy', '/terms', '/login'],
        disallow: ['/app/', '/api/'],
      },
    ],
    sitemap: 'https://marloweandrose.vercel.app/sitemap.xml',
  };
}
