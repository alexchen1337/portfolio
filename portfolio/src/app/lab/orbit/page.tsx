import { Alegreya_Sans, Grenze_Gotisch } from 'next/font/google';
import Orbit from './Orbit';

const display = Grenze_Gotisch({ subsets: ['latin'], variable: '--display' });
const text = Alegreya_Sans({ weight: ['400', '500', '700'], subsets: ['latin'], variable: '--text' });

export default function OrbitPage() {
  return <div className={`${display.variable} ${text.variable}`}><Orbit /></div>;
}
