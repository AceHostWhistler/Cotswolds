import type { NextApiRequest, NextApiResponse } from 'next';
import { blogPosts } from '@/utils/blogPosts';
import { SITE_URL } from '@/utils/seo';

/** Served at /sitemap.xml (see the rewrite in next.config.js). */
const PAGES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/experiences', priority: '0.9', changefreq: 'weekly' },
  { path: '/book-now', priority: '0.9', changefreq: 'daily' },
  { path: '/media', priority: '0.8', changefreq: 'monthly' },
  { path: '/blog', priority: '0.7', changefreq: 'weekly' },
  { path: '/privacy', priority: '0.3', changefreq: 'yearly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly' },
];

/** When this build was made: the last time any page changed. */
const BUILT = new Date().toISOString().split('T')[0];

function url(loc: string, lastmod: string, changefreq: string, priority: string) {
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  const urls = [
    ...PAGES.map((p) => url(`${SITE_URL}${p.path === '/' ? '' : p.path}`, BUILT, p.changefreq, p.priority)),
    ...blogPosts.map((post) => url(`${SITE_URL}/blog/${post.slug}`, post.publishedAt, 'monthly', '0.6')),
  ];
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
}
