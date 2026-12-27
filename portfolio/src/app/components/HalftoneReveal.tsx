'use client';

import { useEffect, useState } from 'react';

// The first paint is a full page load, not a navigation, so it stays static.
let isInitialLoad = true;

export default function HalftoneReveal({ children }: { children: React.ReactNode }) {
  const [isRevealing, setIsRevealing] = useState(() => !isInitialLoad);

  useEffect(() => {
    isInitialLoad = false;
  }, []);

  return (
    <div
      className={isRevealing ? 'halftone-reveal' : undefined}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setIsRevealing(false);
      }}
    >
      {children}
    </div>
  );
}
