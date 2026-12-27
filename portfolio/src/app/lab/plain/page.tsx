import { Geist } from 'next/font/google';
import FrierenCompanion from '../../components/FrierenCompanion';
import { Exp, Misc, Projects } from '../Sections';
import Socials from '../Socials';
import s from './plain.module.css';

const geist = Geist({ subsets: ['latin'] });

export default function PlainPage() {
  return (
    <div className={`${geist.className} ${s.page}`}>
      <h1>alex chen</h1>
      <Exp />
      <Projects />
      <Misc />
      <Socials />
      <FrierenCompanion />
    </div>
  );
}
