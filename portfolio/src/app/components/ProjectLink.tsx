'use client';

import ElasticArrow from './ElasticArrow';
import type { Note } from './HoverNote';

export type Project = {
  href: string;
  name: string;
  description?: string;
  logo?: string;
  date: string;
  note?: Note;
};

export default function ProjectLink({ project, noteId }: { project: Project; noteId?: string }) {
  const label = project.description
    ? `${project.name} — ${project.description}, ${project.date}`
    : `${project.name}, ${project.date}`;

  return (
    <a
      href={project.href}
      target="_blank"
      rel="noopener noreferrer"
      className="home-project-row"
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
        <span className="list-meta home-project-row__date">{project.date}</span>
      </span>
      {project.description && (
        <span className="home-project-row__description">{project.description}</span>
      )}
    </a>
  );
}
