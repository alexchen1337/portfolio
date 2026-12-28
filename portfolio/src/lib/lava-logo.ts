import { isLeftMarginOrb, type LavaWorld, type Orb } from './lava-physics';

export const FIELD_SIZE = 128;
const SOURCE_SIZE = 256;
const SMOOTHING_PASSES = 7;
const MIN_MARGIN = 220;
const FAR = 1e12;

// A logo's outline as signed distances, in half-widths of its square: negative inside.
export type LogoField = Float32Array<ArrayBuffer>;
export type LavaLogo = {
  x: number;
  y: number;
  half: number;
  // 0 is loose orbs, 1 is the finished logo.
  morph: number;
  speed: number;
  field: LogoField;
  version: number;
};

export const createLogo = (): LavaLogo =>
  ({ x: 0, y: 0, half: 1, morph: 0, speed: 0, field: new Float32Array(FIELD_SIZE ** 2), version: 0 });

// Squared distance from every pixel to the nearest one matching the target (Felzenszwalb).
function squaredDistances(solid: Uint8Array, target: number) {
  const size = SOURCE_SIZE;
  const grid = Float64Array.from(solid, (value) => (value === target ? 0 : FAR));
  const line = new Float64Array(size);
  const hull = new Int32Array(size);
  const edges = new Float64Array(size + 1);
  const pass = (offset: number, stride: number) => {
    for (let q = 0; q < size; q++) line[q] = grid[offset + q * stride];
    let last = 0;
    hull[0] = 0;
    edges[0] = -FAR;
    edges[1] = FAR;
    for (let q = 1; q < size; q++) {
      let edge = 0;
      do {
        const r = hull[last];
        edge = (line[q] - line[r] + q * q - r * r) / (2 * (q - r));
      } while (edge <= edges[last] && --last > -1);
      last++;
      hull[last] = q;
      edges[last] = edge;
      edges[last + 1] = FAR;
    }
    last = 0;
    for (let q = 0; q < size; q++) {
      while (edges[last + 1] < q) last++;
      grid[offset + q * stride] = (q - hull[last]) ** 2 + line[hull[last]];
    }
  };
  for (let x = 0; x < size; x++) pass(x, size);
  for (let y = 0; y < size; y++) pass(y * size, 1);
  return grid;
}

export async function loadLogoField(src: string): Promise<LogoField> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SOURCE_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('2D canvas unavailable');
  const scale = SOURCE_SIZE * 0.8 / Math.max(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, (SOURCE_SIZE - width) / 2, (SOURCE_SIZE - height) / 2, width, height);

  const pixels = context.getImageData(0, 0, SOURCE_SIZE, SOURCE_SIZE).data;
  const solid = Uint8Array.from({ length: SOURCE_SIZE ** 2 }, (_, index) => (pixels[index * 4 + 3] > 128 ? 1 : 0));
  const outside = squaredDistances(solid, 1);
  const inside = squaredDistances(solid, 0);
  const cell = SOURCE_SIZE / FIELD_SIZE;
  const field: LogoField = new Float32Array(FIELD_SIZE ** 2);
  for (let y = 0; y < SOURCE_SIZE; y++) {
    for (let x = 0; x < SOURCE_SIZE; x++) {
      const index = y * SOURCE_SIZE + x;
      const distance = (Math.sqrt(outside[index]) - Math.sqrt(inside[index])) / (SOURCE_SIZE / 2);
      field[Math.floor(y / cell) * FIELD_SIZE + Math.floor(x / cell)] += distance / cell ** 2;
    }
  }

  // Creases along the middle of each stroke would print as specks.
  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) {
    for (const step of [1, FIELD_SIZE]) {
      const source = field.slice();
      for (let y = 1; y < FIELD_SIZE - 1; y++) {
        for (let x = 1; x < FIELD_SIZE - 1; x++) {
          const index = y * FIELD_SIZE + x;
          field[index] = source[index] / 2 + (source[index - step] + source[index + step]) / 4;
        }
      }
    }
  }
  return field;
}

// Calls the left margin's orbs together beside a row, then melts them into its logo.
export function stepLogo(logo: LavaLogo, orbs: Orb[], world: LavaWorld, target: { field: LogoField; y: number } | null, delta: number) {
  const margin = Math.min(world.barrier.left, world.width - world.barrier.right);
  const goal = margin > MIN_MARGIN ? target : null;
  if (goal) {
    const isForming = logo.morph < 0.05;
    logo.half = Math.min(margin * 0.4, world.unit * 0.95);
    const reach = logo.half * 0.8;
    const y = Math.max(reach + 16, Math.min(goal.y, world.height - reach - world.unit * 0.5));
    logo.x = margin / 2;
    logo.y = isForming ? y : logo.y + (y - logo.y) * (1 - Math.exp(-6 * delta));

    // Easing the outline itself lets one logo flow into the next.
    const ease = isForming ? 1 : 1 - Math.exp(-10 * delta);
    let change = 0;
    for (let index = 0; index < logo.field.length; index++) {
      const step = (goal.field[index] - logo.field[index]) * ease;
      logo.field[index] += step;
      change = Math.max(change, Math.abs(step));
    }
    if (change > 1e-5) logo.version++;
  }
  world.gather = goal ? { x: logo.x, y: logo.y } : null;

  const gathering = orbs.filter((_, index) => isLeftMarginOrb(index));
  const spread = gathering.reduce((sum, orb) => sum + Math.hypot(orb.x - logo.x, orb.y - logo.y), 0) / gathering.length;
  const isFormed = goal && (logo.morph > 0.1 || spread < logo.half * 0.75);
  const time = Math.min(delta, 1 / 30);
  logo.speed += (((isFormed ? 1 : 0) - logo.morph) * 120 - logo.speed * 17) * time;
  logo.morph = Math.min(1.03, Math.max(0, logo.morph + logo.speed * time));
}
