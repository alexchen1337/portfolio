import { ImageResponse } from 'next/og';
import { readFile } from 'fs/promises';
import path from 'path';

export const CARD_SIZE = { width: 1200, height: 630 };

const PAPER = '#FAF7F0';
const INK = '#53366b';
const WAVE_HEIGHT = 190;
const WAVE_SPACING = 8;
const TITLE_SPACING = 5;

function svgUri(width: number, height: number, body: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// A still of the site's footer ocean, using the same shading as HalftoneWaves.
function waves() {
  const { width } = CARD_SIZE;
  let dots = '';
  for (let x = WAVE_SPACING / 2; x < width; x += WAVE_SPACING) {
    const horizon = 34 + Math.sin(x * 0.007) * 16 + Math.sin(x * 0.017 + 1) * 7;
    for (let y = WAVE_SPACING / 2; y < WAVE_HEIGHT; y += WAVE_SPACING) {
      if (y <= horizon) continue;
      const depth = (y - horizon) / (WAVE_HEIGHT - horizon);
      const edge = Math.min(1, depth / 0.18);
      const swell = Math.sin(x * 0.011 + y * 0.04 + Math.sin(x * 0.006) * 1.4);
      const ripple = Math.sin(x * 0.008 - y * 0.05);
      const shade = Math.max(0, (swell + ripple * 0.55 + 1.55) / 3.1);
      const coverage = edge * edge * (3 - 2 * edge) * (0.12 + depth * 0.24 + shade * shade * 0.64);
      const radius = Math.sqrt(coverage) * WAVE_SPACING * 0.48;
      dots += `<circle cx="${x}" cy="${y}" r="${radius.toFixed(2)}"/>`;
    }
  }
  return svgUri(width, WAVE_HEIGHT, `<g fill="${INK}" opacity="0.82">${dots}</g>`);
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
  const [font, frieren] = await Promise.all([
    readFile(path.join(process.cwd(), 'src/assets/fonts/JetBrainsMono-Bold.ttf')),
    readFile(path.join(process.cwd(), 'public/frieren-frames.png'), 'base64'),
  ]);
  const titleWidth = 780;
  const titleHeight = 300;

  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: PAPER, fontFamily: 'JetBrains Mono' }}>
      <div style={{ position: 'absolute', left: 80, top: 70, width: titleWidth, height: titleHeight, display: 'flex', alignItems: 'center', fontSize: title.length > 32 ? 58 : 80, lineHeight: 1.2, letterSpacing: '-0.03em', color: '#111111' }}>
        {title}
      </div>
      <img src={screen(titleWidth, titleHeight)} width={titleWidth} height={titleHeight} style={{ position: 'absolute', left: 80, top: 70 }} />
      <div style={{ position: 'absolute', left: 80, top: 385, display: 'flex', fontSize: 28, color: '#666666' }}>{subtitle}</div>
      <div style={{ position: 'absolute', right: 80, top: 130, width: 200, height: 179, display: 'flex', overflow: 'hidden' }}>
        <img src={`data:image/png;base64,${frieren}`} width={1200} height={179} />
      </div>
      <img src={waves()} width={CARD_SIZE.width} height={WAVE_HEIGHT} style={{ position: 'absolute', left: 0, bottom: 0 }} />
    </div>,
    { ...CARD_SIZE, fonts: [{ name: 'JetBrains Mono', data: font, weight: 700 }] },
  );
}
