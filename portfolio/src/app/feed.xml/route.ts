import { SITE_NAME, SITE_URL } from '@/lib/site';
import { getExcerpt, getListedWritings, getWritingBySlug } from '@/lib/writings';

export const dynamic = 'force-static';

function escapeXml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function GET() {
  const items = getListedWritings().map(({ slug, title, date }) => {
    const url = `${SITE_URL}/writings/${slug}`;
    const excerpt = getExcerpt(getWritingBySlug(slug)?.content ?? '');
    return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(date).toUTCString()}</pubDate>
      <description>${escapeXml(excerpt)}</description>
    </item>`;
  }).join('\n');

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}/writings</link>
    <description>writings by ${SITE_NAME}</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(feed, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
