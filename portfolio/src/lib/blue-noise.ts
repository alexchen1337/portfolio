export const NOISE_SIZE = 64;

let cached: Uint8Array | undefined;

// Ranks every cell by repeatedly filling the emptiest spot on a wrapped tile, so
// any threshold gives evenly scattered dots with no visible grid.
export function blueNoise() {
  if (cached) return cached;
  const count = NOISE_SIZE * NOISE_SIZE;
  const reach = 7;
  const energy = new Float32Array(count);
  const ranks = new Uint8Array(count);
  let seed = 7;
  for (let index = 0; index < count; index++) {
    seed = (seed * 16807) % 2147483647;
    energy[index] = (seed / 2147483647) * 0.001;
  }
  for (let rank = 0; rank < count; rank++) {
    let emptiest = 0;
    for (let index = 1; index < count; index++) if (energy[index] < energy[emptiest]) emptiest = index;
    ranks[emptiest] = Math.floor((rank / count) * 256);
    const column = emptiest % NOISE_SIZE;
    const row = Math.floor(emptiest / NOISE_SIZE);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = (column + dx + NOISE_SIZE) % NOISE_SIZE;
        const y = (row + dy + NOISE_SIZE) % NOISE_SIZE;
        energy[y * NOISE_SIZE + x] += Math.exp(-(dx * dx + dy * dy) / 4.5);
      }
    }
    energy[emptiest] = Infinity;
  }
  cached = ranks;
  return ranks;
}
