import { blueNoise, NOISE_SIZE } from './blue-noise';
import { BACKGROUNDS, BLOOM_SPACING, BLOOM_VERTEX, COMMON, MAX_PULSES, SCENES, SCREENS, type BackgroundId } from './dither-scenes';
import { createProgram, DOT_FRAGMENT, DOT_VERTEX, parseHex, setDotViewport } from './halftone-gl';

export type DitherFrame = {
  width: number;
  height: number;
  band: number;
  column: number;
  time: number;
  reveal: number;
  pointer: { x: number; y: number; strength: number };
  pulses: Array<{ x: number; y: number; born: number }>;
};

const INK_ALPHA = 0.88;

const FULLSCREEN = `
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}
`;

type Program = NonNullable<ReturnType<typeof createProgram>>;

export function createDitherRenderer(gl: WebGL2RenderingContext, id: BackgroundId, ink: string) {
  const pulseData = new Float32Array(MAX_PULSES * 3);
  const color = parseHex(ink);

  const setFrame = ({ program, uniform }: Program, frame: DitherFrame) => {
    frame.pulses.forEach(({ x, y, born }, index) => pulseData.set([x, y, frame.time - born], index * 3));
    gl.useProgram(program);
    gl.uniform2f(uniform('uSize'), frame.width, frame.height);
    gl.uniform1f(uniform('uRatio'), gl.canvas.width / Math.max(1, frame.width));
    gl.uniform1f(uniform('uBand'), frame.band);
    gl.uniform1f(uniform('uColumn'), frame.column);
    gl.uniform1f(uniform('uTime'), frame.time);
    gl.uniform1f(uniform('uReveal'), frame.reveal);
    gl.uniform1f(uniform('uGlow'), color[0] + color[1] + color[2] > 1.5 ? 1 : 0);
    gl.uniform3f(uniform('uPointer'), frame.pointer.x, frame.pointer.y, frame.pointer.strength);
    gl.uniform3fv(uniform('uPulses'), pulseData);
    gl.uniform1i(uniform('uPulseCount'), frame.pulses.length);
    gl.uniform4f(uniform('uColor'), ...color, INK_ALPHA);
  };

  if (id === 'bloom') {
    const dots = createProgram(gl, DOT_VERTEX + COMMON.replace('uniform vec2 uSize;', '') + BLOOM_VERTEX, DOT_FRAGMENT);
    if (!dots) return null;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      draw(frame: DitherFrame) {
        const reach = Math.max(frame.width * 0.5, frame.band * 1.6) * 1.05;
        setDotViewport(gl);
        gl.clear(gl.COLOR_BUFFER_BIT);
        setFrame(dots, frame);
        gl.drawArrays(gl.POINTS, 0, Math.ceil((reach / BLOOM_SPACING) ** 2));
      },
      dispose() { gl.deleteProgram(dots.program); },
    };
  }

  const scene = createProgram(gl, FULLSCREEN, `
${COMMON}
uniform float uCell;
uniform float uRatio;
out vec4 color;
${SCENES[id]}
void main() {
  vec2 p = gl_FragCoord.xy * uCell / uRatio;
  p.y = uSize.y - p.y;
  float open = clearing(p);
  if (open <= 0.0) { color = vec4(0.0, 0.5, 0.5, 1.0); return; }
  vec3 field = scene(p - shock(p));
  color = vec4(clamp(field.x, 0.0, 1.0) * open * uReveal, field.yz, 1.0);
}
`);
  const screen = createProgram(gl, FULLSCREEN, `
uniform sampler2D uTone;
uniform sampler2D uNoise;
uniform float uCell;
uniform float uRatio;
uniform vec4 uColor;
out vec4 color;
${SCREENS[id]}
void main() { color = vec4(uColor.rgb, 1.0) * uColor.a * screen(gl_FragCoord.xy); }
`);
  if (!scene || !screen) return null;

  const { cell } = BACKGROUNDS.find((background) => background.id === id)!;
  const createTexture = (filter: number, wrap: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  };
  const noise = id === 'black-hole' ? createTexture(gl.NEAREST, gl.REPEAT) : null;
  if (noise) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, NOISE_SIZE, NOISE_SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, blueNoise());
  }
  const tone = createTexture(gl.LINEAR, gl.CLAMP_TO_EDGE);
  const target = gl.createFramebuffer();
  let columns = 0;
  let rows = 0;
  gl.disable(gl.BLEND);

  return {
    draw(frame: DitherFrame) {
      const ratio = gl.canvas.width / Math.max(1, frame.width);
      const devicePixels = Math.max(1, Math.round(cell * ratio));
      const nextColumns = Math.max(1, Math.ceil(gl.canvas.width / devicePixels));
      const nextRows = Math.max(1, Math.ceil(gl.canvas.height / devicePixels));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tone);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      if (nextColumns !== columns || nextRows !== rows) {
        columns = nextColumns;
        rows = nextRows;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, columns, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tone, 0);
      }

      gl.viewport(0, 0, columns, rows);
      setFrame(scene, frame);
      gl.uniform1f(scene.uniform('uCell'), devicePixels);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.useProgram(screen.program);
      gl.uniform1i(screen.uniform('uTone'), 0);
      gl.uniform1i(screen.uniform('uNoise'), 1);
      gl.uniform1f(screen.uniform('uCell'), devicePixels);
      gl.uniform1f(screen.uniform('uRatio'), ratio);
      gl.uniform4f(screen.uniform('uColor'), ...color, INK_ALPHA);
      if (noise) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, noise);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(scene.program);
      gl.deleteProgram(screen.program);
      gl.deleteTexture(tone);
      gl.deleteTexture(noise);
      gl.deleteFramebuffer(target);
    },
  };
}
