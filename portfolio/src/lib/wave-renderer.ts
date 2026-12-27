import { createProgram, DOT_FRAGMENT, DOT_VERTEX, parseHex, setDotViewport } from './halftone-gl';

export const DOT_SPACING = 4;
export const DOT_SIZES = 10;
export const MAX_RIPPLES = 5;

export type WaveFrame = {
  width: number;
  height: number;
  time: number;
  pointer: { x: number; y: number; strength: number };
  ripples: Array<{ x: number; y: number; born: number }>;
};

// The horizon mirrors waterline() in boat-physics, so the boat rides the waves.
const VERTEX = `
${DOT_VERTEX}
uniform int uColumns;
uniform float uTime;
uniform vec3 uPointer;
uniform vec3 uRipples[${MAX_RIPPLES}];
uniform int uRippleCount;

void main() {
  vec2 dot = (vec2(gl_VertexID % uColumns, gl_VertexID / uColumns) + 0.5) * ${DOT_SPACING}.0;
  float horizon = uSize.y * (0.23
    + sin(dot.x * 0.008 - uTime * 0.5) * 0.075
    + sin(dot.x * 0.017 + uTime * 0.3) * 0.035);
  if (dot.y <= horizon) { hideDot(); return; }

  float depth = (dot.y - horizon) / (uSize.y - horizon);
  float drift = sin(dot.x * 0.008 + uTime * 0.35) * 1.4;
  float swell = sin(dot.x * 0.021 + dot.y * 0.052 - uTime * 0.85 + drift);
  float ripple = sin(dot.x * 0.012 - dot.y * 0.075 + uTime * 0.6);
  float shade = (swell + ripple * 0.55 + 1.55) / 3.1;
  float coverage = smoothstep(0.0, 0.18, depth) * (0.12 + depth * 0.24 + shade * shade * 0.64);
  if (coverage < 0.008) { hideDot(); return; }

  vec2 position = dot;
  if (uPointer.z > 0.005) {
    vec2 delta = dot - uPointer.xy;
    float distance = length(delta);
    float falloff = max(0.0, 1.0 - distance / 85.0);
    position += delta / max(1.0, distance) * falloff * falloff * 22.0 * uPointer.z;
  }
  for (int index = 0; index < uRippleCount; index++) {
    float age = uRipples[index].z;
    vec2 delta = dot - uRipples[index].xy;
    float distance = length(delta);
    float band = (distance - age * 150.0) / 22.0;
    float push = sin(band * 1.8) * exp(-band * band * 0.5) * 13.0 * exp(-age * 1.2);
    position += delta / max(1.0, distance) * push;
  }

  float size = min(${DOT_SIZES - 1}.0, floor(sqrt(coverage) * ${DOT_SIZES}.0));
  placeDot(position, (size + 1.0) / ${DOT_SIZES}.0 * ${DOT_SPACING}.0 * 0.46);
}
`;

export function createWaveRenderer(gl: WebGL2RenderingContext, ink: string) {
  const dots = createProgram(gl, VERTEX, DOT_FRAGMENT);
  if (!dots) return null;
  const { program, uniform } = dots;
  const rippleData = new Float32Array(MAX_RIPPLES * 3);
  gl.useProgram(program);
  gl.uniform4f(uniform('uColor'), ...parseHex(ink), 0.82);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    draw({ width, height, time, pointer, ripples }: WaveFrame) {
      const columns = Math.ceil(width / DOT_SPACING);
      const rows = Math.ceil(height / DOT_SPACING);
      ripples.forEach(({ x, y, born }, index) => rippleData.set([x, y, time - born], index * 3));
      setDotViewport(gl);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniform('uSize'), width, height);
      gl.uniform1f(uniform('uRatio'), gl.canvas.width / Math.max(1, width));
      gl.uniform1i(uniform('uColumns'), Math.max(1, columns));
      gl.uniform1f(uniform('uTime'), time);
      gl.uniform3f(uniform('uPointer'), pointer.x, pointer.y, pointer.strength);
      gl.uniform3fv(uniform('uRipples'), rippleData);
      gl.uniform1i(uniform('uRippleCount'), ripples.length);
      gl.drawArrays(gl.POINTS, 0, columns * rows);
    },
    dispose() { gl.deleteProgram(program); },
  };
}
