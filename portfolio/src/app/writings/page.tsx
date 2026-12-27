import type { Metadata } from "next";
import Link from "next/link";
import { FEED_TYPES } from "@/lib/site";
import { getListedWritings } from "@/lib/writings";

export const metadata: Metadata = {
  title: "writings",
  description: "Essays by Alex Chen on startups, software engineering, college, luck, and competitive gaming.",
  alternates: { canonical: "/writings", types: FEED_TYPES },
};

export default function WritingsPage() {
  const writings = getListedWritings();

  return (
    <div className="copy-body writings-index">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0px' }}>
        {writings.length === 0 ? (
          <p style={{ color: "var(--dim)" }}>no writings yet.</p>
        ) : (
          writings.map((writing) => (
            <Link
              key={writing.slug}
              href={`/writings/${writing.slug}`}
              className="writing-row writing-row--list"
              style={{
                paddingTop: "12px",
                paddingBottom: "12px",
              }}
            >
              <span>{writing.title}</span>
              <span className="list-meta" style={{ color: "var(--dim)", flexShrink: 0, marginLeft: "16px" }}>
                {new Date(writing.date).toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                }).toLowerCase()}
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
