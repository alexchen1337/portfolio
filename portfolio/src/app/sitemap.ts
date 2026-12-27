import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { getListedWritings } from '@/lib/writings';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL },
    { url: `${SITE_URL}/writings` },
    ...getListedWritings().map(({ slug, date }) => ({
      url: `${SITE_URL}/writings/${slug}`,
      lastModified: date,
    })),
  ];
}
