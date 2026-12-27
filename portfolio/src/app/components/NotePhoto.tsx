'use client';

import { useEffect, useRef } from 'react';

export type Photo = { src: string; alt: string; width: number; height: number };

const DOT_SPACING = 4;

/** A photo that shows as a halftone print first; CSS then develops the colour over it. */
export default function NotePhoto({ photo }: { photo: Photo }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!image || !canvas || !context) return;

    const darkMode = window.matchMedia('(prefers-color-scheme: dark)');

    const print = () => {
      const columns = Math.floor(canvas.width / 2 / DOT_SPACING);
      const rows = Math.floor(canvas.height / 2 / DOT_SPACING);
      const sample = document.createElement('canvas');
      sample.width = columns;
      sample.height = rows;
      const sampleContext = sample.getContext('2d');
      if (!sampleContext) return;
      sampleContext.imageSmoothingQuality = 'high';
      sampleContext.drawImage(image, 0, 0, columns, rows);
      const pixels = sampleContext.getImageData(0, 0, columns, rows).data;

      context.setTransform(2, 0, 0, 2, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = getComputedStyle(canvas).getPropertyValue('--halftone-ink').trim();
      context.beginPath();
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const index = (row * columns + column) * 4;
          const light = (pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114) / 255;
          // Dark mode prints light ink on dark paper, so the bright areas get the ink.
          const radius = Math.sqrt(darkMode.matches ? light : 1 - light) * DOT_SPACING * 0.6;
          const x = (column + 0.5) * DOT_SPACING;
          const y = (row + 0.5) * DOT_SPACING;
          context.moveTo(x + radius, y);
          context.arc(x, y, radius, 0, Math.PI * 2);
        }
      }
      context.fill();
    };

    if (image.complete && image.naturalWidth) print();
    image.addEventListener('load', print);
    darkMode.addEventListener('change', print);
    return () => {
      image.removeEventListener('load', print);
      darkMode.removeEventListener('change', print);
    };
  }, [photo.src]);

  return (
    <span className="note-photo" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
      <canvas ref={canvasRef} width={640} height={Math.round((640 * photo.height) / photo.width)} aria-hidden="true" />
      <img ref={imageRef} src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} decoding="async" fetchPriority="low" />
    </span>
  );
}
