// BLOG RSS FEED (/blog/rss.xml) — lets people and apps follow new posts. Linked from every page's <head>.
import type { APIRoute } from 'astro';
import { site, posts } from '../../lib/data';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = () => {
  const items = posts.slice(0, 20).map((p) => {
    const url = new URL(p.url, site.url).href;
    return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${p.date.toUTCString()}</pubDate>
      <description>${esc(p.summary)}</description>
    </item>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(site.fullName)} Blog</title>
    <link>${new URL('/blog/', site.url).href}</link>
    <description>${esc(site.description)}</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
