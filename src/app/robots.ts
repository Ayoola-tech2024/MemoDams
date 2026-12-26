import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const allow = ['/', '/login', '/signup', '/llms.txt', '/llms-full.txt'];
  const disallow = ['/dashboard', '/management-console', '/api/', '/share/'];
  return {
    rules: [
      { userAgent: '*', allow, disallow },
      { userAgent: 'Googlebot', allow, disallow },
      { userAgent: 'Bingbot', allow, disallow },
      { userAgent: 'OAI-SearchBot', allow, disallow },
      { userAgent: 'ChatGPT-User', allow, disallow },
      { userAgent: 'PerplexityBot', allow, disallow },
      { userAgent: 'ClaudeBot', allow, disallow },
      { userAgent: 'Applebot-Extended', allow, disallow },
    ],
    host: 'https://memodams.damisile.name.ng',
    sitemap: 'https://memodams.damisile.name.ng/sitemap.xml',
  };
}
