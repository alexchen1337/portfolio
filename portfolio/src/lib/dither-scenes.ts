// Each background is a tone field (how much ink goes where) plus the screen that
// prints it. Tone runs once per dither cell; the screen runs once per pixel.
export const BACKGROUNDS = [
  { id: 'sunrise', cell: 2 },
  { id: 'black-hole', cell: 2 },
  { id: 'peaks', cell: 3 },
  { id: 'ink', cell: 3 },
  { id: 'engraving', cell: 2 },
  { id: 'bloom', cell: 0 },
] as const;

export type BackgroundId = (typeof BACKGROUNDS)[number]['id'];

export const MAX_PULSES = 4;

export const COMMON = `
uniform vec2 uSize;
uniform float uBand;
uniform float uColumn;
uniform float uTime;
uniform float uReveal;
uniform float uGlow;
uniform vec3 uPointer;
uniform vec3 uPulses[${MAX_PULSES}];
uniform int uPulseCount;

// Keeps the reading column empty above the strip reserved at the page bottom.
float clearing(vec2 p) {
  float side = smoothstep(uColumn - 20.0, uColumn + 190.0, abs(p.x - uSize.x * 0.5));
  float strip = smoothstep(uSize.y - uBand, uSize.y - uBand * 0.62, p.y);
  return max(side, strip);
}

vec2 shock(vec2 p) {
  vec2 push = vec2(0.0);
  for (int i = 0; i < uPulseCount; i++) {
    vec2 delta = p - uPulses[i].xy;
    float distance = length(delta);
    float ring = (distance - uPulses[i].z * 260.0) / 34.0;
    push += delta / max(1.0, distance) * exp(-ring * ring) * 30.0 * exp(-uPulses[i].z * 1.3);
  }
  return push;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float gain = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += noise(p) * gain;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    gain *= 0.5;
  }
  return sum;
}
`;

