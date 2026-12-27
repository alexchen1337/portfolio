import { ImageResponse } from 'next/og';
import { readFile } from 'fs/promises';
import path from 'path';

export const CARD_SIZE = { width: 1200, height: 630 };

const PAPER = '#FAF7F0';
const TITLE_SPACING = 5;

function svgUri(width: number, height: number, body: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// Paper with a grid of holes: laid over solid text, only halftone dots show.
function screen(width: number, height: number) {
  const s = TITLE_SPACING;
  const r = s * 0.53;
  const hole = `M0 0H${s}V${s}H0ZM${s / 2 - r} ${s / 2}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  return svgUri(width, height,
    `<defs><pattern id="p" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><path fill="${PAPER}" fill-rule="evenodd" d="${hole}"/></pattern></defs><rect width="100%" height="100%" fill="url(#p)"/>`);
}

export async function socialCard(title: string, subtitle: string) {
  const [font, frieren, lava] = await Promise.all([
    readFile(path.join(process.cwd(), 'src/assets/fonts/JetBrainsMono-Bold.ttf')),
    readFile(path.join(process.cwd(), 'public/frieren-frames.png'), 'base64'),
    // A still of LavaBackground, squashed under the title.
    readFile(path.join(process.cwd(), 'src/assets/lava-card.png'), 'base64'),
  ]);
  const titleWidth = 780;
  const titleHeight = 300;

  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: PAPER, fontFamily: 'JetBrains Mono' }}>
      <img src={`data:image/png;base64,${lava}`} {...CARD_SIZE} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ position: 'absolute', left: 80, top: 70, width: titleWidth, height: titleHeight, display: 'flex', alignItems: 'center', fontSize: title.length > 32 ? 58 : 80, lineHeight: 1.2, letterSpacing: '-0.03em', color: '#111111' }}>
        {title}
      </div>
      <img src={screen(titleWidth, titleHeight)} width={titleWidth} height={titleHeight} style={{ position: 'absolute', left: 80, top: 70 }} />
      <div style={{ position: 'absolute', left: 80, top: 385, display: 'flex', fontSize: 28, color: '#666666' }}>{subtitle}</div>
      <div style={{ position: 'absolute', right: 80, top: 130, width: 200, height: 179, display: 'flex', overflow: 'hidden' }}>
        <img src={`data:image/png;base64,${frieren}`} width={1200} height={179} />
      </div>
    </div>,
    { ...CARD_SIZE, fonts: [{ name: 'JetBrains Mono', data: font, weight: 700 }] },
  );
}
