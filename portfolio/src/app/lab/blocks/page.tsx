import { Gabarito } from 'next/font/google';
import Link from 'next/link';
import FrierenCompanion from '../../components/FrierenCompanion';
import { EXPERIENCES, PROJECTS } from '@/lib/portfolio';
import Socials from '../Socials';
import s from './blocks.module.css';

const gabarito = Gabarito({ subsets: ['latin'], variable: '--gabarito' });
const external = { target: '_blank', rel: 'noopener noreferrer' };
const SHAPES: Record<string, string> = { melius: s.melius, google: s.google, 'marci lab': s.marci, nexus: s.nexus };

export default function BlocksPage() {
  return (
    <div className={`${gabarito.variable} ${s.page}`}>
      <h1 className={`${s.block} ${s.name}`}>alex chen</h1>
      <div className={`${s.block} ${s.frieren}`}><FrierenCompanion /></div>
      <div className={s.socials}><Socials /></div>

      {EXPERIENCES.map((exp) => (
        <a key={exp.company} href={exp.href} {...external} className={`${s.block} ${SHAPES[exp.company]}`}>
          <img src={exp.logo} alt="" />
          <span className={s.text}><b>{exp.company}</b><span>{exp.role}</span><small>{exp.date}</small></span>
        </a>
      ))}
      {PROJECTS.map((project) => (
        <a key={project.name} href={project.href} {...external} className={`${s.block} ${s.adsblox}`}>
          <img src={project.logo} alt="" />
          <span className={s.text}><b>{project.name}</b><span>{project.description}</span><small>{project.date}</small></span>
        </a>
      ))}
      <Link href="/writings" className={`${s.block} ${s.writing}`}><b>writing</b><span>read here ↗</span></Link>
      <a href="https://www.youtube.com/@ChiuceVAL/videos" {...external} className={`${s.block} ${s.valorant}`}>
        <b>valorant</b><span>3x radiant</span><span>watch clips ↗</span>
      </a>
    </div>
  );
}