// scene() returns tone in x; engraving also returns its surface normal in yz.
export const SCENES: Record<Exclude<BackgroundId, 'bloom'>, string> = {
  sunrise: `
vec3 scene(vec2 p) {
  float radius = max(uSize.x * 1.25, 700.0);
  vec2 centre = vec2(uSize.x * 0.5, uSize.y - uBand * 0.66 + radius);
  float wander = uSize.x * (0.5 + 0.3 * sin(uTime * 0.09 - 0.7));
  float sunX = mix(wander, uPointer.x, uPointer.z * 0.85);
  float sunY = centre.y - sqrt(max(0.0, radius * radius - (sunX - centre.x) * (sunX - centre.x)));
  vec2 sun = vec2(sunX, sunY);
  float altitude = length(p - centre) - radius;
  float toSun = length(p - sun);
  float along = abs(p.x - sunX);

  if (altitude > 0.0) {
    float air = exp(-altitude / 9.0) * (0.25 + 0.75 * exp(-along / 420.0));
    float corona = exp(-toSun / (uBand * 0.4)) * 1.15;
    vec2 ray = p - sun;
    float angle = atan(ray.x, -ray.y);
    float streaks = pow(noise(vec2(angle * 9.0, uTime * 0.18)), 2.0) * exp(-toSun / 150.0) * 0.5;
    vec2 grid = floor(p / 26.0);
    vec2 star = (grid + 0.2 + 0.6 * vec2(hash(grid), hash(grid + 71.0))) * 26.0;
    float lit = step(0.86, hash(grid + 13.0)) * step(length(p - star), 1.6);
    lit *= 0.55 + 0.45 * sin(uTime * 1.4 + hash(grid + 5.0) * 40.0);
    return vec3(max(air + corona + streaks - 0.025, lit), 0.0, 0.0);
  }

  float depth = -altitude;
  vec2 ground = vec2((p.x - centre.x) / (30.0 + depth * 0.9), 260.0 / (depth + 26.0));
  float cloud = fbm(ground * vec2(0.8, 1.6) + vec2(uTime * 0.05, 0.0));
  float light = exp(-along / (uSize.x * 0.24)) * exp(-depth / (uBand * 0.36));
  float rim = exp(-depth / 5.0) * (0.35 + 0.65 * exp(-along / 380.0));
  return vec3(rim + light * smoothstep(0.25, 0.75, cloud) * 1.25, 0.0, 0.0);
}`,

  'black-hole': `
float disc(vec3 hit) {
  float r = length(hit.xz);
  if (r < 2.7 || r > 34.0) return 0.0;
  float angle = atan(hit.z, hit.x);
  float spin = uTime * 2.2 / pow(r, 0.8);
  vec2 lane = vec2(cos(angle + spin), sin(angle + spin));
  float gas = fbm(vec2(r * 1.5, 0.0) + lane * 1.7);
  float beam = 1.0 + 0.55 * hit.x / r;
  float falloff = smoothstep(2.7, 3.6, r) * pow(3.6 / max(r, 3.6), 0.72) * smoothstep(34.0, 18.0, r);
  return falloff * beam * (0.35 + 1.5 * smoothstep(0.25, 0.7, gas));
}

vec3 scene(vec2 p) {
  vec2 centre = vec2(uSize.x * 0.5, uSize.y - uBand * 0.52);
  if (abs(p.y - centre.y) > uBand * 0.62) return vec3(0.0);
  float unit = uBand * 0.088;
  vec2 screen = (p - centre) / unit;
  screen.y = -screen.y;
  float tilt = 0.13 + 0.03 * sin(uTime * 0.2);
  tilt = mix(tilt, mix(0.05, 0.34, clamp(1.0 - uPointer.y / uSize.y, 0.0, 1.0)), uPointer.z);
  float roll = 0.05 + uPointer.z * (uPointer.x / uSize.x - 0.5) * 0.16;
  screen = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * screen;

  vec3 forward = vec3(0.0, -sin(tilt), cos(tilt));
  vec3 up = vec3(0.0, cos(tilt), sin(tilt));
  vec3 position = vec3(screen.x, 0.0, 0.0) + up * screen.y - forward * 40.0;
  vec3 velocity = forward;
  vec3 spin = cross(position, velocity);
  float momentum = dot(spin, spin);
  float ink = 0.0;
  float nearest = 100.0;

  for (int i = 0; i < 150; i++) {
    float r = length(position);
    nearest = min(nearest, r);
    if (r < 1.0 || (r > 44.0 && dot(position, velocity) > 0.0)) break;
    float dt = clamp(r * 0.11, 0.05, 2.0);
    velocity -= 1.5 * momentum * position / pow(r, 5.0) * dt;
    vec3 next = position + velocity * dt;
    if (position.y * next.y < 0.0) {
      ink += disc(mix(position, next, position.y / (position.y - next.y))) * (1.0 - min(ink, 1.0) * 0.6);
    }
    position = next;
  }
  float photon = nearest > 1.0 ? exp(-abs(nearest - 1.5) * 7.0) * 0.8 : 0.0;
  return vec3(ink * 0.85 + photon, 0.0, 0.0);
}`,

  peaks: `
float ridge(float x, float seed) {
  float sum = 0.0;
  float gain = 0.55;
  for (int i = 0; i < 6; i++) {
    sum += (1.0 - abs(noise(vec2(x, seed)) * 2.0 - 1.0)) * gain;
    x = x * 2.07 + 3.1;
    gain *= 0.47;
  }
  return sum;
}

vec3 scene(vec2 p) {
  float fromCentre = abs(p.x - uSize.x * 0.5);
  float frame = smoothstep(uColumn * 0.7, uSize.x * 0.56, fromCentre);
  float room = max(0.0, uSize.y - uBand);
  float sway = (uPointer.x / uSize.x - 0.5) * uPointer.z;
  float tone = 0.0;

  float moonSize = room > 0.0 ? 54.0 : uBand * 0.17;
  vec2 moon = room > 0.0
    ? vec2(uSize.x * 0.5 + uColumn + (uSize.x * 0.5 - uColumn) * 0.5, uSize.y * 0.24)
    : vec2(uSize.x * 0.8, uBand * 0.24);
  moon.x -= sway * 10.0;
  vec2 face = (p - moon) / moonSize;
  float r = length(face);
  if (r < 1.0) {
    vec3 normal = vec3(face, sqrt(1.0 - r * r));
    float light = max(0.0, dot(normal, normalize(vec3(-0.7, -0.35, 0.62))));
    tone = 0.05 + light * (0.55 + 1.1 * fbm(face * 2.6 + 4.0));
  } else {
    tone = 0.0;
    vec2 grid = floor(p / 33.0);
    vec2 star = (grid + 0.2 + 0.6 * vec2(hash(grid), hash(grid + 71.0))) * 33.0;
    float twinkle = 0.55 + 0.45 * sin(uTime * 1.1 + hash(grid + 5.0) * 40.0);
    tone = max(tone, step(0.86, hash(grid + 13.0)) * step(length(p - star), 1.8) * twinkle);
  }

  for (int i = 0; i < 5; i++) {
    float layer = float(i);
    float near = layer / 4.0;
    float x = (p.x - uSize.x * 0.5) * mix(0.0042, 0.0017, near) + uTime * mix(0.002, 0.012, near) + sway * mix(0.03, 0.2, near) + layer * 17.0;
    float base = uBand * mix(0.66, 0.1, near) + frame * room * mix(0.3, 0.06, near);
    float rise = uBand * mix(0.42, 0.34, near) + frame * room * mix(0.26, 0.12, near);
    float height = ridge(x, layer * 9.0 + 2.0);
    float top = uSize.y - base - (height - 0.55) * rise;
    float below = p.y - top;
    if (below > 0.0) {
      float world = (p.x - uSize.x * 0.5) * mix(1.6, 0.8, near) + (uTime * mix(0.002, 0.012, near) + sway * mix(0.03, 0.2, near)) * 420.0;
      vec2 rock = vec2(world * 0.011 + layer * 9.0, below * 0.012);
      rock.x += (noise(rock * 1.7) - 0.5) * 1.1;
      float relief = fbm(rock + vec2(0.09, 0.03)) - fbm(rock);
      float lit = smoothstep(-0.035, 0.05, relief);
      float mist = exp(-below / (uBand * mix(0.2, 0.42, near) + frame * room * 0.13));
      float crest = exp(-below / 3.0) * 0.35;
      tone = clamp((lit * mix(0.6, 1.15, near) + 0.06 + crest) * mist, 0.0, 1.0);
    }
  }
  return vec3(tone, 0.0, 0.0);
}`,

  ink: `
vec3 scene(vec2 p) {
  vec2 delta = p - uPointer.xy;
  float reach = exp(-dot(delta, delta) / 26000.0) * uPointer.z;
  float turn = reach * 1.9;
  vec2 stirred = uPointer.xy + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * delta;
  vec2 q = mix(p, stirred, step(0.001, uPointer.z)) * (uSize.y > uBand ? 0.0042 : 0.011);
  float t = uTime * 0.055;
  vec2 warp = vec2(fbm(q + vec2(0.0, t * 1.4)), fbm(q + vec2(5.2, 1.3 - t)));
  vec2 fold = vec2(fbm(q + 3.2 * warp + vec2(1.7, 9.2 + t)), fbm(q + 3.2 * warp + vec2(8.3, 2.8 - t)));
  float body = fbm(q + 3.4 * fold);

  float up = (uSize.y - p.y) / max(uBand, 1.0);
  float room = max(0.0, uSize.y - uBand);
  float edge = min(p.x, uSize.x - p.x) / max(1.0, uSize.x * 0.5 - uColumn);
  float side = room > 0.0 ? (1.0 - smoothstep(0.0, 1.05, edge)) * smoothstep(uSize.y * 0.02, uSize.y * 0.75, p.y) : 0.0;
  float envelope = max(1.0 - smoothstep(0.1, 1.0, up), side);
  float veins = smoothstep(0.32, 0.72, body + (fold.x - 0.5) * 0.7);
  float density = smoothstep(0.12, 1.0, envelope * (uSize.y > uBand ? 0.62 : 0.4) + veins * 0.85 - 0.42) * smoothstep(0.0, 0.25, envelope);
  return vec3(min(density, 0.8), 0.0, 0.0);
}`,

  engraving: `
float blend(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float shape(vec3 q) {
  float wide = uSize.x / uBand;
  float tall = uSize.y / uBand;
  float swell = sin(q.x * 1.7 + uTime * 0.2) * 0.05 + sin(q.x * 3.1 - uTime * 0.16) * 0.03;
  float field = length(vec2(q.y + 0.12, q.z)) - 0.32 - swell;
  for (int i = 0; i < 8; i++) {
    float n = float(i);
    float x = (fract(n * 0.618 + 0.1) - 0.5) * wide * 0.92 + sin(uTime * 0.11 + n * 2.1) * 0.25;
    float outside = tall > 1.5 ? smoothstep(uColumn / uBand + 0.1, uColumn / uBand + 0.8, abs(x)) : 0.0;
    float climb = 0.5 + 0.5 * sin(uTime * 0.16 + n * 2.4);
    float y = mix(0.1 + climb * 0.62, 0.15 + climb * (tall - 1.0) * 0.72, outside);
    float size = mix(0.13, 0.27, outside) + 0.06 * sin(n * 3.3) - outside * climb * 0.06;
    field = blend(field, length((q - vec3(x, y, 0.0)) * vec3(1.0, 0.86, 1.0)) - size, 0.6);
  }
  vec3 cursor = vec3((uPointer.x - uSize.x * 0.5) / uBand, (uSize.y - uPointer.y) / uBand, 0.1);
  if (uPointer.z > 0.01) field = blend(field, length(q - cursor) - 0.24 * uPointer.z, 0.6);
  return field;
}

vec3 scene(vec2 p) {
  vec3 q = vec3((p.x - uSize.x * 0.5) / uBand, (uSize.y - p.y) / uBand, 0.8);
  vec3 closest = q;
  float gap = 10.0;
  for (int i = 0; i < 40; i++) {
    float reach = shape(q);
    if (reach < gap) { gap = reach; closest = q; }
    if (reach < 0.002 || q.z < -0.5) break;
    q.z -= reach * 0.85;
  }
  if (gap > 0.06) return vec3(0.0, 0.5, 0.5);
  // Misses near the silhouette keep its normal, so lines stay smooth to the edge.
  vec2 e = vec2(0.004, 0.0);
  vec3 normal = normalize(vec3(
    shape(closest + e.xyy) - shape(closest - e.xyy),
    shape(closest + e.yxy) - shape(closest - e.yxy),
    shape(closest + e.yyx) - shape(closest - e.yyx)));
  vec3 lamp = normalize(vec3(-0.55, 0.65, 0.6));
  float diffuse = max(0.0, dot(normal, lamp));
  float shine = pow(max(0.0, dot(reflect(-lamp, normal), vec3(0, 0, 1))), 18.0);
  float bounce = pow(1.0 - max(0.0, normal.z), 2.5) * 0.4;
  float light = clamp(diffuse * 0.72 + shine * 0.6 + bounce, 0.0, 1.0);
  float tone = clamp(mix(1.0 - light, light, uGlow), 0.1, 0.96);
  return vec3(tone * smoothstep(0.012, 0.002, gap), normal.xy * 0.5 + 0.5);
}`,
};

