import fs from "fs";
import path from "path";
import matter from "gray-matter";

const WRITINGS_DIR = path.join(process.cwd(), "content", "writings");

export interface WritingMeta {
  slug: string;
  title: string;
  date: string;
}

export interface Writing extends WritingMeta {
  content: string;
}

function slugToTitle(slug: string): string {
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function collectWritings(options?: { listedOnly?: boolean }): WritingMeta[] {
  if (!fs.existsSync(WRITINGS_DIR)) {
    return [];
  }

  const files = fs.readdirSync(WRITINGS_DIR).filter((f) => f.endsWith(".md"));
  const writings: WritingMeta[] = [];

  for (const file of files) {
    const slug = file.replace(/\.md$/, "");
    const fullPath = path.join(WRITINGS_DIR, file);
    const fileContents = fs.readFileSync(fullPath, "utf8");
    const { data } = matter(fileContents);

    const listed = data.listed !== false;
    if (options?.listedOnly && !listed) {
      continue;
    }

    const title = (data.title as string) ?? slugToTitle(slug);
    const dateStr = data.date as string | undefined;
    let date: string;

    if (dateStr) {
      date = new Date(dateStr).toISOString();
    } else {
      const stats = fs.statSync(fullPath);
      date = stats.mtime.toISOString();
    }

    writings.push({ slug, title, date });
  }

  writings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return writings;
}

/** First plain paragraph of a post, trimmed to a link-preview length. */
export function getExcerpt(content: string): string {
  const paragraph = content.split(/\n\s*\n/).map((block) => block.trim()).find((block) => /^[^!<#*>-]/.test(block)) ?? "";
  const text = paragraph
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`]/g, "")
    .replace(/\s+/g, " ");
  if (text.length <= 160) return text;
  return `${text.slice(0, 160).replace(/\s+\S*$/, "")}…`;
}

/** The post below this one on `/writings`, looping from the oldest back to the newest. */
export function getNextWriting(slug: string): WritingMeta | undefined {
  const writings = getListedWritings();
  const next = writings[(writings.findIndex((writing) => writing.slug === slug) + 1) % writings.length];
  return next?.slug === slug ? undefined : next;
}

/** Every writing slug (for static generation and direct URLs). Unlisted posts still resolve. */
export function getAllWritings(): WritingMeta[] {
  return collectWritings();
}

/** Writings shown on `/writings` (omit `listed: false` in frontmatter). */
export function getListedWritings(): WritingMeta[] {
  return collectWritings({ listedOnly: true });
}

export function getWritingBySlug(slug: string): Writing | null {
  const fullPath = path.join(WRITINGS_DIR, `${slug}.md`);

  if (!fs.existsSync(fullPath)) {
    return null;
  }

  const fileContents = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(fileContents);

  const title = (data.title as string) ?? slugToTitle(slug);
  const dateStr = data.date as string | undefined;
  let date: string;

  if (dateStr) {
    date = new Date(dateStr).toISOString();
  } else {
    const stats = fs.statSync(fullPath);
    date = stats.mtime.toISOString();
  }

  return { slug, title, date, content };
}
