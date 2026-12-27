import type { Metadata } from 'next';
import Switcher from './Switcher';
import './lab.css';

export const metadata: Metadata = {
  title: 'alex chen',
  robots: { index: false, follow: false },
};

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lab">
      <Switcher />
      {children}
    </div>
  );
}
