import { createProgram, DOT_FRAGMENT, DOT_VERTEX, parseHex, setDotViewport } from './halftone-gl';

const DOT_SIZES = 12;

export type IntroFrame = {
  width: number;
  height: number;
  spacing: number;
  time: number;
  opening: number;
  reveal: number;
  settle: number;
  waveTop: number;
  waveHeight: number;
  waves: HTMLCanvasElement | null;
};

const FIELD_VERTEX = `
${DOT_VERTEX}
uniform int uColumns;
uniform float uSpacing;
uniform float uTime;
uniform float uFront;
uniform float uWaveTop;
uniform float uInk;
uniform bool uPaper;

float noise(uvec2 cell) {
  uint hash = cell.x * 374761393u + cell.y * 668265263u;
  hash = (hash ^ (hash >> 13)) * 1274126177u;
  return float((hash ^ (hash >> 16)) & 65535u) / 65535.0;
}

void main() {
  ivec2 cell = ivec2(gl_VertexID % uColumns, gl_VertexID / uColumns);
  vec2 dot = (vec2(cell) + 0.5) * uSpacing;
  float cover = 1.0;
  if (dot.y < uWaveTop) {
    float tide = sin(dot.x * 0.009 - uTime * 1.2) * uSize.y * 0.045
      + sin(dot.x * 0.021 + uTime * 0.7) * uSize.y * 0.018;
    float edge = uFront - dot.y + tide + noise(uvec2(cell)) * 24.0;
    cover = 1.0 - smoothstep(0.0, uSize.y * 0.22, edge);
  }
  if (cover < 0.01) { hideDot(); return; }

  // Overlapping paper dots start opaque, then shrink to open real holes onto
  // the portfolio underneath, rather than fading a flat overlay.
  if (uPaper) {
    float size = min(${DOT_SIZES - 1}.0, floor(cover * ${DOT_SIZES}.0));
    placeDot(dot, (size + 1.0) / ${DOT_SIZES}.0 * uSpacing * 0.74);
    return;
  }

  float drift = sin(dot.x * 0.005 + uTime * 0.5) * 2.0;
  float swell = (sin(dot.x * 0.013 + dot.y * 0.018 - uTime * 1.2 + drift) + 1.0) / 2.0;
  float field = (0.025 + swell * swell * 0.2) * (0.3 + dot.y / uSize.y * 0.7);
  float ink = field * cover * uInk;
  if (ink < 0.008) { hideDot(); return; }
  float size = min(${DOT_SIZES - 1}.0, floor(sqrt(ink) * ${DOT_SIZES}.0));
  placeDot(dot, (size + 1.0) / ${DOT_SIZES}.0 * uSpacing * 0.48);
}
`;

const COPY_VERTEX = `
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}
`;

const COPY_FRAGMENT = `
uniform sampler2D uImage;
uniform float uOpacity;
in vec2 vUv;
out vec4 color;
void main() { color = texture(uImage, vUv) * uOpacity; }
`;

export function createIntroRenderer(gl: WebGL2RenderingContext, paperHex: string, inkHex: string) {
  const field = createProgram(gl, FIELD_VERTEX, DOT_FRAGMENT);
  const copy = createProgram(gl, COPY_VERTEX, COPY_FRAGMENT);
  if (!field || !copy) return null;
  const paper = parseHex(paperHex);
  const ink = parseHex(inkHex);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  return {
    draw({ width, height, spacing, time, opening, reveal, settle, waveTop, waveHeight, waves }: IntroFrame) {
      const ratio = gl.canvas.width / width;
      const columns = Math.ceil(width / spacing) + 1;
      const count = columns * (Math.ceil(height / spacing) + 1);
      const { uniform } = field;
      const stripHeight = Math.round(waveHeight * ratio);
      const stripBottom = gl.canvas.height - Math.round(waveTop * ratio) - stripHeight;

      setDotViewport(gl);
      gl.useProgram(field.program);
      gl.uniform2f(uniform('uSize'), width, height);
      gl.uniform1f(uniform('uRatio'), ratio);
      gl.uniform1i(uniform('uColumns'), columns);
      gl.uniform1f(uniform('uSpacing'), spacing);
      gl.uniform1f(uniform('uTime'), time);
      gl.uniform1f(uniform('uFront'), (-0.35 + reveal * 1.85) * height);
      gl.uniform1f(uniform('uWaveTop'), waveTop);
      gl.uniform1f(uniform('uInk'), opening * (1 - settle));

      if (reveal) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1i(uniform('uPaper'), 1);
        gl.uniform4f(uniform('uColor'), ...paper, 1);
        gl.drawArrays(gl.POINTS, 0, count);
      }

      // Hold the lower band opaque while the full-screen texture becomes the
      // live footer, so the waves never disappear or get drawn twice.
      gl.clearColor(...paper, 1);
      if (reveal) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, stripBottom, gl.canvas.width, stripHeight);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.SCISSOR_TEST);

      if (settle < 1) {
        gl.uniform1i(uniform('uPaper'), 0);
        gl.uniform4f(uniform('uColor'), ...ink, 1);
        gl.drawArrays(gl.POINTS, 0, count);
      }

      if (waves?.width && waves.height && settle > 0) {
        // Copy the actual running waves, including their current animation
        // phase. Removing the intro then leaves an identical image underneath.
        gl.viewport(0, stripBottom, gl.canvas.width, stripHeight);
        gl.useProgram(copy.program);
        gl.uniform1f(copy.uniform('uOpacity'), settle);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, waves);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
  };
}
