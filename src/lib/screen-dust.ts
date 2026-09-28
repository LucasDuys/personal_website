/**
 * The Athren screen, formed from the film's dust.
 *
 * The one authored moment below the film. As the screen scrolls in, dust that
 * hangs above it falls onto its frame, gathers along the four edges, and a
 * line of light runs down the glass while the live athren.nl opens behind it.
 * Same grammar as the film: additive points, light on black, the DOM owns
 * every word and every edge, the canvas owns only dust. Same discipline:
 * scroll is the only clock, and a frame is drawn only when the progress
 * changes, so a visitor who stops costs nothing.
 *
 * Geometry lives in the screen's own space, u across and v down, so a resize
 * moves four numbers and the figure never rebuilds.
 */

import { readFilmTokens } from './film';

const VERT = `
attribute vec2 aStart; attribute float aEdge; attribute float aSeed; attribute float aKind;
uniform float uP; uniform float uWipe; uniform vec4 uRect; uniform vec2 uPx; uniform float uSize;
varying float vA;

/* A point on the frame, t running clockwise from the top-left corner and
   spaced by length, so the long edges carry their share of the dust. */
vec2 frame(float t) {
  float w = uPx.x;
  float h = uPx.y;
  float d = t * 2.0 * (w + h);
  if (d < w) return vec2(d / w, 0.0);
  d -= w;
  if (d < h) return vec2(1.0, d / h);
  d -= h;
  if (d < w) return vec2(1.0 - d / w, 1.0);
  d -= w;
  return vec2(0.0, 1.0 - d / h);
}

vec2 outward(vec2 f) {
  if (f.y < 0.0001) return vec2(0.0, -1.0);
  if (f.x > 0.9999) return vec2(1.0, 0.0);
  if (f.y > 0.9999) return vec2(0.0, 1.0);
  return vec2(-1.0, 0.0);
}

void main() {
  /* Each point sets off on its own delay and lands with an exponential ease. */
  float s = clamp((uP - aSeed * 0.3) / 0.4, 0.0, 1.0);
  s = 1.0 - pow(1.0 - s, 3.0);

  vec2 target;
  float rest;
  if (aKind < 0.5) {
    /* Frame dust: loose while it travels, a hairline once it lands. */
    vec2 f = frame(aEdge);
    float spread = (fract(aSeed * 37.1) - 0.5) * (1.5 + 18.0 * (1.0 - s));
    target = f + outward(f) * spread / uPx;
    rest = 0.3;
  } else if (aKind < 1.5) {
    /* Halo: dust that settles a little outside the frame and stays faint,
       close under the foot, where the page's own words begin. */
    vec2 f = frame(aEdge);
    float away = (3.0 + 46.0 * pow(fract(aSeed * 13.7), 2.0)) * (f.y > 0.9999 ? 0.22 : 1.0);
    target = f + outward(f) * away / uPx;
    rest = 0.12;
  } else {
    /* Scan: rides the line of light down the glass, trailing a little spray,
       and lies flush on the foot once the line has passed. */
    float trail = 0.03 * pow(fract(aSeed * 5.3), 3.0) * (1.0 - smoothstep(0.9, 1.0, uWipe));
    target = vec2(aEdge, uWipe - trail);
    rest = 0.18;
  }

  /* Poured, not flown: each point falls first and slides onto its edge last. */
  vec2 bend = vec2(aStart.x, target.y);
  vec2 p = mix(mix(aStart, bend, s), mix(bend, target, s), s);
  gl_Position = vec4(mix(uRect.x, uRect.z, p.x), mix(uRect.y, uRect.w, p.y), 0.0, 1.0);

  /* The scan dust burns bright while the line is on the glass. */
  float scanning = step(1.5, aKind) * step(0.002, uWipe) * (1.0 - smoothstep(0.9, 1.0, uWipe));
  vA = mix(0.08 + 0.22 * fract(aSeed * 3.7), rest, s) + scanning * 0.5;
  gl_PointSize = uSize * (0.55 + 0.9 * fract(aSeed * 7.31)) * (1.0 - scanning * 0.25);
}`;

