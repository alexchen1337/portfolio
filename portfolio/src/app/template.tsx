'use client';

import { usePathname } from 'next/navigation';
import HalftoneReveal from './components/HalftoneReveal';

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/') return children;

  return (
    <HalftoneReveal key={pathname}>
      {children}
    </HalftoneReveal>
  );
}
