/**
 * The front-page film.
 *
 * One WebGL points program morphing a field of stage dust through three
 * figures as the visitor scrolls: a crowd of ten thousand with two of them
 * lit, the spotlight ring, and the rising trajectory. The grammar is ported from the Kenward front page and the
 * Stacklink run scene: scroll owns the timeline, the DOM owns every word, the
 * canvas owns light and dust and nothing that has to be read.
 *
 * Two properties carried over on purpose because they are the argument:
 *
 * - At rest the film neither plays nor freezes. Each dust point drifts toward
 *   the light on its own phase and fades before it arrives, so the field is
 *   always gathering and never arrives. A frozen field is a screenshot; a
 *   looping video is a video. This is neither.
 * - Every frame is drawn on demand. There is no idle clock once the visitor
 *   stops: scrolling schedules frames, settling velocity schedules frames,
 *   the rest of the time the canvas costs nothing.
 *
 * Perf budget (measured discipline from the Kenward pass): pixel ratio capped
 * at 1.25, no preserveDrawingBuffer, alpha:false, idle drawn at ~24fps and
 * only while the canvas is on screen.
 */

export type FilmTokens = {
  point: [number, number, number];
  accent: [number, number, number];
  background: [number, number, number];
};

const hex = (value: string): [number, number, number] => {
  const m = value.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return [0.9, 0.93, 0.96];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function readFilmTokens(): FilmTokens {
  const styles = getComputedStyle(document.documentElement);
  return {
    point: hex(styles.getPropertyValue('--ink')),
    accent: hex(styles.getPropertyValue('--signal')),
    background: hex(styles.getPropertyValue('--ground')),
  };
}

const VERT = `
attribute vec3 aDust; attribute vec3 aCrowd; attribute vec3 aRing; attribute vec3 aArc;
attribute float aSeed; attribute float aAccent; attribute float aBacked;
uniform float uProgress; uniform float uTime; uniform float uVelocity;
uniform float uSize; uniform float uOpacity; uniform float uAspect; uniform float uFit;
uniform float uCalm;
varying float vFade; varying float vAccent; varying float vCore;

float ease(float t) { return t * t * (3.0 - 2.0 * t); }

void main() {
  /* Each figure finishes forming BEFORE its caption arrives; the caption
     beats then drain the field away so the words stand alone. */
  float d = (fract(aSeed * 71.3) - 0.5) * 0.06;
  float wCrowd = smoothstep(0.08 + d, 0.24 + d, uProgress);
  float wRing  = smoothstep(0.42 + d, 0.54 + d, uProgress);
  float wArc   = smoothstep(0.64 + d, 0.77 + d, uProgress);

  /* At rest each point sets off toward the crowd on its own phase and fades
     before it lands, so the respawn is invisible and the field never settles. */
  float idle = 1.0 - smoothstep(0.0, 0.12, uProgress);
  float fall = fract(uTime * (0.05 + 0.06 * fract(aSeed * 7.7)) + aSeed);
  vec3 dust = mix(aDust, aCrowd, ease(fall) * 0.42 * idle);
  dust.x += sin(aSeed * 6.28318 + uTime * 0.4) * 0.03 * idle;
  dust.y += cos(aSeed * 9.4 + uTime * 0.31) * 0.025 * idle;
  float idleAlpha = mix(1.0, 0.25 + 0.75 * sin(3.14159 * fall), idle);

  vec3 p = mix(dust, aCrowd, wCrowd);
  /* A wave runs back through the crowd as it stands. */
  float stands = wCrowd * (1.0 - wRing);
  p.y += sin(aCrowd.z * 16.0 + uProgress * 46.0) * 0.022 * stands;
  p = mix(p, aRing, wRing);
  p = mix(p, aArc, wArc);

  /* The dolly. The camera pushes in over the whole journey and the velocity
     of the scroll stretches the field along y, so a flick reads as travel. */
  float persp = 1.0 / (1.0 - p.z * 0.32);
  float scale = (1.0 + 0.20 * ease(uProgress)) * uFit;
  p.y += uVelocity * (0.04 + 0.16 * fract(aSeed * 23.0));
  vec2 xy = p.xy * scale * persp;

  /* While a caption holds the stage, the field parts around it: every point
     inside an ellipse the size of the text block slides out to its rim, so
     the current figure visibly re-forms AROUND the words rather than fading
     behind them. Screen-space, so it holds at every zoom and aspect. */
  float rx = 0.86 * clamp(uAspect, 0.45, 1.0);
  vec2 axes = vec2(rx, 0.46);
  vec2 q = xy / axes;
  float dist = max(0.001, length(q));
  float insideText = 1.0 - smoothstep(1.0, 1.6, dist);
  vec2 rim = (q / dist) * axes * (1.05 + 0.3 * fract(aSeed * 31.0));
  xy = mix(xy, rim, insideText * uCalm);

  xy.x /= uAspect;

  gl_Position = vec4(xy, 0.0, 1.0);
  /* Two of ten thousand. They light once everyone is standing. */
  float backed = aBacked * smoothstep(0.24, 0.29, uProgress) * (1.0 - smoothstep(0.42, 0.47, uProgress));
  vCore = backed;
  vAccent = max(aAccent * wArc, backed);
  float speed = min(1.0, abs(uVelocity) * 2.2);
  gl_PointSize = min(12.0, uSize * persp * (0.7 + 1.3 * fract(aSeed * 7.31))
    * (1.0 + speed * 0.45) * (1.0 + aAccent * wArc * 0.7)) * mix(1.0, 0.62, stands) + backed * uSize * 7.0;
  float evenly = mix(0.3 + 0.7 * fract(aSeed * 3.7), 1.0 + 0.55 * aCrowd.z, stands * 0.85);
  vFade = evenly * uOpacity * idleAlpha * (1.0 + aAccent * wArc * 0.5) * (1.0 + backed * 2.0);
}`;

const FRAG = `
precision mediump float;
uniform vec3 uColor; uniform vec3 uAccentColor;
varying float vFade; varying float vAccent; varying float vCore;
void main() {
  float dist = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.14, dist) * vFade;
  /* A backed one is a small bright body with light around it. */
  float body = smoothstep(0.15, 0.1, dist) + 0.4 * pow(max(0.0, 1.0 - dist * 2.0), 2.4);
  a = mix(a, body, vCore);
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(uColor, uAccentColor, vAccent), a);
}`;

/**
 * Deterministic figures: the same seed on every mount keeps hydration, resize
 * and reloads quiet. Positions live in a space where y spans roughly -1..1 of
 * the viewport; the shader divides x by aspect.
 */
function figures(n: number) {
  let state = 42;
  const rnd = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
  const dust = new Float32Array(n * 3);
  const crowd = new Float32Array(n * 3);
  const backed = new Float32Array(n);
  const ring = new Float32Array(n * 3);
  const arc = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  const accent = new Float32Array(n);

  /* The crowd: one point per applicant, in rows that run back from the front of
     the stage. Two in the front row, side by side, are the ones who got backed. */
  const COLS = 125;
  const rows = Math.ceil(n / COLS);

  /* The trajectory's four knots: TU/e, Stacklink, Cape, Antler. They are the
     only points the accent color ever touches. */
  const knots = [0.1, 0.38, 0.64, 0.9];

  for (let i = 0; i < n; i++) {
    seed[i] = rnd();

    /* Dust: a loose field with depth, denser toward the lower half, the way
       dust actually sits in a beam of stage light. */
    const dy = (rnd() ** 0.8) * 2.2 - 1.15;
    dust.set([(rnd() * 2 - 1) * 2.1, dy, (rnd() * 2 - 1) * 0.55], i * 3);

    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const back = row / (rows - 1);
    const small = 1 / (1 + back * 3.4);
    crowd.set(
      [
        ((col + (row % 2) * 0.5) / (COLS - 1) - 0.5) * 7.6 * small + (rnd() - 0.5) * 0.012 * small,
        -0.98 + (1 - small) * 1.78 + (rnd() - 0.5) * 0.012 * small,
        -back,
      ],
      i * 3,
    );
    backed[i] = row === 2 && (col === 61 || col === 63) ? 1 : 0;

    /* Ring: the spotlight aperture, with a vertical beam through it. */
    const rp = rnd();
    if (rp < 0.72) {
      const a = rnd() * Math.PI * 2;
      const r = 0.92 + (rnd() - 0.5) * 0.09;
      ring.set([Math.cos(a) * r, Math.sin(a) * r, (rnd() - 0.5) * 0.12], i * 3);
    } else if (rp < 0.88) {
      ring.set([(rnd() - 0.5) * 0.02, (rnd() * 2 - 1) * 1.3, (rnd() - 0.5) * 0.1], i * 3);
    } else {
      const a = rnd() * Math.PI * 2;
      const r = 1.15 + rnd() * 0.7;
      ring.set([Math.cos(a) * r, Math.sin(a) * r * 0.8, (rnd() - 0.5) * 0.5], i * 3);
    }

    /* Arc: the career line, rising left to right, with four denser knots. */
    const ap = rnd();
    let t: number;
    let isKnot = false;
    if (ap < 0.34) {
      t = knots[Math.floor(rnd() * 4)] + (rnd() - 0.5) * 0.05;
      isKnot = true;
    } else {
      t = rnd();
    }
    t = Math.max(0, Math.min(1, t));
    const spread = isKnot ? 0.028 : 0.02 + rnd() * 0.05;
    arc.set(
      [
        -1.45 + t * 2.9 + (rnd() - 0.5) * spread * 2,
        -0.72 + 1.5 * t ** 1.4 + (rnd() - 0.5) * spread * 2,
        (rnd() - 0.5) * (isKnot ? 0.04 : 0.3),
      ],
      i * 3,
    );
    accent[i] = isKnot && rnd() < 0.5 ? 1 : 0;
  }
  return { dust, crowd, ring, arc, seed, accent, backed };
}

const ratio = () => Math.min(devicePixelRatio || 1, 1.25);
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const IDLE_FRAME_MS = 42; // ~24fps while the dust drifts; scroll runs full rate

export class FilmScene {
  private gl: WebGLRenderingContext;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private count: number;
  private raf = 0;
  private visible = true;
  private still = false;
  private progress = 0;
  private velocity = 0;
  private time = 0;
  private lastInput = 0;
  private lastFrame = 0;
  private lastIdleDraw = 0;
  private settleUntil = 0;
  private io: IntersectionObserver;
  private ro: ResizeObserver;
  private background: [number, number, number] = [0, 0, 0];

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'high-performance',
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

    this.count = 10_000; // the crowd is counted, so it is the same on every screen
    const f = figures(this.count);
    const attach = (name: string, data: Float32Array, size: number) => {
      const loc = gl.getAttribLocation(program, name);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    attach('aDust', f.dust, 3);
    attach('aRing', f.ring, 3);
    attach('aArc', f.arc, 3);
    attach('aCrowd', f.crowd, 3);
    attach('aBacked', f.backed, 1);
    attach('aSeed', f.seed, 1);
    attach('aAccent', f.accent, 1);

    for (const name of [
      'uProgress', 'uTime', 'uVelocity', 'uSize', 'uOpacity',
      'uAspect', 'uFit', 'uCalm', 'uColor', 'uAccentColor',
    ]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // additive: dust is light on a black stage
    gl.uniform1f(this.uniforms.uOpacity, 0.4);

    const tokens = readFilmTokens();
    this.background = tokens.background;
    gl.uniform3fv(this.uniforms.uColor, tokens.point);
    gl.uniform3fv(this.uniforms.uAccentColor, tokens.accent);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();

    this.io = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.schedule();
      else if (this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      }
    });
    this.io.observe(canvas);
  }

  /** Reduced motion mounts the finished mark and never schedules a frame. */
  mount(still: boolean) {
    this.still = still;
    this.progress = still ? 1 : 0;
    this.gl.uniform1f(this.uniforms.uProgress, this.progress);
    this.renderOnce();
    if (!still) this.schedule();
  }

  setProgress(value: number, calm = 0) {
    if (this.still) return;
    this.gl.uniform1f(this.uniforms.uCalm, clamp01(calm));
    const next = clamp01(value);
    if (Math.abs(next - this.progress) < 0.00001) return;
    const now = performance.now();
    const elapsed = Math.max(8, Math.min(80, now - this.lastInput || 16));
    const raw = Math.max(-1, Math.min(1, ((next - this.progress) / elapsed) * 240));
    this.velocity = this.velocity * 0.4 + raw * 0.6;
    this.lastInput = now;
    this.progress = next;
    this.settleUntil = now + 160;
    this.schedule();
  }

  private resize() {
    const gl = this.gl;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * ratio()));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * ratio()));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    const aspect = w / h;
    gl.uniform1f(this.uniforms.uAspect, aspect);
    gl.uniform1f(this.uniforms.uFit, Math.max(0.5, Math.min(1, aspect / 1.15)));
    gl.uniform1f(this.uniforms.uSize, 3.7 * ratio());
    this.renderOnce();
  }

  private schedule() {
    if (!this.visible || this.raf || this.still) return;
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (!this.visible || this.still) return;
    const elapsed = Math.min(64, now - this.lastFrame);
    this.lastFrame = now;

    const settling = now < this.settleUntil;
    if (settling) this.velocity *= Math.exp(-elapsed / 60);
    else this.velocity = 0;

    const idling = this.progress < 0.16;
    if (idling) this.time += elapsed / 1000;

    /* Settling draws every frame; idle drift draws at ~24fps and otherwise
       just keeps time moving so the drift never stutters on resume. */
    if (settling || !idling || now - this.lastIdleDraw >= IDLE_FRAME_MS) {
      this.lastIdleDraw = now;
      this.renderOnce();
    }
    if (settling || idling) this.schedule();
  };

  private renderOnce() {
    const gl = this.gl;
    gl.uniform1f(this.uniforms.uProgress, this.progress);
    gl.uniform1f(this.uniforms.uVelocity, this.velocity);
    gl.uniform1f(this.uniforms.uTime, this.time);
    const [r, g, b] = this.background;
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, this.count);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.io.disconnect();
    this.ro.disconnect();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
