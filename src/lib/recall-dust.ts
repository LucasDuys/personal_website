/**
 * The dust behind the Recall scene.
 *
 * The same stage dust as the film, with two new habits. While the visitor
 * scrolls it streams past in depth, the way a tunnel would, and before the
 * last act it gathers into the outline of one key. When that key is pressed a
 * ring runs out through the whole field. Scroll, the pointer and a press are
 * the only clocks: a visitor who does nothing costs nothing.
 */

import { readFilmTokens } from './film';

const VERT = `
attribute vec3 aField; attribute vec2 aKey; attribute float aSeed;
uniform float uTravel; uniform float uForm; uniform float uShock; uniform float uAspect;
uniform float uSize; uniform float uLight; uniform vec2 uLean; uniform vec4 uKey;
varying float vA; varying float vTint;

void main() {
  /* The stream: near dust passes faster, and wraps while it is off the stage. */
  float near = aField.z;
  float y = fract(aField.y + uTravel * (0.05 + 0.22 * near)) * 2.5 - 1.25;
  vec2 field = vec2(aField.x + uLean.x * near * 0.12, y + uLean.y * near * 0.08);

  /* The key: every point leaves on its own delay and lands with an ease. */
  float t = clamp((uForm - aSeed * 0.45) / 0.55, 0.0, 1.0);
  t = 1.0 - pow(1.0 - t, 3.0);
  float joins = step(fract(aSeed * 17.3), 0.62);
  vec2 key = uKey.xy + aKey * uKey.zw;
  vec2 bend = vec2(field.x, mix(field.y, key.y, 0.35));
  vec2 p = mix(field, mix(mix(field, bend, t), key, t), joins);

  /* The ring: a front of light that pushes what it meets and fades with distance. */
  vec2 away = (p - uKey.xy) * vec2(uAspect, 1.0);
  float d = max(0.001, length(away));
  float front = exp(-pow((d - uShock * 3.1) / 0.2, 2.0)) * step(0.0001, uShock) * (1.0 - uShock);
  p += (away / d) / vec2(uAspect, 1.0) * front * 0.26;

  gl_Position = vec4(p, 0.0, 1.0);
  gl_PointSize = uSize * (0.45 + 1.15 * near) * (1.0 + front * 1.4);
  vTint = max(front, joins * t * 0.85);
  vA = (0.12 + 0.5 * fract(aSeed * 3.7)) * uLight * (1.0 + joins * t * 0.8) + front * 0.7;
}`;

const FRAG = `
precision mediump float;
uniform vec3 uColor; uniform vec3 uTint;
varying float vA; varying float vTint;
void main() {
  float a = smoothstep(0.5, 0.12, length(gl_PointCoord - 0.5)) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(uColor, uTint, vTint), a);
}`;

/** Deterministic: the same field on every visit. */
function points(n: number) {
  let state = 11;
  const rnd = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
  const field = new Float32Array(n * 3);
  const key = new Float32Array(n * 2);
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seed[i] = rnd();
    field.set([rnd() * 2.3 - 1.15, rnd(), rnd() ** 1.7], i * 3);
    /* A rounded square, thick on its rim and thin inside. */
    const a = rnd() * Math.PI * 2;
    const r = rnd() < 0.72 ? 0.97 + rnd() * 0.07 : Math.sqrt(rnd());
    const c = Math.cos(a);
    const s = Math.sin(a);
    key.set([Math.sign(c) * Math.abs(c) ** 0.5 * r, Math.sign(s) * Math.abs(s) ** 0.5 * r], i * 2);
  }
  return { field, key, seed };
}

export type DustState = {
  travel: number;
  form: number;
  light: number;
  leanX: number;
  leanY: number;
  /** The key's centre and half size, in CSS px of the canvas. */
  key: { x: number; y: number; w: number; h: number };
};

const SHOCK_MS = 1300;

export class RecallDust {
  private gl: WebGLRenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private count: number;
  private pressed = 0;
  private raf = 0;
  private state: DustState | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('dust did not link');
    gl.useProgram(program);

    this.count = innerWidth < 720 ? 1400 : 2800;
    const d = points(this.count);
    for (const [name, data, size] of [['aField', d.field, 3], ['aKey', d.key, 2], ['aSeed', d.seed, 1]] as const) {
      const loc = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    for (const n of ['uTravel', 'uForm', 'uShock', 'uAspect', 'uSize', 'uLight', 'uLean', 'uKey', 'uColor', 'uTint']) {
      this.u[n] = gl.getUniformLocation(program, n);
    }
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
    gl.uniform3fv(this.u.uColor, readFilmTokens().point);
    gl.uniform3f(this.u.uTint, 0.49, 0.76, 0.91); // the product's own key, #7ec2e9
  }

  set(state: DustState) {
    this.state = state;
    if (!this.raf) this.draw(0);
  }

  /** One press, one ring. A second press starts it again. */
  press() {
    this.pressed = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame(this.ring);
  }

  private ring = (now: number) => {
    this.raf = 0;
    const t = (now - this.pressed) / SHOCK_MS;
    this.draw(t < 1 ? Math.max(0.001, 1 - (1 - t) ** 2.2) : 0);
    if (t < 1) this.raf = requestAnimationFrame(this.ring);
  };

  private draw(shock: number) {
    const s = this.state;
    const { gl, canvas, u } = this;
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!s || !cw || !ch) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.25);
    const w = Math.round(cw * ratio);
    const h = Math.round(ch * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform1f(u.uTravel, s.travel);
    gl.uniform1f(u.uForm, s.form);
    gl.uniform1f(u.uShock, shock);
    gl.uniform1f(u.uAspect, w / h);
    gl.uniform1f(u.uSize, 4.2 * ratio);
    gl.uniform1f(u.uLight, s.light);
    gl.uniform2f(u.uLean, s.leanX, s.leanY);
    gl.uniform4f(u.uKey, (s.key.x / cw) * 2 - 1, 1 - (s.key.y / ch) * 2, (s.key.w / cw) * 2, (s.key.h / ch) * 2);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, this.count);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
