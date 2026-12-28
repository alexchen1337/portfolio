'use client';

import DateSwap from './DateSwap';
import ElasticArrow from './ElasticArrow';
import type { Note } from './HoverNote';

export type Project = {
  href: string;
  name: string;
  description?: string;
  logo?: string;
  /** Bolder drawing of the logo for the lava, whose lines are too thick for fine detail. */
  lavaLogo?: string;
  date: string;
  aside?: string;
  note?: Note;
};

export default function ProjectLink({ project, noteId }: { project: Project; noteId?: string }) {
  const title = project.description ? `${project.name} — ${project.description}` : project.name;
  const label = [title, project.date, project.aside].filter(Boolean).join(', ');

  return (
    <a
      href={project.href}
      target="_blank"
      rel="noopener noreferrer"
      className="home-project-row"
      data-lava-logo={project.lavaLogo ?? project.logo}
      aria-describedby={noteId}
      aria-label={label}
    >
      <span className="home-project-row__header">
        <span className="home-project-row__name">
          {project.logo && (
            <span className="home-project-row__logo-wrap" aria-hidden="true">
              <img src={project.logo} alt="" className="affiliation-logo" />
            </span>
          )}
          <span>{project.name}</span>
          <ElasticArrow />
        </span>
        <span className="list-meta home-project-row__date"><DateSwap date={project.date} aside={project.aside} /></span>
      </span>
      {project.description && (
        <span className="home-project-row__description">{project.description}</span>
      )}
    </a>
  );
}
