// Dots are GPU points. The viewport is padded so dots centred just outside the
// canvas still draw their visible edge instead of being clipped away.
const PADDING = 32;

export const DOT_VERTEX = `
uniform vec2 uSize;
uniform float uRatio;
flat out float vRadius;
flat out float vSize;

void hideDot() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  vRadius = 0.0;
  vSize = 1.0;
}

void placeDot(vec2 position, float radius) {
  vec2 clip = (position * uRatio + ${PADDING}.0) / (uSize * uRatio + ${PADDING * 2}.0) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vRadius = radius * uRatio;
  vSize = ceil(vRadius * 2.0) + 2.0;
  gl_PointSize = vSize;
}
`;

// Integrates the circle over each pixel, because dots can be smaller than one.
export const DOT_FRAGMENT = `
uniform vec4 uColor;
flat in float vRadius;
flat in float vSize;
out vec4 color;

float slices(vec4 x, float y) {
  vec4 halfHeight = sqrt(max(vRadius * vRadius - x * x, 0.0));
  return dot(max(min(halfHeight, y + 0.5) - max(-halfHeight, y - 0.5), 0.0), vec4(0.125));
}

void main() {
  vec2 offset = (gl_PointCoord - 0.5) * vSize;
  float coverage = slices(offset.x + vec4(-0.4375, -0.3125, -0.1875, -0.0625), offset.y)
    + slices(offset.x + vec4(0.0625, 0.1875, 0.3125, 0.4375), offset.y);
  color = vec4(uColor.rgb, 1.0) * uColor.a * coverage;
}
`;

export function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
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

export function setDotViewport(gl: WebGL2RenderingContext) {
  gl.viewport(-PADDING, -PADDING, gl.canvas.width + PADDING * 2, gl.canvas.height + PADDING * 2);
}

export function parseHex(hex: string): [number, number, number] {
  const digits = hex.replace('#', '');
  const full = digits.length === 3 ? digits.replace(/./g, '$&$&') : digits;
  const value = parseInt(full, 16);
  return [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255];
}
