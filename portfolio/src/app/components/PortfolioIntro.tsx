'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { hasSeenIntro, markIntroSeen } from '@/lib/intro';
import { createIntroRenderer } from '@/lib/intro-renderer';

const NAME_DELAY = 1100;
const NAME_TRAVEL = 900;
const NAME_LAND = NAME_DELAY + NAME_TRAVEL;
const DURATION = NAME_LAND + 150;
const REVEAL_START = NAME_DELAY;
const REVEAL_DURATION = 700;
const DOT_SIZES = 12;
let hasPlayedIntro = false;

export function willPlayIntro() {
  return !hasPlayedIntro && !hasSeenIntro();
}

function smoothstep(value: number) {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

function addDot(paths: Path2D[], ink: number, x: number, y: number, spacing: number) {
  if (ink < 0.008) return;
  const size = Math.min(DOT_SIZES - 1, Math.floor(Math.sqrt(ink) * DOT_SIZES));
  const radius = ((size + 1) / DOT_SIZES) * spacing * 0.5;
  paths[size].moveTo(x + radius, y);
  paths[size].arc(x, y, radius, 0, Math.PI * 2);
}

export default function PortfolioIntro({ children }: { children: React.ReactNode }) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nameCanvasRef = useRef<HTMLCanvasElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    hasPlayedIntro = true;
    markIntroSeen();
    setIsPlaying(false);
  }, []);

  useLayoutEffect(() => {
    if (!isPlaying) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', { antialias: false, depth: false });
    const nameCanvas = nameCanvasRef.current;
    const nameContext = nameCanvas?.getContext('2d');
    if (!willPlayIntro() || reducedMotion.matches || !canvas || !gl || !nameCanvas || !nameContext) {
      finish();
      return;
    }

    const styles = getComputedStyle(document.body);
    const renderer = createIntroRenderer(gl, styles.getPropertyValue('--background').trim(), styles.getPropertyValue('--halftone-ink').trim());
    if (!renderer) {
      finish();
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const nameInk = styles.getPropertyValue('--intro-name-ink').trim();
    const waves = document.querySelector<HTMLCanvasElement>('.halftone-waves');
    const headerName = contentRef.current?.querySelector<HTMLCanvasElement>('.home-page__name-canvas');
    const font = getComputedStyle(headerName?.parentElement ?? document.body).fontFamily;
    let width = 0;
    let height = 0;
    let waveTop = 0;
    let waveHeight = 0;
    let spacing = 6;
    let sourceNameX = 0;
    let sourceNameY = 0;
    let sourceNameWidth = 0;
    let sourceNameHeight = 0;
    let pixelRatio = 1;
    let nameMotion: Animation | undefined;
    let nameOpacity: Animation | undefined;
    let nameScale = 1;
    let targetNameX = 0;
    let targetNameY = 0;
    let targetNameWidth = 0;
    let targetNameHeight = 0;
    let frameId = 0;
    let startedAt = 0;
    let cancelled = false;
    let hasStartedReveal = false;
    let hasStartedDock = false;
    let started = false;

    const prepare = () => {
      const bounds = canvas.getBoundingClientRect();
      width = Math.round(bounds.width);
      height = Math.round(bounds.height);
      if (!width || !height) return;

      const waveBounds = waves?.getBoundingClientRect();
      waveTop = waveBounds?.top ?? height;
      waveHeight = waveBounds?.height ?? 0;

      spacing = width < 600 ? 4 : 6;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);

      // Sample the name once, then render its letters entirely as halftone dots.
      const mask = document.createElement('canvas');
      mask.width = width;
      mask.height = height;
      const maskContext = mask.getContext('2d', { willReadFrequently: true });
      if (!maskContext) return;
      const fontSize = Math.min(144, width * 0.14);
      maskContext.font = `700 ${fontSize}px ${font}`;
      maskContext.textAlign = 'center';
      maskContext.textBaseline = 'middle';
      maskContext.fillStyle = '#fff';
      maskContext.fillText('alex chen', width / 2, height * 0.47, width - 40);
      sourceNameWidth = Math.ceil(maskContext.measureText('alex chen').width) + 12;
      sourceNameHeight = Math.ceil(fontSize * 1.5);
      sourceNameX = width / 2 - sourceNameWidth / 2;
      sourceNameY = height * 0.47 - sourceNameHeight / 2;
      const targetBounds = headerName?.getBoundingClientRect();
      const targetFontSize = headerName?.parentElement
        ? parseFloat(getComputedStyle(headerName.parentElement).fontSize)
        : 22;
      nameScale = targetFontSize / fontSize;
      targetNameX = targetBounds?.left ?? sourceNameX;
      targetNameY = (targetBounds?.top ?? 0) + (targetBounds?.height ?? 30) / 2;
      targetNameWidth = targetBounds?.width ?? 122;
      targetNameHeight = targetBounds?.height ?? 30;
      const pixels = maskContext.getImageData(0, 0, width, height).data;

      // Rasterize the black name once. Its travel is a compositor transform,
      // independent of the full-screen canvas work on the main thread.
      nameCanvas.width = Math.round(sourceNameWidth * pixelRatio);
      nameCanvas.height = Math.round(sourceNameHeight * pixelRatio);
      nameCanvas.style.width = `${sourceNameWidth}px`;
      nameCanvas.style.height = `${sourceNameHeight}px`;
      nameContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const namePaths = Array.from({ length: DOT_SIZES }, () => new Path2D());
      for (let y = spacing / 2; y < height; y += spacing) {
        for (let x = spacing / 2; x < width; x += spacing) {
          const letter = pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] / 255;
          if (letter > 0.01) addDot(namePaths, letter, x - sourceNameX, y - sourceNameY, spacing);
        }
      }
      nameContext.fillStyle = nameInk;
      namePaths.forEach(path => nameContext.fill(path));
      if (started) animateName(performance.now() - startedAt);
    };

    const dockName = () => {
      if (cancelled || !headerName?.width || !headerName.height) return;
      nameCanvas.style.transform = `translate3d(${targetNameX}px, ${targetNameY - targetNameHeight / 2}px, 0)`;
      nameMotion?.cancel();
      nameCanvas.style.width = `${targetNameWidth}px`;
      nameCanvas.style.height = `${targetNameHeight}px`;
      nameCanvas.width = Math.round(targetNameWidth * pixelRatio);
      nameCanvas.height = Math.round(targetNameHeight * pixelRatio);
      nameContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      nameContext.drawImage(headerName, 0, 0, targetNameWidth, targetNameHeight);
    };

    const animateName = (elapsed = 0) => {
      nameMotion?.cancel();
      nameOpacity?.cancel();
      const initial = `translate3d(${sourceNameX}px, ${sourceNameY}px, 0) scale(1)`;
      const destination = `translate3d(${targetNameX - 6 * nameScale}px, ${targetNameY - sourceNameHeight * nameScale / 2}px, 0) scale(${nameScale})`;
      nameCanvas.style.transform = initial;
      nameOpacity = nameCanvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'both' });
      nameOpacity.currentTime = elapsed;
      nameMotion = nameCanvas.animate([{ transform: initial }, { transform: destination }], {
        delay: NAME_DELAY,
        duration: NAME_TRAVEL,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'both',
      });
      nameMotion.currentTime = elapsed;
      void nameMotion.finished.then(dockName).catch(() => {});
    };

    const draw = (elapsed: number) => {
      if (!width || !height) return;
      renderer.draw({
        width,
        height,
        spacing,
        time: elapsed / 1000,
        opening: smoothstep(elapsed / 350),
        reveal: smoothstep((elapsed - REVEAL_START) / REVEAL_DURATION),
        settle: smoothstep((elapsed - (REVEAL_START - 100)) / 1000),
        waveTop,
        waveHeight,
        waves,
      });
    };

    const animate = (timestamp: number) => {
      if (cancelled) return;
      const elapsed = timestamp - startedAt;
      if (!hasStartedReveal && elapsed >= NAME_DELAY) {
        hasStartedReveal = true;
        contentRef.current?.setAttribute('data-intro-state', 'revealing');
      }
      if (!hasStartedDock && elapsed >= REVEAL_START) {
        hasStartedDock = true;
        contentRef.current?.setAttribute('data-intro-state', 'docking');
      }
      if (elapsed >= DURATION) {
        draw(DURATION);
        finish();
        return;
      }
      draw(elapsed);
      frameId = window.requestAnimationFrame(animate);
    };

    const skipOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish();
    };

    const skipWhenHidden = () => {
      if (document.hidden) finish();
    };

    const resizeObserver = new ResizeObserver(prepare);
    resizeObserver.observe(canvas);
    canvas.addEventListener('webglcontextlost', finish);
    window.addEventListener('keydown', skipOnEscape);
    window.addEventListener('click', finish);
    reducedMotion.addEventListener('change', finish);
    document.addEventListener('visibilitychange', skipWhenHidden);

    // Use the loaded portfolio font for the dotted name, with a short fallback
    // so a slow font request never holds visitors behind the introduction.
    const fontTimeout = window.setTimeout(start, 250);
    function start() {
      if (cancelled || started) return;
      window.clearTimeout(fontTimeout);
      prepare();
      started = true;
      startedAt = performance.now();
      animateName();
      draw(0);
      setIsReady(true);
      frameId = window.requestAnimationFrame(animate);
    }
    void document.fonts.ready.then(start);

    return () => {
      cancelled = true;
      nameMotion?.cancel();
      nameOpacity?.cancel();
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(fontTimeout);
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', finish);
      window.removeEventListener('keydown', skipOnEscape);
      window.removeEventListener('click', finish);
      reducedMotion.removeEventListener('change', finish);
      document.removeEventListener('visibilitychange', skipWhenHidden);
    };
  }, [isPlaying, finish]);

  return (
    <>
      <div ref={contentRef} className="portfolio-intro-content" data-intro-state={isPlaying ? 'covered' : 'revealed'} inert={isPlaying && isReady}>
        {children}
      </div>
      {isPlaying && (
        <div className={`portfolio-intro${isReady ? '' : ' portfolio-intro--pending'}`}>
          <canvas ref={canvasRef} className="portfolio-intro__canvas" aria-hidden="true" />
          <canvas ref={nameCanvasRef} className="portfolio-intro__name" aria-hidden="true" />
        </div>
      )}
      <noscript><style>{'.portfolio-intro { display: none; } body:has(.portfolio-intro) .paper-boat { visibility: visible; }'}</style></noscript>
    </>
  );
}
