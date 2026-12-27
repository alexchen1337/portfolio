'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const VARIANTS = ['type', 'blocks', 'orbit', 'timeline'];

export default function Switcher() {
  const pathname = usePathname();
  return (
    <nav className="lab-switcher" aria-label="Design variations">
      {VARIANTS.map((variant, index) => (
        <Link key={variant} href={`/lab/${variant}`} aria-current={pathname === `/lab/${variant}` ? 'page' : undefined}>
          {index + 1} {variant}
        </Link>
      ))}
    </nav>
  );
}
