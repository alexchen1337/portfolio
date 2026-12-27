import FrierenCompanion from '../../components/FrierenCompanion';
import HalftoneName from '../../components/HalftoneName';
import { Exp, Misc, Projects } from '../Sections';
import Socials from '../Socials';
import s from './tide.module.css';

export default function TidePage() {
  return (
    <div className={`tide ${s.page}`}>
      <div className={s.column}>
        <div className={s.top}><HalftoneName variant="header" /><Socials /></div>
        <Exp label="// exp" />
        <Projects label="// projects" />
        <Misc label="// misc" />
      </div>
      <FrierenCompanion />
    </div>
  );
}
