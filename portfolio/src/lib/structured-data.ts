import { PERSON, PERSON_ID } from './person';
import { SITE_URL } from './site';
import type { Writing } from './writings';

const WEBSITE_ID = `${SITE_URL}/#website`;

export function homeGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${SITE_URL}/#profile`,
        url: SITE_URL,
        name: PERSON.name,
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': PERSON_ID },
      },
      {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: PERSON.name,
        alternateName: PERSON.handles,
        url: SITE_URL,
        description: PERSON.description,
        jobTitle: PERSON.jobTitle,
        worksFor: {
          '@type': 'Organization',
          '@id': 'https://www.melius.com/#organization',
          name: 'Melius',
          url: 'https://www.melius.com',
        },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: 'University of Tennessee, Knoxville',
          url: 'https://www.utk.edu',
        },
        homeLocation: { '@type': 'City', name: 'New York' },
        sameAs: PERSON.profiles.map(({ url }) => url),
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: SITE_URL,
        name: PERSON.name,
        alternateName: new URL(SITE_URL).host,
        inLanguage: 'en',
        publisher: { '@id': PERSON_ID },
      },
      {
        '@type': 'Organization',
        '@id': 'https://adsblox.com/#organization',
        name: 'adsblox',
        url: 'https://adsblox.com',
        founder: { '@id': PERSON_ID },
      },
    ],
  };
}

export function writingSchema(writing: Writing, description: string) {
  const url = `${SITE_URL}/writings/${writing.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: writing.title,
    description,
    url,
    mainEntityOfPage: url,
    image: `${url}/opengraph-image`,
    datePublished: writing.date,
    inLanguage: 'en',
    author: { '@type': 'Person', '@id': PERSON_ID, name: PERSON.name, url: SITE_URL },
    isPartOf: { '@id': WEBSITE_ID },
  };
}
