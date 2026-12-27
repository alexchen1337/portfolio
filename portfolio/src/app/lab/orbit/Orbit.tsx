'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import FrierenCompanion from '../../components/FrierenCompanion';
import { EXPERIENCES, PROJECTS } from '@/lib/portfolio';
import Socials from '../Socials';
import s from './orbit.module.css';

const external = { target: '_blank', rel: 'noopener noreferrer' };
const DRIFT = 0.07;

export default function Orbit() {
  const skyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sky = skyRef.current;
    if (!sky) return;
    const items = Array.from(sky.querySelectorAll<HTMLElement>('[data-orbit]'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia('(max-width: 860px)');
    let frame = 0;
    let last = performance.now();
    let angle = Math.PI / 2;
    let speed = DRIFT;
    let resting = false;
    let drag: { x: number; angle: number; moved: boolean } | null = null;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame = requestAnimationFrame(tick);
      if (compact.matches) {
        items.forEach((item) => { item.style.transform = ''; item.style.zIndex = ''; });
        return;
      }
      const drift = resting || drag || reduced.matches ? 0 : DRIFT;
      speed += (drift - speed) * (1 - Math.exp(-dt * 4));
      if (!drag) angle += speed * dt;

      const radiusX = Math.min(sky.clientWidth * 0.39, 640);
      const radiusY = sky.clientHeight * 0.335;
      items.forEach((item, index) => {
        const theta = angle - (index / items.length) * Math.PI * 2;
        const depth = (Math.sin(theta) + 1) / 2;
        item.style.transform = `translate(-50%, -50%) translate(${Math.cos(theta) * radiusX}px, ${Math.sin(theta) * radiusY}px) scale(${0.78 + depth * 0.32})`;
        item.style.zIndex = depth > 0.5 ? '3' : '1';
      });
    };
    frame = requestAnimationFrame(tick);

    const rest = (event: Event) => { resting = Boolean((event.target as HTMLElement).closest('[data-orbit]')); };
    const release = () => { resting = false; };
    const down = (event: PointerEvent) => {
      if (event.button === 0 && !compact.matches) drag = { x: event.clientX, angle, moved: false };
    };
    const move = (event: PointerEvent) => {
      if (!drag) return;
      const distance = event.clientX - drag.x;
      if (Math.abs(distance) > 5) drag.moved = true;
      const next = drag.angle - distance * 0.004;
      if (drag.moved) { speed = Math.max(-2.5, Math.min(2.5, (next - angle) * 40)); angle = next; }
    };
    const up = () => {
      if (drag?.moved) window.addEventListener('click', (event) => event.preventDefault(), { capture: true, once: true });
      drag = null;
    };
    const noDrag = (event: Event) => event.preventDefault();

    sky.addEventListener('pointerover', rest);
    sky.addEventListener('focusin', rest);
    sky.addEventListener('focusout', release);
    sky.addEventListener('pointerleave', release);
    sky.addEventListener('pointerdown', down);
    sky.addEventListener('dragstart', noDrag);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      cancelAnimationFrame(frame);
      sky.removeEventListener('pointerover', rest);
      sky.removeEventListener('focusin', rest);
      sky.removeEventListener('focusout', release);
      sky.removeEventListener('pointerleave', release);
      sky.removeEventListener('pointerdown', down);
      sky.removeEventListener('dragstart', noDrag);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  return (
    <div ref={skyRef} className={s.sky}>
      <div className={s.ring} aria-hidden="true" />
      <div className={s.center}>
        <FrierenCompanion />
        <h1>alex chen</h1>
        <Socials />
      </div>

      {EXPERIENCES.map((exp) => (
        <a key={exp.company} data-orbit href={exp.href} {...external} className={s.item}>
          <span className={s.logo}><img src={exp.logo} alt="" /></span>
          <span className={s.label}><b>{exp.company}</b><span>{exp.role}</span><small>{exp.date}</small></span>
        </a>
      ))}
      {PROJECTS.map((project) => (
        <a key={project.name} data-orbit href={project.href} {...external} className={s.item}>
          <span className={s.logo}><img src={project.logo} alt="" /></span>
          <span className={s.label}><b>{project.name}</b><span>{project.description}</span><small>{project.date}</small></span>
        </a>
      ))}
      <Link data-orbit href="/writings" className={s.item}>
        <span className={s.label}><b>writing</b><span>read here ↗</span></span>
      </Link>
      <a data-orbit href="https://www.youtube.com/@ChiuceVAL/videos" {...external} className={s.item}>
        <span className={s.label}><b>valorant</b><span>3x radiant</span><small>watch clips ↗</small></span>
      </a>
    </div>
  );
}
