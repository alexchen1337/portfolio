import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'valorant',
  description: 'Valorant clips from Alex Chen (Chiuce), 3x Radiant and former semi-professional player.',
  alternates: { canonical: '/valorant' },
};

export default function ValorantLayout({ children }: { children: React.ReactNode }) {
  return children;
}
