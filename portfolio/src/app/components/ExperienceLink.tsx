import DateSwap from './DateSwap';
import type { Note } from './HoverNote';

export type Experience = { href: string; logo: string; role: string; company: string; date: string; aside: string; note?: Note };

export default function ExperienceLink({ experience: exp, noteId }: { experience: Experience; noteId?: string }) {
  return (
  <a href={exp.href} target="_blank" rel="noopener noreferrer"
    className="home-experience-row home-experience-row--link"
    data-lava-logo={exp.logo}
    aria-describedby={noteId}
    aria-label={`${exp.role} at ${exp.company}, ${exp.date}, ${exp.aside}`}>
    <span className="home-experience-row__left">
      <span className="home-experience-row__affiliation">
        <span className="home-experience-row__role">{exp.role}</span>
        <span className="home-experience-row__company">
          <span>{exp.company}</span>
          <span className="affiliation-logo-wrap" aria-hidden="true"><img src={exp.logo} alt="" className="affiliation-logo" /></span>
        </span>
      </span>
    </span>
    <span className="list-meta home-experience-row__date"><DateSwap date={exp.date} aside={exp.aside} /></span>
  </a>
  );
}
