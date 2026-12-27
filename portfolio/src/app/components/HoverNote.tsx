'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';

type Photo = { src: string; alt: string; width: number; height: number };
export type Note = { lead: string; points: string[]; photo?: Photo };

type HoverNoteProps = {
  id: string;
  href: string;
  note: Note;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onHover: (event: PointerEvent) => void;
  onHoverEnd: () => void;
  children: ReactNode;
};

/** Unfolds a note under the row inside it. */
export default function HoverNote({ id, href, note, open, onOpenChange, onHover, onHoverEnd, children }: HoverNoteProps) {
  const isTouch = useRef(false);

  return (
    <div
      className="hover-note"
      data-open={open || undefined}
      onFocus={(event) => { if (event.target.matches(':focus-visible')) onOpenChange(true); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onOpenChange(false); }}
      onKeyDown={(event) => { if (event.key === 'Escape') onOpenChange(false); }}
    >
      {/* Touch has no hover, so a tap opens the note and the note carries the link. */}
      <div
        onPointerMove={onHover}
        onPointerLeave={onHoverEnd}
        onPointerDown={(event) => { isTouch.current = event.pointerType !== 'mouse'; }}
        onClick={(event) => {
          if (!isTouch.current || event.detail === 0) return;
          event.preventDefault();
          onOpenChange(!open);
        }}
      >
        {children}
      </div>
      <div className="hover-note__panel" id={id}>
        <div className="hover-note__clip">
          <div className="hover-note__body">
            <p>{note.lead}</p>
            <ul>
              {note.points.map((point) => <li key={point}>{point}</li>)}
            </ul>
            {note.photo && <img {...note.photo} decoding="async" className="hover-note__photo" />}
            <a href={href} target="_blank" rel="noopener noreferrer" className="hover-note__visit">visit site ↗</a>
          </div>
        </div>
      </div>
    </div>
  );
}
