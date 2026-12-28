import { FIELD_SIZE, type LavaLogo } from './lava-logo';
import { BARRIER_ROUNDING, MARGIN_ORBS, ORB_COUNT, type LavaWorld, type Orb } from './lava-physics';

export const MAX_PULSES = 4;

export type LavaFrame = LavaWorld & {
  orbs: Orb[];
  logo: LavaLogo;
  reveal: number;
  pulses: Array<{ x: number; y: number; born: number }>;
};

const INK_ALPHA = 0.88;
const CELL = 2;

const FULLSCREEN = `
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}
`;

// Raymarches the lava at half resolution: tone in x, surface normal in yz.
const SCENE = `
uniform vec2 uSize;
uniform float uUnit;
uniform float uTime;
uniform float uReveal;
uniform float uGlow;
uniform float uCell;
uniform float uRatio;
uniform vec4 uBarrier;
uniform vec4 uOrbs[${ORB_COUNT}];
uniform vec2 uAxes[${ORB_COUNT}];
uniform vec3 uPulses[${MAX_PULSES}];
uniform int uPulseCount;
uniform sampler2D uLogo;
uniform vec3 uLogoBox;
uniform float uMorph;
out vec4 color;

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

float blend(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float barrier(vec2 p) {
  vec2 q = abs(p - (uBarrier.xy + uBarrier.zw) * 0.5) - (uBarrier.zw - uBarrier.xy) * 0.5 + ${BARRIER_ROUNDING}.0;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${BARRIER_ROUNDING}.0;
}

// The logo's outline, inflated so its strokes are round like the orbs.
float logo(vec3 q) {
  vec2 p = (q.xy - uLogoBox.xy) / uLogoBox.z;
  vec2 inside = clamp(p, -0.98, 0.98);
  float rim = (texture(uLogo, inside * 0.5 + 0.5).r + length(p - inside)) * uLogoBox.z + 0.13;
  return length(vec2(0.5 * (rim + sqrt(rim * rim + 0.002)), q.z)) - 0.135;
}

// q is in units, with y down the page and z towards the viewer.
float shape(vec3 q) {
  float swell = sin(q.x * 1.7 + uTime * 0.2) * 0.05 + sin(q.x * 3.1 - uTime * 0.16) * 0.03;
  float field = length(vec2(uSize.y / uUnit - q.y + 0.14, q.z)) - 0.32 - swell;
  float group = 10.0;
  for (int i = 0; i < ${ORB_COUNT}; i++) {
    vec4 orb = uOrbs[i];
    if (orb.z < 0.01) continue;
    vec3 delta = q - vec3(orb.xy, 0.0);
    float along = dot(delta.xy, uAxes[i]);
    vec3 across = delta - vec3(uAxes[i] * along, 0.0);
    float body = length(vec4(across * sqrt(orb.w), along / orb.w)) - orb.z;
    if (i < ${MARGIN_ORBS} && i % 2 == 0) group = blend(group, body * min(1.0, orb.w), min(0.42, orb.z * 2.6));
    else field = blend(field, body * min(1.0, orb.w), min(0.42, orb.z * 2.6));
  }
  if (uMorph > 0.001) group = mix(group, logo(q), uMorph);
  field = blend(field, group, mix(0.42, 0.03, min(1.0, uMorph)));
  return -blend(-field, barrier(q.xy * uUnit) / uUnit, 0.16);
}

void main() {
  vec2 p = gl_FragCoord.xy * uCell / uRatio;
  p.y = uSize.y - p.y;
  p -= shock(p);
  color = vec4(0.0, 0.5, 0.5, 1.0);
  if (barrier(p) < 0.0) return;

  vec3 q = vec3(p / uUnit, 0.8);
  vec3 closest = q;
  float gap = 10.0;
  for (int i = 0; i < 44; i++) {
    float reach = shape(q);
    if (reach < gap) { gap = reach; closest = q; }
    if (reach < 0.002 || q.z < -0.4) break;
    q.z -= reach * 0.85;
  }
  if (gap > 0.06) return;

  // Misses near the silhouette keep its normal, so lines stay smooth to the edge.
  vec2 e = vec2(mix(0.004, 0.014, min(1.0, uMorph)), 0.0);
  vec3 normal = normalize(vec3(
    shape(closest + e.xyy) - shape(closest - e.xyy),
    shape(closest - e.yxy) - shape(closest + e.yxy),
    shape(closest + e.yyx) - shape(closest - e.yyx)));
  vec3 lamp = normalize(vec3(-0.55, 0.65, 0.6));
  float diffuse = max(0.0, dot(normal, lamp));
  float shine = pow(max(0.0, dot(reflect(-lamp, normal), vec3(0, 0, 1))), 18.0);
  float bounce = pow(1.0 - max(0.0, normal.z), 2.5) * 0.4;
  float light = clamp(diffuse * 0.72 + shine * 0.6 + bounce, 0.0, 1.0);
  float tone = clamp(mix(1.0 - light, light, uGlow), 0.1, 0.96) * smoothstep(0.012, 0.002, gap);
  color = vec4(tone * uReveal, normal.xy * 0.5 + 0.5, 1.0);
}
`;

