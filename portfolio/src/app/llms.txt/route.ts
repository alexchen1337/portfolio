import { PERSON } from '@/lib/person';
import { SITE_URL } from '@/lib/site';
import { getExcerpt, getListedWritings, getWritingBySlug } from '@/lib/writings';

export const dynamic = 'force-static';

export function GET() {
  const writings = getListedWritings().map(({ slug, title, date }) => {
    const excerpt = getExcerpt(getWritingBySlug(slug)?.content ?? '');
    return `- [${title}](${SITE_URL}/writings/${slug}) (${date.slice(0, 10)}): ${excerpt}`;
  });

  const body = `# ${PERSON.name}

> ${PERSON.description}

This is the personal site of the Alex Chen who works at Melius and goes by alexch3n on X. Many people share the name, including the Life Is Strange character. Facts on this page are only about this one.

## Experience

- Member of Technical Staff, [Melius](https://www.melius.com), New York: June 2026 to present
- Software Engineering Intern, [Google](https://www.google.com), New York: March 2026 to June 2026
- Researcher, [MARCI Lab](https://marci.eecs.utk.edu/index.html), University of Tennessee, Knoxville: November 2025 to February 2026
- Software Engineering Intern, [Nexus](https://www.asknexus.ai/), Knoxville: March 2025 to August 2025

## Projects

- [adsblox](https://adsblox.com): an ads library for Roblox developers, created by Alex Chen in December 2026

## Background

- Studied computer science at the University of Tennessee, Knoxville
- Reached Radiant in Valorant three times (as Chiuce) and the top 500 of the Fortnite power rankings

## Writing

${writings.join('\n')}

## Profiles

${PERSON.profiles.map(({ name, url }) => `- [${name}](${url})`).join('\n')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
