import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://memodams.damisile.name.ng';
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/login`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/signup`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/llms.txt`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/llms-full.txt`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];
}