const FRAG = `
precision mediump float;
uniform vec3 uColor;
varying float vA;
void main() {
  float a = smoothstep(0.5, 0.14, length(gl_PointCoord - 0.5)) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
}`;

/**
 * Deterministic dust: the same seed on every mount keeps reloads and resizes
 * quiet. Where a point hangs before the screen forms: most in the air above
 * it, some in the gutters beside it, a few in front of the dark glass.
 */
function dust(n: number) {
  let state = 7;
  const rnd = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
  const start = new Float32Array(n * 2);
  const edge = new Float32Array(n);
  const seed = new Float32Array(n);
  const kind = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seed[i] = rnd();
    const k = rnd();
    kind[i] = k < 0.6 ? 0 : k < 0.86 ? 1 : 2;
    edge[i] = rnd();
    const where = rnd();
    let u: number;
    let v: number;
    if (where < 0.55) {
      u = -0.04 + rnd() * 1.08;
      v = -0.02 - rnd() ** 1.6 * 0.17;
    } else if (where < 0.85) {
      const left = rnd() < 0.5;
      u = left ? -0.008 - rnd() * 0.034 : 1.008 + rnd() * 0.034;
      v = -0.1 + rnd() * 0.9;
    } else {
      u = 0.05 + rnd() * 0.9;
      v = 0.04 + rnd() * 0.55;
    }
    start.set([u, v], i * 2);
  }
  return { start, edge, seed, kind };
}

const ratio = () => Math.min(devicePixelRatio || 1, 1.25);

export class ScreenDust {
  private gl: WebGLRenderingContext;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private count: number;
  private progress = -1;
  private wipe = -1;
  private ro: ResizeObserver;

  constructor(
    private canvas: HTMLCanvasElement,
    private screen: HTMLElement,
  ) {
    /* Transparent, and additive into colour only: alpha stays zero, so the
       compositor adds the dust to whatever is behind it, the black page or
       the live site, the way light would. */
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
    });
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
    gl.useProgram(program);

    this.count = innerWidth < 720 ? 1200 : 2200;
    const d = dust(this.count);
    const attach = (name: string, data: Float32Array, size: number) => {
      const loc = gl.getAttribLocation(program, name);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    attach('aStart', d.start, 2);
    attach('aEdge', d.edge, 1);
    attach('aSeed', d.seed, 1);
    attach('aKind', d.kind, 1);

    for (const name of ['uP', 'uWipe', 'uRect', 'uPx', 'uSize', 'uColor']) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
    gl.clearColor(0, 0, 0, 0);
    gl.uniform3fv(this.uniforms.uColor, readFilmTokens().point);

    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(screen);
    this.measure();
  }

  /** The screen's rect in the canvas's clip space, and its size in CSS px. */
  private measure() {
    const gl = this.gl;
    const c = this.canvas.getBoundingClientRect();
    const s = this.screen.getBoundingClientRect();
    if (!c.width || !c.height) return;
    const w = Math.max(1, Math.round(c.width * ratio()));
    const h = Math.max(1, Math.round(c.height * ratio()));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    const x = (px: number) => ((px - c.left) / c.width) * 2 - 1;
    const y = (px: number) => 1 - ((px - c.top) / c.height) * 2;
    gl.uniform4f(this.uniforms.uRect, x(s.left), y(s.top), x(s.right), y(s.bottom));
    gl.uniform2f(this.uniforms.uPx, s.width, s.height);
    gl.uniform1f(this.uniforms.uSize, 3.4 * ratio());
    this.draw();
  }

  /** Scroll calls this every frame; only a change in either value draws. */
  set(progress: number, wipe: number) {
    if (Math.abs(progress - this.progress) < 0.0001 && Math.abs(wipe - this.wipe) < 0.0001) return;
    this.progress = progress;
    this.wipe = wipe;
    this.draw();
  }

  private draw() {
    const gl = this.gl;
    gl.uniform1f(this.uniforms.uP, Math.max(0, this.progress));
    gl.uniform1f(this.uniforms.uWipe, Math.max(0, this.wipe));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, this.count);
  }

  destroy() {
    this.ro.disconnect();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
