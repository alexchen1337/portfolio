'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { createOrb, measureBarrier, ORB_COUNT, restingOrb, stepOrbs, type LavaWorld } from '@/lib/lava-physics';
import { createLogo, loadLogoField, stepLogo, type LogoField } from '@/lib/lava-logo';
import { createLavaRenderer, MAX_PULSES } from '@/lib/lava-renderer';

const STILL_TIME = 14;
const PULSE_LIFETIME = 3.5;
const TEXT_GAP = 24;
const DRAG_THRESHOLD = 6;

export default function LavaBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenRef = useRef(false);
  const wakeRef = useRef<() => void>(undefined);
  const pathname = usePathname();
  const isWritingPost = /^\/writings\/.+/.test(pathname);

  // Posts clear the lava for reading; it fades away, then stops drawing.
  useEffect(() => {
    hiddenRef.current = isWritingPost;
    wakeRef.current?.();
  }, [isWritingPost, pathname]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = document.querySelector<HTMLElement>('.container');
    const gl = canvas?.getContext('webgl2', { antialias: false, depth: false });
    if (!canvas || !container || !gl) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const darkMode = window.matchMedia('(prefers-color-scheme: dark)');
    const build = () => createLavaRenderer(gl, getComputedStyle(document.body).getPropertyValue('--halftone-ink').trim());
    let renderer = build();
    const world: LavaWorld = { width: 0, height: 0, unit: 1, barrier: { left: 0, top: 0, right: 0, bottom: 0 }, time: STILL_TIME, gather: null };
    const logo = createLogo();
    const logoFields = new Map<string, LogoField | null>();
    let logoRow: HTMLElement | null = null;
    const pointer = { x: 0, y: 0, strength: 0, isActive: false, isHolding: false };
    let press: { x: number; y: number; id: number; hasMoved: boolean } | null = null;
    let pulses: Array<{ x: number; y: number; born: number }> = [];
    let reveal = 0;
    let frameId = 0;
    let lastTick = 0;

    // The text block, wherever it has scrolled to, is what the lava squashes against.
    const measure = () => {
      const column = container.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(container).paddingLeft);
      const content = [...container.querySelectorAll('header, .main-content > *')]
        .map((element) => element.getBoundingClientRect())
        .filter(({ height }) => height > 0);
      world.barrier = {
        left: column.left + padding - TEXT_GAP,
        right: column.right - padding + TEXT_GAP,
        top: Math.min(...content.map(({ top }) => top)) - TEXT_GAP,
        bottom: Math.max(...content.map(({ bottom }) => bottom)) + TEXT_GAP,
      };
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      world.width = canvas.clientWidth;
      world.height = canvas.clientHeight;
      world.unit = Math.min(200, Math.max(120, world.height * 0.22));
      canvas.width = Math.round(world.width * ratio);
      canvas.height = Math.round(world.height * ratio);
      measure();
    };
    resize();
    const orbs = Array.from({ length: ORB_COUNT }, (_, index) => {
      const { x, y, radius } = restingOrb(index, world);
      return createOrb(x, y, radius);
    });

    const draw = () => renderer?.draw({ ...world, orbs, logo, reveal, pulses });
    const drawStill = () => {
      measure();
      Object.assign(pointer, { strength: 0, isHolding: false });
      Object.assign(logo, { morph: 0, speed: 0 });
      world.gather = null;
      for (let step = 0; step < 240; step++) stepOrbs(orbs, world, pointer, 1 / 30);
      draw();
    };

    // Rows name their logo in data-lava-logo; its outline is traced the first time it's needed.
    const logoTarget = () => {
      const src = logoRow?.dataset.lavaLogo;
      if (!logoRow?.isConnected || !src || pointer.isHolding || hiddenRef.current) return null;
      if (!logoFields.has(src)) {
        logoFields.set(src, null);
        loadLogoField(src).then((field) => logoFields.set(src, field), () => {});
      }
      const field = logoFields.get(src);
      const { top, height } = logoRow.getBoundingClientRect();
      return field ? { field, y: top + height / 2 } : null;
    };

    const animate = (timestamp: number) => {
      const delta = Math.min(Math.max(0, timestamp - lastTick), 80) / 1000;
      lastTick = timestamp;
      world.time += delta;
      measure();
      pulses = pulses.filter(({ born }) => world.time - born < PULSE_LIFETIME);
      const isPulling = pointer.isActive && measureBarrier(world.barrier, pointer).distance > 0;
      pointer.strength += ((isPulling ? 1 : 0) - pointer.strength) * (1 - Math.exp(-4 * delta));
      pointer.isHolding = press?.hasMoved ?? false;
      stepLogo(logo, orbs, world, logoTarget(), delta);
      stepOrbs(orbs, world, pointer, delta);
      reveal = Math.min(1, Math.max(0, reveal + (hiddenRef.current ? -delta / 0.5 : delta / 1.1)));
      draw();
      if (reveal > 0 || !hiddenRef.current) frameId = window.requestAnimationFrame(animate);
    };
    const sync = () => {
      window.cancelAnimationFrame(frameId);
      if (reducedMotion.matches) {
        reveal = hiddenRef.current ? 0 : 1;
        press = null;
        pulses = [];
        drawStill();
      } else if (!document.hidden) {
        lastTick = performance.now();
        frameId = window.requestAnimationFrame(animate);
      }
    };
    wakeRef.current = sync;

    const isPlayable = (event: Event, point: { x: number; y: number }) =>
      !reducedMotion.matches && !hiddenRef.current
      && !(event.target as Element).closest('a, button, input, dialog')
      && measureBarrier(world.barrier, point).distance > 0;

    const down = (event: PointerEvent) => {
      const point = { x: event.clientX, y: event.clientY };
      if (!event.isPrimary || event.button !== 0 || !isPlayable(event, point)) return;
      Object.assign(pointer, point);
      press = { ...point, id: event.pointerId, hasMoved: false };
    };
    const move = (event: PointerEvent) => {
      const isDragging = press?.id === event.pointerId;
      if (event.pointerType !== 'mouse' && !isDragging) return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.isActive = true;
      if (press && isDragging && Math.hypot(pointer.x - press.x, pointer.y - press.y) > DRAG_THRESHOLD) press.hasMoved = true;
    };
    const release = (event: PointerEvent) => {
      if (press?.id !== event.pointerId) return;
      if (event.type === 'pointerup' && !press.hasMoved) pulses = [...pulses.slice(1 - MAX_PULSES), { x: press.x, y: press.y, born: world.time }];
      press = null;
      if (event.pointerType !== 'mouse') pointer.isActive = false;
    };
    const findRow = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>('[data-lava-logo]') : null);
    const hover = (event: PointerEvent) => { if (event.pointerType === 'mouse') logoRow = findRow(event.target); };
    const focus = (event: FocusEvent) => { if ((event.target as Element).matches(':focus-visible')) logoRow = findRow(event.target); };
    const blur = (event: FocusEvent) => { if (logoRow && findRow(event.target) === logoRow && !logoRow.matches(':hover')) logoRow = null; };
    const leave = () => {
      logoRow = null;
      if (!press) pointer.isActive = false;
    };
    // Dragging the lava shouldn't also select the text it passes over.
    const keepSelection = (event: MouseEvent) => { if (press) event.preventDefault(); };
    // On touch, only a finger that lands on lava grabs it; anywhere else still scrolls.
    const grab = (event: TouchEvent) => {
      const touch = event.touches[0];
      const point = { x: touch.clientX, y: touch.clientY };
      const isOnLava = point.y > world.height - world.unit * 0.3
        || orbs.some((orb) => Math.hypot(orb.x - point.x, orb.y - point.y) < orb.radius * 1.3);
      if (event.touches.length === 1 && isOnLava && isPlayable(event, point)) event.preventDefault();
    };

    const refresh = () => { if (reducedMotion.matches) drawStill(); };
    const rebuild = () => {
      renderer?.dispose();
      renderer = build();
      draw();
    };
    const loseContext = (event: Event) => event.preventDefault();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion.matches) drawStill();
      else draw();
    });

    resizeObserver.observe(canvas);
    resizeObserver.observe(container);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerover', hover);
    window.addEventListener('focusin', focus);
    window.addEventListener('focusout', blur);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('mousedown', keepSelection);
    window.addEventListener('touchstart', grab, { passive: false });
    window.addEventListener('scroll', refresh, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    canvas.addEventListener('webglcontextlost', loseContext);
    canvas.addEventListener('webglcontextrestored', rebuild);
    darkMode.addEventListener('change', rebuild);
    reducedMotion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      window.cancelAnimationFrame(frameId);
      wakeRef.current = undefined;
      resizeObserver.disconnect();
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', hover);
      window.removeEventListener('focusin', focus);
      window.removeEventListener('focusout', blur);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('mousedown', keepSelection);
      window.removeEventListener('touchstart', grab);
      window.removeEventListener('scroll', refresh);
      document.documentElement.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('webglcontextlost', loseContext);
      canvas.removeEventListener('webglcontextrestored', rebuild);
      darkMode.removeEventListener('change', rebuild);
      reducedMotion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      renderer?.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="lava-background" aria-hidden="true" />;
}
