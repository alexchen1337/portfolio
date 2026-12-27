import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import JsonLd from "@/app/components/JsonLd";
import { FEED_TYPES, SITE_NAME, SITE_URL } from "@/lib/site";
import { writingSchema } from "@/lib/structured-data";
import { getWritingBySlug, getAllWritings, getExcerpt, getNextWriting } from "@/lib/writings";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const writings = getAllWritings();
  return writings.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const writing = getWritingBySlug(slug);
  if (!writing) return {};

  const url = `/writings/${slug}`;
  const description = getExcerpt(writing.content);
  return {
    title: writing.title,
    description,
    alternates: { canonical: url, types: FEED_TYPES },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: writing.title,
      description,
      url,
      publishedTime: writing.date,
      authors: SITE_URL,
    },
  };
}

export default async function WritingPage({ params }: Props) {
  const { slug } = await params;
  const writing = getWritingBySlug(slug);

  if (!writing) {
    notFound();
  }

  const next = getNextWriting(slug);

  return (
    <article className="writings-article" data-writing={writing.slug}>
      <JsonLd data={writingSchema(writing, getExcerpt(writing.content))} />
      <header className="writings-article__header">
        <h1 className="writings-article__title">{writing.title}</h1>
        <time className="writings-article__date" dateTime={writing.date}>
          {new Date(writing.date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "UTC",
          }).toLowerCase()}
        </time>
      </header>

      <div className="writings-markdown">
        <ReactMarkdown rehypePlugins={[rehypeRaw]}>{writing.content}</ReactMarkdown>
      </div>

      {next && (
        <Link href={`/writings/${next.slug}`} className="next-writing">
          <span className="next-writing__label">next</span>
          <span className="next-writing__title">
            {next.title} <span className="next-writing__arrow" aria-hidden="true">{"->"}</span>
          </span>
        </Link>
      )}
    </article>
  );
}
