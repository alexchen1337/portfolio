'use client';

import ElasticArrow from './ElasticArrow';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import HalftoneName from './HalftoneName';
import HalftoneReveal from './HalftoneReveal';

import FrierenCompanion from './FrierenCompanion';
import ExperienceLink, { type Experience } from './ExperienceLink';
// import HoverNote from './HoverNote';
import ProjectLink, { type Project } from './ProjectLink';

const EMAIL = 'chen.alex603@gmail.com';

const EXPERIENCES: Experience[] = [
  {
    href: 'https://www.melius.com',
    logo: '/melius.png',
    role: 'member of technical staff',
    company: 'melius',
    date: 'jun 2026 — present',
    aside: 'eng #2, product',
    // note: {
    //   lead: 'engineer #2, product',
    //   points: [
    //     'built ditto 0->1',
    //     'engineering: core product, elements, templates, Better Fonts model, third-party integrations (ChatGPT, Slack, etc)',
    //     "sometimes i help with marketing for fun (and when i'm allowed to), currently becoming a better growth engineer :)",
    //   ],
    //   photo: { src: '/previews/melius.jpg', alt: 'Alex in Times Square under a Nasdaq billboard congratulating Melius on its $25M fundraise', width: 900, height: 652 },
    // },
  },
  {
    href: 'https://www.google.com',
    logo: '/google.png',
    role: 'software eng intern',
    company: 'google',
    date: 'mar 2026 — jun 2026',
    aside: 'ai search team',
    // note: {
    //   lead: 'ai search team',
    //   points: [
    //     'improved ui/ux of transit-related queries at a scale of 100mil+ queries daily',
    //     'shipped product features to help reach parity with legacy search',
    //     'defined onboarding docs for future interns (permissions are annoying at Google)',
    //   ],
    //   photo: { src: '/previews/google.jpg', alt: 'Alex next to the Google sign at the New York office', width: 900, height: 651 },
    // },
  },
  {
    href: 'https://marci.eecs.utk.edu/index.html',
    logo: '/utk.png',
    role: 'researcher',
    company: 'marci lab (utk)',
    date: 'nov 2025 — feb 2026',
    aside: 'sponsored by DCSA',
    // note: {
    //   lead: 'ML project w/ Dr. Santos',
    //   points: [
    //     'built the entire app end to end, sponsored by the Defense Counterintelligence & Security Agency',
    //     'fine-tuned and set up self-serve GPU hosting for gemma models',
    //     'set up all infra on aws: ec2, db, storage, networking, ci/cd, frontend hosting',
    //   ],
    //   photo: { src: '/previews/marci.jpg', alt: 'Alex being tossed in the air at his University of Tennessee graduation', width: 900, height: 652 },
    // },
  },
  {
    href: 'https://www.asknexus.ai/',
    logo: '/nexus.png',
    role: 'software eng intern',
    company: 'nexus',
    date: 'mar 2025 — aug 2025',
    aside: 'product + data engineering',
    // note: {
    //   lead: 'product/data engineer for ai edtech platform',
    //   points: [
    //     'revamped and improved performance on dashboards, a core product surface',
    //     'automated customer feedback/triaging with an in-house support ticket system',
    //     'built etl pipelines, cleaned datasets, and other boring stuff to integrate with any third-party vendor',
    //   ],
    //   photo: { src: '/previews/nexus.jpg', alt: 'A Nexus sweatshirt on a desk', width: 900, height: 652 },
    // },
  },
];

const PROJECTS: Project[] = [
  {
    href: 'https://adsblox.com',
    logo: '/adsblox.png',
    name: 'adsblox',
    description: 'growth platform for Roblox devs',
    date: 'dec 2026',
    aside: 'zero to revenue in <48 hours',
    // note: {
    //   lead: 'two day side project now revenue generator',
    //   points: [
    //     'helps roblox devs track, find and generate high-ctr thumbnails',
    //     'agent-first, built to be used in ChatGPT, Claude, etc.',
    //     'useful services used: vercel, cloudflare, neon, stripe, loops, resend, gcp :)',
    //   ],
    //   photo: { src: '/previews/adsblox.jpg', alt: 'The adsblox home page', width: 900, height: 466 },
    // },
  },
];

