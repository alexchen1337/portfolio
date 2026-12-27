'use client';

import { useRef, type ReactNode } from 'react';
import NotePhoto, { type Photo } from './NotePhoto';

export type Note = { lead: string; points: string[]; photo?: Photo };

type HoverNoteProps = {
  id: string;
  href: string;
  note: Note;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

/** Shows a note for the row inside it: beside the list on wide screens, unfolded under the row otherwise. */
export default function HoverNote({ id, href, note, open, onOpenChange, children }: HoverNoteProps) {
  const isTouch = useRef(false);

  return (
    <div
      className="hover-note"
      data-open={open || undefined}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') onOpenChange(true); }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') onOpenChange(false); }}
      onFocus={(event) => { if (event.target.matches(':focus-visible')) onOpenChange(true); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onOpenChange(false); }}
      onKeyDown={(event) => { if (event.key === 'Escape') onOpenChange(false); }}
    >
      {/* Touch has no hover, so a tap opens the note and the note carries the link. */}
      <div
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
        <div className="hover-note__body">
          <p>{note.lead}</p>
          <ul>
            {note.points.map((point) => <li key={point}>{point}</li>)}
          </ul>
          {note.photo && <NotePhoto photo={note.photo} />}
          <a href={href} target="_blank" rel="noopener noreferrer" className="hover-note__visit">visit site ↗</a>
        </div>
      </div>
    </div>
  );
}
