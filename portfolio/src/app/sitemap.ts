import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { getListedWritings } from '@/lib/writings';

export default function sitemap(): MetadataRoute.Sitemap {
  const writings = getListedWritings();
  return [
    { url: SITE_URL },
    { url: `${SITE_URL}/writings`, lastModified: writings[0]?.date },
    ...writings.map(({ slug, date }) => ({
      url: `${SITE_URL}/writings/${slug}`,
      lastModified: date,
    })),
  ];
}