// screen() turns tone into ink coverage for one device pixel.
const PIXEL_SCREEN = `
float tone(vec2 cell) { return texelFetch(uTone, ivec2(cell), 0).r; }
`;

export const SCREENS: Record<Exclude<BackgroundId, 'bloom'>, string> = {
  sunrise: `
${PIXEL_SCREEN}
float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(a * 0.5) * 0.25 + bayer2(a); }
float screen(vec2 pixel) {
  vec2 cell = floor(pixel / uCell);
  return step(bayer8(cell) + 1.0 / 128.0, tone(cell));
}`,
  'black-hole': `
${PIXEL_SCREEN}
float screen(vec2 pixel) {
  vec2 cell = floor(pixel / uCell);
  float threshold = texelFetch(uNoise, ivec2(cell) % textureSize(uNoise, 0), 0).r;
  return step(threshold * 0.96 + 0.03, tone(cell));
}`,
  peaks: `
${PIXEL_SCREEN}
float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }
float screen(vec2 pixel) {
  vec2 cell = floor(pixel / uCell);
  return step(bayer4(cell) + 1.0 / 32.0, tone(cell));
}`,
  ink: `
float screen(vec2 pixel) {
  float pitch = 6.5 * uRatio;
  mat2 turn = mat2(0.7071, 0.7071, -0.7071, 0.7071);
  vec2 grid = turn * pixel / pitch;
  float ink = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 centre = floor(grid) + 0.5 + vec2(x, y);
    vec2 at = centre * pitch * turn;
    float radius = sqrt(texture(uTone, at / uCell / vec2(textureSize(uTone, 0))).r) * 0.74;
    if (radius < 0.07) continue;
    ink = max(ink, clamp((radius - length(grid - centre)) * pitch + 0.5, 0.0, 1.0));
  }
  return ink;
}`,
  engraving: `
float screen(vec2 pixel) {
  vec4 field = texture(uTone, pixel / uCell / vec2(textureSize(uTone, 0)));
  vec2 normal = field.gb * 2.0 - 1.0;
  float pitch = 5.0 * uRatio;
  float across = dot(pixel, vec2(0.342, 0.94)) + dot(normal, vec2(0.25, 1.0)) * 17.0 * uRatio;
  float line = abs(fract(across / pitch) - 0.5);
  float width = field.r * 0.5;
  float sharp = max(fwidth(across / pitch), 0.0001);
  if (sharp > 0.9) return field.r;
  return field.r < 0.02 ? 0.0 : clamp((width - line) / sharp + 0.5, 0.0, 1.0);
}`,
};

