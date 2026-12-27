import { Archivo } from 'next/font/google';
import Link from 'next/link';
import FrierenCompanion from '../../components/FrierenCompanion';
import { EXPERIENCES, PROJECTS } from '@/lib/portfolio';
import Socials from '../Socials';
import s from './type.module.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--archivo' });
const external = { target: '_blank', rel: 'noopener noreferrer' };

export default function TypePage() {
  return (
    <div className={`${archivo.variable} ${s.page}`}>
      <header className={s.header}>
        <h1>alex chen</h1>
        <Socials />
        <FrierenCompanion />
      </header>

      <section className={s.section}>
        <h2>exp</h2>
        {EXPERIENCES.map((exp) => (
          <a key={exp.company} href={exp.href} {...external} className={s.row}>
            <span className={s.big}>{exp.company}<img src={exp.logo} alt="" /></span>
            <span className={s.meta}><b>{exp.role}</b>{exp.date}</span>
          </a>
        ))}
      </section>
      <section className={s.section}>
        <h2>projects</h2>
        {PROJECTS.map((project) => (
          <a key={project.name} href={project.href} {...external} className={s.row}>
            <span className={s.big}>{project.name}<img src={project.logo} alt="" /></span>
            <span className={s.meta}><b>{project.description}</b>{project.date}</span>
          </a>
        ))}
      </section>
      <section className={s.section}>
        <h2>misc</h2>
        <Link href="/writings" className={s.row}>
          <span className={s.big}>writing</span>
          <span className={s.meta}><b>read here ↗</b></span>
        </Link>
        <a href="https://www.youtube.com/@ChiuceVAL/videos" {...external} className={s.row}>
          <span className={s.big}>valorant</span>
          <span className={s.meta}><b>watch clips ↗</b>3x radiant</span>
        </a>
      </section>
    </div>
  );
}
