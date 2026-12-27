import { Schibsted_Grotesk } from 'next/font/google';
import Link from 'next/link';
import FrierenCompanion from '../../components/FrierenCompanion';
import { EXPERIENCES, PROJECTS } from '@/lib/portfolio';
import Socials from '../Socials';
import s from './timeline.module.css';

const grotesk = Schibsted_Grotesk({ subsets: ['latin'], variable: '--grotesk' });
const external = { target: '_blank', rel: 'noopener noreferrer' };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const COLORS: Record<string, string> = { melius: '#ff6a3d', google: '#6ba1ff', 'marci lab': '#ffa62b', nexus: '#3fd0f5', adsblox: '#ffe14a' };

const monthIndex = (label: string) => {
  const [month, year] = label.trim().split(' ');
  return Number(year) * 12 + MONTHS.indexOf(month);
};

const FIRST = monthIndex('mar 2025');
const LAST = monthIndex('dec 2026');
const COUNT = LAST - FIRST + 1;

function span(date: string) {
  const [from, to] = date.split('—');
  const start = monthIndex(from) - FIRST;
  const end = (to ? monthIndex(to) : LAST) - FIRST + 1;
  return { '--start': start / COUNT, '--size': (end - start) / COUNT } as React.CSSProperties;
}

export default function TimelinePage() {
  const rows = [
    ...PROJECTS.map((project) => ({ ...project, title: project.name, detail: project.description, ongoing: false })),
    ...EXPERIENCES.map((exp) => ({ ...exp, title: exp.company, detail: exp.role, ongoing: !exp.date.includes('—') })),
  ];

  return (
    <div className={`${grotesk.variable} ${s.page}`}>
      <header className={s.header}>
        <h1>alex chen</h1>
        <Socials />
      </header>

      <div className={s.chart} style={{ '--count': COUNT } as React.CSSProperties}>
        {rows.map((row) => (
          <a key={row.title} href={row.href} {...external} className={s.row} data-ongoing={row.ongoing || undefined}
            data-point={row.title === 'adsblox' || undefined}
            style={{ ...span(row.date), '--color': COLORS[row.title] } as React.CSSProperties}>
            <span className={s.bar}><img src={row.logo} alt="" /></span>
            <span className={s.label}><b>{row.title}</b><span>{row.detail}</span><small>{row.date}</small></span>
          </a>
        ))}
        <div className={s.frieren}><FrierenCompanion /></div>
        <div className={s.misc}>
          <Link href="/writings"><b>writing</b><span>read here ↗</span></Link>
          <a href="https://www.youtube.com/@ChiuceVAL/videos" {...external}><b>valorant</b><span>3x radiant</span><span>watch clips ↗</span></a>
        </div>
      </div>

      <div className={s.axis} aria-hidden="true">
        {Array.from({ length: COUNT }, (_, index) => {
          const month = (FIRST + index) % 12;
          return <span key={index}>{MONTHS[month]}{(index === 0 || month === 0) && <b>{Math.floor((FIRST + index) / 12)}</b>}</span>;
        })}
      </div>
    </div>
  );
}
