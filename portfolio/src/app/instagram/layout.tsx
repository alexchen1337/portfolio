import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'instagram',
  description: 'Alex Chen on Instagram.',
  alternates: { canonical: '/instagram' },
};

export default function InstagramLayout({ children }: { children: React.ReactNode }) {
  return children;
}
