import { Hanken_Grotesk } from 'next/font/google';
import FrierenCompanion from '../../components/FrierenCompanion';
import { Exp, Misc, Projects } from '../Sections';
import Socials from '../Socials';
import s from './corners.module.css';

const hanken = Hanken_Grotesk({ subsets: ['latin'] });

export default function CornersPage() {
  return (
    <div className={`${hanken.className} ${s.page}`}>
      <div className={s.top}><h1>alex chen</h1><Socials /></div>
      <FrierenCompanion />
      <div className={s.bottom}>
        <Exp />
        <div className={s.right}><Projects /><Misc /></div>
      </div>
    </div>
  );
}
