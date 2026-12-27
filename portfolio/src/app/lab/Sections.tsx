import Link from 'next/link';
import { EXPERIENCES, PROJECTS } from '@/lib/portfolio';

const external = { target: '_blank', rel: 'noopener noreferrer' };

export function Exp({ label = 'exp' }: { label?: string }) {
  return (
    <section className="lab-section">
      <h2>{label}</h2>
      {EXPERIENCES.map((exp) => (
        <a key={exp.company} href={exp.href} {...external} className="lab-row">
          <span>{exp.role} <span className="lab-company"><img src={exp.logo} alt="" /> {exp.company}</span></span>
          <small>{exp.date}</small>
        </a>
      ))}
    </section>
  );
}

export function Projects({ label = 'projects' }: { label?: string }) {
  return (
    <section className="lab-section">
      <h2>{label}</h2>
      {PROJECTS.map((project) => (
        <a key={project.name} href={project.href} {...external} className="lab-row">
          <span><img src={project.logo} alt="" /> {project.name}<em>{project.description}</em></span>
          <small>{project.date}</small>
        </a>
      ))}
    </section>
  );
}

export function Misc({ label = 'misc' }: { label?: string }) {
  return (
    <section className="lab-section">
      <h2>{label}</h2>
      <Link href="/writings" className="lab-row"><span>writing</span><small>read here ↗</small></Link>
      <a href="https://www.youtube.com/@ChiuceVAL/videos" {...external} className="lab-row">
        <span>valorant (3x radiant)</span><small>watch clips ↗</small>
      </a>
    </section>
  );
}