// Seeds sit on a sunflower spiral, so the dot grid itself is the flower.
export const BLOOM_SPACING = 6.2;
export const BLOOM_VERTEX = `
void main() {
  float n = float(gl_VertexID) + 0.5;
  float r = ${BLOOM_SPACING} * sqrt(n);
  float turn = n * 2.39996323 + uTime * 0.012;
  vec2 p = vec2(uSize.x * 0.5 + cos(turn) * r, uSize.y + 6.0 - sin(turn) * r);
  if (p.y > uSize.y + 12.0 || p.x < -12.0 || p.x > uSize.x + 12.0) { hideDot(); return; }

  float angle = turn - uTime * 0.05;
  float scale = log(r + 40.0);
  float arms = 0.5 + 0.5 * sin(angle * 13.0 + scale * 15.0 - uTime * 0.5);
  float counter = 0.5 + 0.5 * sin(angle * 8.0 - scale * 11.0 + uTime * 0.35);
  float petal = sqrt(abs(cos(angle * 11.0 + scale)));
  float edge = max(uSize.x * 0.5, uBand * 1.6) * (0.8 + 0.18 * petal + sin(uTime * 0.35) * 0.02);
  float inside = 1.0 - smoothstep(edge * 0.7, edge, r);
  float heart = 1.0 - smoothstep(uBand * 0.18, uBand * 0.36, r);
  float tone = mix(0.05 + 0.95 * arms * mix(0.25, 1.0, counter), 0.85, heart) * inside;
  tone *= clearing(p);

  vec2 delta = p - uPointer.xy;
  float near = exp(-dot(delta, delta) / 5200.0) * uPointer.z;
  tone = mix(tone, 1.0, near * inside * clearing(p));
  p += shock(p);
  float radius = sqrt(clamp(tone, 0.0, 1.0)) * ${BLOOM_SPACING} * 0.56 * uReveal;
  if (radius < 0.25) { hideDot(); return; }
  placeDot(p, radius);
}
`;
