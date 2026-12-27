import type { Experience } from '@/app/components/ExperienceLink';
import type { Project } from '@/app/components/ProjectLink';

export const EXPERIENCES: Experience[] = [
  { href: 'https://www.melius.com', logo: '/melius.png', role: 'member of technical staff', company: 'melius', date: 'jun 2026' },
  { href: 'https://www.google.com', logo: '/google.png', role: 'software eng intern', company: 'google', date: 'mar 2026 — jun 2026' },
  { href: 'https://marci.eecs.utk.edu/index.html', logo: '/marci.png', role: 'researcher', company: 'marci lab', date: 'nov 2025 — feb 2026' },
  { href: 'https://www.asknexus.ai/', logo: '/nexus.png', role: 'software eng intern', company: 'nexus', date: 'mar 2025 — aug 2025' },
];

export const PROJECTS: Project[] = [
  {
    href: 'https://adsblox.com',
    logo: '/adsblox.png',
    name: 'adsblox',
    description: "world's first ads library for Roblox devs",
    date: 'dec 2026',
  },
];