// Hover notes are switched off for now. To bring them back, uncomment the note code in
// this file and the matching block at the end of globals.css.
// const NOTE_OPEN_DELAY_MS = 140;
// const NOTE_SWITCH_DELAY_MS = 70;
// const NOTE_CLOSE_DELAY_MS = 250;

export default function HomeClient() {
  const reduced = useReducedMotion();
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const resetCopy = useRef<number | undefined>(undefined);
  const copied = copyStatus === 'copied';
  const [handle, setHandle] = useState('');
  const showCopy = handle === EMAIL && !copied;
  const label = handle || (copyStatus !== 'idle' ? EMAIL : '');
  const socialLabel = (label: string) => ({
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType !== 'touch') setHandle(label);
    },
    onPointerLeave: () => setHandle(''),
    onFocus: (event: React.FocusEvent) => {
      if (event.currentTarget.matches(':focus-visible')) setHandle(label);
    },
    onBlur: () => setHandle(''),
  });

  useEffect(() => () => window.clearTimeout(resetCopy.current), []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      window.clearTimeout(resetCopy.current);
      setCopyStatus('copied');
      resetCopy.current = window.setTimeout(() => setCopyStatus('idle'), 1400);
    } catch {
      window.clearTimeout(resetCopy.current);
      setCopyStatus('error');
    }
  };
  // const [openNote, setOpenNote] = useState<string | null>(null);

  // const hoverTimer = useRef(0);
  // const pendingNote = useRef<string | null>(null);

  // useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  // const cancelHover = () => {
  //   window.clearTimeout(hoverTimer.current);
  //   pendingNote.current = null;
  // };

  // // Open on a short pause, so sweeping across the list doesn't open every row.
  // // Only real movement counts: a row that slides under a resting pointer stays shut.
  // const hoverNote = (id: string, event: PointerEvent) => {
  //   if (event.pointerType !== 'mouse') return;
  //   if (openNote === id || pendingNote.current === id) return;
  //   cancelHover();
  //   pendingNote.current = id;
  //   hoverTimer.current = window.setTimeout(() => {
  //     pendingNote.current = null;
  //     setOpenNote(id);
  //   }, openNote ? NOTE_SWITCH_DELAY_MS : NOTE_OPEN_DELAY_MS);
  // };

  // const leaveNotes = (event: PointerEvent) => {
  //   if (event.pointerType !== 'mouse') return;
  //   cancelHover();
  //   hoverTimer.current = window.setTimeout(() => setOpenNote(null), NOTE_CLOSE_DELAY_MS);
  // };

  // const keepNotes = (event: PointerEvent) => {
  //   if (event.pointerType === 'mouse') cancelHover();
  // };

  // const noteProps = (name: string) => {
  //   const id = `note-${name.replace(/\s+/g, '-')}`;
  //   return {
  //     id,
  //     open: openNote === id,
  //     onHover: (event: PointerEvent) => hoverNote(id, event),
  //     onHoverEnd: cancelHover,
  //     onOpenChange: (open: boolean) => setOpenNote((current) => (open ? id : current === id ? null : current)),
  //   };
  // };

  // Hover notes also need onPointerEnter={keepNotes} onPointerLeave={leaveNotes} on this div.
  return (
    <div className="home-page" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* header: name | avatar */}
      <div className="home-page__top">
        <h1 className="home-page__heading"><HalftoneName /></h1>

        <FrierenCompanion />
      </div>

      <HalftoneReveal>
        {/* exp */}
        <div className="home-section home-section--stack">
          <span className="section-label home-section__label-pad">exp</span>
          {EXPERIENCES.map((exp) => <ExperienceLink key={exp.company} experience={exp} />)}
          {/* EXPERIENCES.map((exp) => {
            const props = noteProps(exp.company);
            return (
              <HoverNote key={exp.company} {...props} href={exp.href} note={exp.note!}>
                <ExperienceLink experience={exp} noteId={props.id} />
              </HoverNote>
            );
          }) */}
        </div>

        {/* projects */}
        <div className="home-section home-section--stack">
          <span className="section-label home-section__label-pad">projects</span>
          {PROJECTS.map((project) => <ProjectLink key={project.name} project={project} />)}
          {/* PROJECTS.map((project) => {
            const props = noteProps(project.name);
            return (
              <HoverNote key={project.name} {...props} href={project.href} note={project.note!}>
                <ProjectLink project={project} noteId={props.id} />
              </HoverNote>
            );
          }) */}
        </div>

        {/* misc */}
        <div className="home-section home-section--stack">
          <span className="section-label home-section__label-pad">misc</span>
          <Link href="/writings" className="home-misc-row">
            <span>writing</span>
            <span className="home-misc-row__action">read here <ElasticArrow /></span>
          </Link>
          <a href="https://www.youtube.com/@ChiuceVAL/videos" target="_blank" rel="me noopener noreferrer" className="home-misc-row">
            <span>valorant (3x radiant)</span>
            <span className="home-misc-row__action">watch clips <ElasticArrow /></span>
          </a>
        </div>

        <nav className="home-page__socials" aria-label="Social links">
          <a href="https://x.com/alexch3n" target="_blank" rel="me noopener noreferrer" aria-label="Alex on X"
            {...socialLabel('@alexch3n')}
            className="home-social-link"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.474l8.6-9.832L0 1.154h7.594l5.243 6.932 6.064-6.933ZM17.61 20.644h2.039L6.486 3.24H4.298L17.61 20.644Z" />
            </svg>
          </a>
          <a href="https://www.linkedin.com/in/alexch7/" target="_blank" rel="me noopener noreferrer"
            {...socialLabel('in/alexch7')}
            className="home-social-link" aria-label="Alex on LinkedIn"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z" />
            </svg>
          </a>
          <a href="https://github.com/alexchen1337" target="_blank" rel="me noopener noreferrer"
            {...socialLabel('alexchen1337')}
            className="home-social-link" aria-label="Alex on GitHub"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
          </a>
          <button
            {...socialLabel(EMAIL)}
            type="button"
            aria-label="Copy email address"
            onClick={copyEmail}
            className="home-social-link"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <motion.rect x="2" y="4" width="20" height="16" rx="2" initial={false}
                animate={{ opacity: copied || showCopy ? 0 : 1, scale: copied || showCopy ? 0.7 : 1 }}
                transition={{ duration: reduced ? 0 : 0.18 }}
              />
              <motion.path initial={false}
                animate={{ d: copied ? 'M4 12 L9 17 L20 6' : 'M2 6 L12 13 L22 6', opacity: showCopy ? 0 : 1 }}
                transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.g initial={false}
                animate={{ opacity: showCopy ? 1 : 0, scale: showCopy ? 1 : 0.7 }}
                transition={{ duration: reduced ? 0 : 0.18 }}
              >
                <rect x="8" y="8" width="13" height="13" rx="2" />
                <path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1" />
              </motion.g>
            </svg>
          </button>
          <AnimatePresence>
            {label && (
              <motion.span
                className="social-handle"
                aria-hidden="true"
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -3 }}
                transition={{ duration: reduced ? 0 : 0.18, ease: 'easeOut' }}
              >
                <span key={label}>{label}</span>
                {label === EMAIL && copyStatus === 'error' && <small>select to copy manually</small>}
              </motion.span>
            )}
          </AnimatePresence>
          <span className="email-feedback" role="status">
            {copied ? 'Email address copied.' : copyStatus === 'error' ? `Copy unavailable. Select ${EMAIL} to copy manually.` : ''}
          </span>
        </nav>
      </HalftoneReveal>
    </div>
  );
}