// Prints the tone as parallel lines that bend with the surface and swell with the ink.
const ENGRAVING = `
uniform sampler2D uTone;
uniform float uCell;
uniform float uRatio;
uniform vec4 uColor;
out vec4 color;

void main() {
  vec4 field = texture(uTone, gl_FragCoord.xy / uCell / vec2(textureSize(uTone, 0)));
  vec2 normal = field.gb * 2.0 - 1.0;
  float across = (dot(gl_FragCoord.xy, vec2(0.342, 0.94)) + dot(normal, vec2(0.25, 1.0)) * 17.0 * uRatio) / (5.0 * uRatio);
  float line = abs(fract(across) - 0.5);
  float sharp = max(fwidth(across), 0.0001);
  float ink = sharp > 0.9 ? field.r : clamp((field.r * 0.5 - line) / sharp + 0.5, 0.0, 1.0);
  color = vec4(uColor.rgb, 1.0) * uColor.a * (field.r < 0.02 ? 0.0 : ink);
}
`;

function createProgram(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, FULLSCREEN], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(program));
    return null;
  }
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name)!;
  };
  return { program, uniform };
}

export function createLavaRenderer(gl: WebGL2RenderingContext, ink: string) {
  const scene = createProgram(gl, SCENE);
  const screen = createProgram(gl, ENGRAVING);
  if (!scene || !screen) return null;

  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(ink.slice(start, start + 2), 16) / 255);
  const orbData = new Float32Array(ORB_COUNT * 4);
  const axisData = new Float32Array(ORB_COUNT * 2);
  const pulseData = new Float32Array(MAX_PULSES * 3);
  const tone = gl.createTexture();
  const outline = gl.createTexture();
  const target = gl.createFramebuffer();
  for (const texture of [outline, tone]) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  let outlineVersion = -1;
  let columns = 0;
  let rows = 0;

  return {
    draw({ width, height, unit, barrier, time, orbs, logo, reveal, pulses }: LavaFrame) {
      const ratio = gl.canvas.width / Math.max(1, width);
      const cell = Math.max(1, Math.round(CELL * ratio));
      const nextColumns = Math.max(1, Math.ceil(gl.canvas.width / cell));
      const nextRows = Math.max(1, Math.ceil(gl.canvas.height / cell));
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      if (nextColumns !== columns || nextRows !== rows) {
        columns = nextColumns;
        rows = nextRows;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, columns, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tone, 0);
      }
      orbs.forEach((orb, index) => {
        orbData.set([orb.x / unit, orb.y / unit, orb.radius / unit, orb.squash], index * 4);
        axisData.set([orb.axisX, orb.axisY], index * 2);
      });
      pulses.forEach(({ x, y, born }, index) => pulseData.set([x, y, time - born], index * 3));

      gl.viewport(0, 0, columns, rows);
      gl.useProgram(scene.program);
      gl.uniform2f(scene.uniform('uSize'), width, height);
      gl.uniform1f(scene.uniform('uUnit'), unit);
      gl.uniform1f(scene.uniform('uTime'), time);
      gl.uniform1f(scene.uniform('uReveal'), reveal);
      gl.uniform1f(scene.uniform('uGlow'), red + green + blue > 1.5 ? 1 : 0);
      gl.uniform1f(scene.uniform('uCell'), cell);
      gl.uniform1f(scene.uniform('uRatio'), ratio);
      gl.uniform4f(scene.uniform('uBarrier'), barrier.left, barrier.top, barrier.right, barrier.bottom);
      gl.uniform4fv(scene.uniform('uOrbs'), orbData);
      gl.uniform2fv(scene.uniform('uAxes'), axisData);
      gl.uniform3fv(scene.uniform('uPulses'), pulseData);
      gl.uniform1i(scene.uniform('uPulseCount'), pulses.length);
      gl.uniform1i(scene.uniform('uLogo'), 1);
      gl.uniform3f(scene.uniform('uLogoBox'), logo.x / unit, logo.y / unit, logo.half / unit);
      gl.uniform1f(scene.uniform('uMorph'), logo.morph);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, outline);
      if (outlineVersion !== logo.version) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, FIELD_SIZE, FIELD_SIZE, 0, gl.RED, gl.FLOAT, logo.field);
        outlineVersion = logo.version;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.useProgram(screen.program);
      gl.uniform1f(screen.uniform('uCell'), cell);
      gl.uniform1f(screen.uniform('uRatio'), ratio);
      gl.uniform4f(screen.uniform('uColor'), red, green, blue, INK_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(scene.program);
      gl.deleteProgram(screen.program);
      gl.deleteTexture(tone);
      gl.deleteTexture(outline);
      gl.deleteFramebuffer(target);
    },
  };
}
