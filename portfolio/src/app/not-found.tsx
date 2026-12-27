import type { Metadata } from 'next';
import Link from 'next/link';
import FrierenCompanion from './components/FrierenCompanion';

export const metadata: Metadata = { title: 'page not found' };

export default function NotFound() {
  return (
    <div className="not-found">
      <FrierenCompanion />
      <h1 className="not-found__title">404</h1>
      <p className="not-found__text">frieren took a detour to look for a new spell. this page doesn&apos;t exist.</p>
      <Link href="/" className="pill-link pill-link--underline">go home</Link>
    </div>
  );
}
