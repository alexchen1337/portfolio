import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'experience',
  description: 'Where Alex Chen has worked: Melius, Google, the MARCI Laboratory at the University of Tennessee, and Nexus.',
  alternates: { canonical: '/timeline' },
};

export default function TimelineLayout({ children }: { children: React.ReactNode }) {
  return children;
}
