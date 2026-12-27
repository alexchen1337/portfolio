import { Newsreader } from 'next/font/google';
import FrierenCompanion from '../../components/FrierenCompanion';
import { Exp, Misc, Projects } from '../Sections';
import Socials from '../Socials';
import s from './late.module.css';

const newsreader = Newsreader({ subsets: ['latin'] });

export default function LatePage() {
  return (
    <div className={`${newsreader.className} ${s.page}`}>
      <div className={s.column}>
        <div className={s.top}><h1>alex chen</h1><FrierenCompanion /></div>
        <Exp />
        <Projects />
        <Misc />
        <Socials />
      </div>
    </div>
  );
}
