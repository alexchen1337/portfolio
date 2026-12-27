'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createDitherRenderer } from '@/lib/dither-renderer';
import { BACKGROUNDS, MAX_PULSES, type BackgroundId } from '@/lib/dither-scenes';

const STILL_TIME = 14;
const PULSE_LIFETIME = 3.5;

export default function DitherBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(STILL_TIME);
  const hiddenRef = useRef(false);
  const wakeRef = useRef<() => void>(undefined);
  const [background, setBackground] = useState<BackgroundId | null>(null);
  const isWritingPost = /^\/writings\/.+/.test(usePathname());

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('bg');
    setBackground(BACKGROUNDS.find(({ id }) => id === requested)?.id ?? BACKGROUNDS[0].id);
  }, []);

  const pick = (id: BackgroundId) => {
    const url = new URL(window.location.href);
    url.searchParams.set('bg', id);
    window.history.replaceState(window.history.state, '', url);
    setBackground(id);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const choice = BACKGROUNDS[Number(event.key) - 1];
      if (choice) pick(choice.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Posts clear the background for reading; it dithers away, then stops drawing.
  useEffect(() => {
    hiddenRef.current = isWritingPost;
    wakeRef.current?.();
  }, [isWritingPost]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = document.querySelector<HTMLElement>('.container');
    const gl = canvas?.getContext('webgl2', { antialias: false, depth: false });
    if (!canvas || !container || !gl || !background) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const darkMode = window.matchMedia('(prefers-color-scheme: dark)');
    const build = () => createDitherRenderer(gl, background, getComputedStyle(document.body).getPropertyValue('--halftone-ink').trim());
    let renderer = build();
    let width = 0;
    let height = 0;
    let band = 0;
    let column = 0;
    let reveal = 0;
    let frameId = 0;
    let lastTick = 0;
    let pulses: Array<{ x: number; y: number; born: number }> = [];
    const pointer = { x: 0, y: 0, strength: 0, active: false };

    const draw = () => renderer?.draw({ width, height, band, column, time: timeRef.current, reveal, pointer, pulses });

    const animate = (timestamp: number) => {
      const delta = Math.min(Math.max(0, timestamp - lastTick), 80) / 1000;
      lastTick = timestamp;
      timeRef.current += delta;
      pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * (1 - Math.exp(-3.5 * delta));
      pulses = pulses.filter(({ born }) => timeRef.current - born < PULSE_LIFETIME);
      reveal = Math.min(1, Math.max(0, reveal + (hiddenRef.current ? -delta / 0.5 : delta / 1.1)));
      draw();
      if (reveal > 0 || !hiddenRef.current) frameId = window.requestAnimationFrame(animate);
    };

    const sync = () => {
      window.cancelAnimationFrame(frameId);
      if (reducedMotion.matches) {
        reveal = hiddenRef.current ? 0 : 1;
        pointer.strength = 0;
        pulses = [];
        draw();
      } else if (!document.hidden) {
        lastTick = performance.now();
        frameId = window.requestAnimationFrame(animate);
      }
    };
    wakeRef.current = sync;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      band = parseFloat(getComputedStyle(document.body).paddingBottom);
      if (hiddenRef.current || band > height) band = Math.min(height, Math.max(120, window.innerHeight * 0.22));
      column = container.offsetWidth / 2;
      const nextWidth = Math.round(width * ratio);
      const nextHeight = Math.round(height * ratio);
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
      draw();
    };

    const place = (event: MouseEvent) => {
      const bounds = canvas.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      Object.assign(pointer, place(event));
      pointer.active = true;
    };
    const leave = () => { pointer.active = false; };
    const press = (event: MouseEvent) => {
      if (reducedMotion.matches || (event.target as Element).closest('a, button, dialog')) return;
      pulses = [...pulses.slice(1 - MAX_PULSES), { ...place(event), born: timeRef.current }];
    };
    const rebuild = () => {
      renderer?.dispose();
      renderer = build();
      draw();
    };
    const loseContext = (event: Event) => event.preventDefault();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resizeObserver.observe(container);
    window.addEventListener('pointermove', move);
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('click', press);
    canvas.addEventListener('webglcontextlost', loseContext);
    canvas.addEventListener('webglcontextrestored', rebuild);
    darkMode.addEventListener('change', rebuild);
    reducedMotion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    resize();
    sync();

    return () => {
      window.cancelAnimationFrame(frameId);
      wakeRef.current = undefined;
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('click', press);
      canvas.removeEventListener('webglcontextlost', loseContext);
      canvas.removeEventListener('webglcontextrestored', rebuild);
      darkMode.removeEventListener('change', rebuild);
      reducedMotion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      renderer?.dispose();
    };
  }, [background]);

  return (
    <>
      <canvas ref={canvasRef} className="dither-background" aria-hidden="true" />
      <div className="dither-picker" role="group" aria-label="Background">
        {BACKGROUNDS.map(({ id }, index) => (
          <button key={id} type="button" aria-pressed={background === id} onClick={() => pick(id)}>
            <span aria-hidden="true">{index + 1}</span> {id.replace('-', ' ')}
          </button>
        ))}
      </div>
    </>
  );
}
