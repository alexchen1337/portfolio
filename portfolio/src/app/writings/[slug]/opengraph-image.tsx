import { notFound } from 'next/navigation';
import { SITE_NAME } from '@/lib/site';
import { CARD_SIZE, socialCard } from '@/lib/social-card';
import { getAllWritings, getWritingBySlug } from '@/lib/writings';

export const alt = 'Post title in halftone dots above a halftone ocean, with Frieren';
export const size = CARD_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return getAllWritings().map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const writing = getWritingBySlug(slug);
  if (!writing) notFound();

  const date = new Date(writing.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).toLowerCase();
  return socialCard(writing.title, `${SITE_NAME} · ${date}`);
}
