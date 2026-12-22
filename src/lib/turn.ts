/**
 * The turn: one shot, made of one body of dust.
 *
 * Dust gathers into a photograph of a talk. The photograph comes apart along a
 * ragged front and its grains cross the stage into a second one, the same man
 * from behind. Then the room he is looking at comes apart as well, and its
 * grains stand up as a word behind his shoulders.
 *
 * Every grain owns one place in each picture and carries that picture's colour
 * while it is in it. A pixel of a photograph disappears at the moment its grain
 * leaves, because both ask the same function when to go. The layers sit at real
 * depths in front of one camera, so the push in and the pointer move them the
 * way a dolly would.
 */

const COMMON = `
precision highp float;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/* When a place in a picture lets go, 0 first and 1 last: a front with torn edges. */
float turnAt(vec2 uv, vec2 dir) {
  float along = dot(uv - 0.5, dir) + 0.5;
  float torn = noise(uv * vec2(7.0, 5.0)) * 0.6 + noise(uv * vec2(23.0, 15.0)) * 0.28 + noise(uv * 90.0) * 0.12;
  return clamp(along * 0.62 + torn * 0.42 - 0.02, 0.0, 1.0);
}
/* The camera: what stands at depth z, seen after the push and the lean. */
uniform float uPush; uniform vec2 uLean;
vec2 see(vec2 p, float z) {
  float near = 1.0 / max(0.12, 1.0 - z - uPush * (1.0 + z));
  return p * (1.0 - z) * near + uLean * (z + 0.12) * 0.09;
}`;

const DIR = { a: '0.94, 0.34', b: '-0.55, 0.83' };

const GRAIN_VERT = `#version 300 es
${COMMON}
in vec2 aUv; in vec2 aWord; in float aSeed;
uniform sampler2D uTalk; uniform sampler2D uRoom;
uniform vec4 uRectA; uniform vec4 uRectB; uniform vec4 uRectW;
uniform float uIn; uniform float uAB; uniform float uBW; uniform float uTime; uniform float uAspect; uniform float uSize; uniform float uFront;
out vec4 vColor;

vec2 place(vec4 rect, vec2 uv) { return rect.xy + (uv * 2.0 - 1.0) * vec2(rect.z, -rect.w); }
float go(float t, float at) { return clamp((t * 1.55 - at) / 0.55, 0.0, 1.0); }
float ease(float t) { return t * t * (3.0 - 2.0 * t); }

/* A slow current, so grains that travel together keep to one stream. */
vec2 current(vec2 p, float k) {
  float a = noise(p * 1.7 + k) * 6.283 + noise(p * 4.1 - k) * 2.2;
  return vec2(cos(a) / uAspect, sin(a));
}

void main() {
  float r1 = fract(aSeed * 71.3); float r2 = fract(aSeed * 193.7); float r3 = fract(aSeed * 917.1);
  /* Loose in the air before the first picture. */
  vec2 loose = vec2(r1 * 2.6 - 1.3, r2 * 2.6 - 1.3) + current(vec2(r1, r2) * 2.0, uTime * 0.05) * 0.08;
  vec2 a = place(uRectA, aUv); vec2 b = place(uRectB, aUv); vec2 w = place(uRectW, aWord);

  float e0 = ease(go(uIn, turnAt(aUv, vec2(-0.3, -0.95))));
  float e1 = ease(go(uAB, turnAt(aUv, vec2(${DIR.a}))));
  float e2 = ease(go(uBW, turnAt(aUv, vec2(${DIR.b}))));

  /* In flight the stream swells toward the camera and past it. */
  float fly1 = sin(3.14159 * e1); float fly2 = sin(3.14159 * e2);
  /* Some pass in front of the figure, but only in flight: at rest they are all behind. */
  float front = step(0.86, r3) * step(0.3, max(fly1, fly2));
  if (abs(front - uFront) > 0.5) { gl_Position = vec4(2.0); gl_PointSize = 0.0; vColor = vec4(0.0); return; }
  vec2 p = mix(loose, a, e0);
  p = mix(p, b, e1); p = mix(p, w, e2);
  p += current(aUv * 2.0 + e1, 3.0) * fly1 * (0.16 + 0.5 * r1) + vec2(0.0, 0.1) * fly1;
  p += current(aUv * 2.4 + e2 * 0.7, 9.0) * fly2 * (0.12 + 0.34 * r1);
  /* The word never quite settles. */
  p += current(aWord * 6.0, uTime * 0.12) * 0.0035 * e2;

  float z = mix(mix(-0.05, 0.0, e0), -0.22, e1);
  z = mix(z, -0.3, e2);
  z += fly1 * (r2 * 0.75 - 0.18) + fly2 * (r2 * 0.5 - 0.2) + front * (fly1 * 0.3 + fly2 * 0.2) + (1.0 - e0) * r3 * 0.4;
  gl_Position = vec4(see(p, z), 0.0, 1.0);

  vec3 ca = textureLod(uTalk, aUv, 1.0).rgb; vec3 cb = textureLod(uRoom, aUv, 1.0).rgb;
  vec3 ink = vec3(0.949, 0.949, 0.933);
  vec3 c = mix(ink * 0.7, ca, e0); c = mix(c, cb, e1); c = mix(c, ink * (0.8 + 0.2 * r1), smoothstep(0.15, 0.8, e2));
  c += vec3(0.16) * (fly1 + fly2);

  /* At home in a photograph a grain is hidden in it; it shows once it moves. */
  float moving = max(1.0 - e0, max(fly1, fly2));
  float shown = max(smoothstep(0.0, 0.12, moving), smoothstep(0.7, 0.95, e2));
  float waiting = (1.0 - e0) * (0.14 + 0.5 * r1) + e0;
  float close = smoothstep(0.35, 0.7, z);
  float alpha = shown * waiting * mix(0.95, 0.16, close);
  float near = 1.0 / max(0.12, 1.0 - z - uPush * (1.0 + z));
  float grain = mix(mix(0.8, 1.35, fly1 * r1), 1.0, e2) * mix(1.0, 1.0 + 0.45 * r2, e2);
  gl_PointSize = min(46.0, uSize * grain * near * (1.0 + close * 2.0));
  vColor = vec4(c, alpha);
}`;

const GRAIN_FRAG = `#version 300 es
precision mediump float;
in vec4 vColor; out vec4 o;
void main() {
  float a = smoothstep(0.5, 0.3, length(gl_PointCoord - 0.5)) * vColor.a;
  if (a < 0.01) discard;
  o = vec4(vColor.rgb * a, a);
}`;

const PLATE_VERT = `#version 300 es
${COMMON}
in vec2 aUv; uniform vec4 uRect; uniform float uZ; out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(see(uRect.xy + (aUv * 2.0 - 1.0) * vec2(uRect.z, -uRect.w), uZ), 0.0, 1.0);
}`;

const PLATE_FRAG = `#version 300 es
${COMMON}
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec4 uCrop; uniform float uShow; uniform float uHide; uniform vec2 uShowDir; uniform vec2 uHideDir; uniform float uAlpha;
void main() {
  /* A cut-out is a crop of the photograph it came from, and turns with it. */
  vec2 whole = uCrop.xy + vUv * uCrop.zw;
  float arrived = smoothstep(0.0, 0.05, uShow * 1.55 - turnAt(whole, uShowDir) - 0.5);
  float left = smoothstep(0.0, 0.03, uHide * 1.55 - turnAt(whole, uHideDir));
  float a = arrived * (1.0 - left) * uAlpha;
  if (a < 0.004) discard;
  vec4 c = texture(uTex, vUv);
  /* The torn edge catches the light just before it goes. */
  float lit = smoothstep(-0.09, 0.0, uHide * 1.55 - turnAt(whole, uHideDir)) * step(0.001, uHide);
  o = vec4(c.rgb + lit * 0.3 * c.a, c.a) * a;
}`;

/** Where the cut-out sits in its photograph, from scripts/photo-layers.py. */
export const FIGURE = { left: 0.49955, top: 0.25947, width: 0.38521, height: 0.74053 };
const PHOTO = { a: 2216 / 1416, b: 2204 / 1426 };

type Rect = { x: number; y: number; w: number; h: number }; // centre and half size, in clip space
export type Shot = { in: number; ab: number; bw: number; push: number; leanX: number; leanY: number };

const image = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const el = new Image();
  el.decoding = 'async';
  el.onload = () => resolve(el);
  el.onerror = () => reject(new Error(src));
  el.src = src;
});

export class TurnScene {
  private gl: WebGL2RenderingContext;
  private grains!: WebGLProgram;
  private plate!: WebGLProgram;
  private at = new Map<WebGLProgram, Record<string, WebGLUniformLocation | null>>();
  private vaoGrains!: WebGLVertexArrayObject;
  private vaoPlate!: WebGLVertexArrayObject;
  private tex: Record<string, WebGLTexture> = {};
  private count = 0;
  private cols: number;
  private shot: Shot = { in: 0, ab: 0, bw: 0, push: 0, leanX: 0, leanY: 0 };
  private raf = 0;
  private last = 0;
  private visible = false;
  private dead = false;
  private io: IntersectionObserver;
  private rects: { a: Rect; b: Rect; w: Rect } | null = null;
  onframe: (() => void) | null = null;

  constructor(private canvas: HTMLCanvasElement, private onready: () => void) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl;
    this.cols = innerWidth < 720 ? 180 : 380;
    this.grains = this.link(GRAIN_VERT, GRAIN_FRAG);
    this.plate = this.link(PLATE_VERT, PLATE_FRAG);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(5 / 255, 5 / 255, 5 / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    /* Nothing is fetched or drawn until the scene is a screen away. */
    let asked = false;
    this.io = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible && !asked) { asked = true; void this.load(); }
      this.wake();
    }, { rootMargin: '100% 0px' });
    this.io.observe(canvas);
  }

  private link(vert: string, frag: string) {
    const gl = this.gl;
    const program = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
    const names: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(program, i)!;
      names[info.name] = gl.getUniformLocation(program, info.name);
    }
    this.at.set(program, names);
    return program;
  }

  private async load() {
    try {
      const [talk, room, dark, figure] = await Promise.all(
        ['talk', 'back-room', 'back-dark', 'back-lucas'].map((name) => image(`/images/me/${name}.webp`)),
      );
      await document.fonts.ready;
      if (this.dead) return;
      const gl = this.gl;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      for (const [name, el] of Object.entries({ talk, room, dark, figure })) {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.tex[name] = t;
      }
      this.build();
      this.onready();
      this.wake();
    } catch {
      // A picture is missing: the finished layout in the stylesheet stands.
    }
  }

  /** One grain per cell of the picture, and one place for each in the word. */
  private build() {
    const gl = this.gl;
    const cols = this.cols;
    const rows = Math.round(cols / PHOTO.b);
    const n = cols * rows;
    let state = 5;
    const rnd = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);

    const W = 1200;
    const H = 260;
    const page = document.createElement('canvas');
    page.width = W;
    page.height = H;
    const ink = page.getContext('2d', { willReadFrequently: true })!;
    const family = getComputedStyle(document.body).fontFamily;
    ink.font = `800 200px ${family}`;
    (ink as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '-8px';
    const m = ink.measureText('STEALTH');
    const wide = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
    const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    ink.setTransform(W / wide, 0, 0, H / tall, 0, 0);
    ink.fillText('STEALTH', m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    const dots = ink.getImageData(0, 0, W, H).data;
    const inside: number[] = [];
    for (let i = 0; i < W * H; i++) if (dots[i * 4 + 3] > 128) inside.push(i);
    this.wordAspect = wide / tall;

    const data = new Float32Array(n * 5);
    const order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let i = 0; i < n; i++) {
      const dot = inside[Math.floor(((order[i] + rnd()) / n) * inside.length)];
      data.set([
        ((i % cols) + 0.5 + (rnd() - 0.5) * 0.9) / cols,
        (Math.floor(i / cols) + 0.5 + (rnd() - 0.5) * 0.9) / rows,
        ((dot % W) + rnd()) / W,
        (Math.floor(dot / W) + rnd()) / H,
        rnd(),
      ], i * 5);
    }
    this.count = n;

    const bind = (program: WebGLProgram, buffer: Float32Array, stride: number, parts: readonly (readonly [string, number, number])[]) => {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, buffer, gl.STATIC_DRAW);
      for (const [name, size, offset] of parts) {
        const loc = gl.getAttribLocation(program, name);
        if (loc < 0) continue;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
      }
      return vao;
    };
    this.vaoGrains = bind(this.grains, data, 5, [['aUv', 2, 0], ['aWord', 2, 2], ['aSeed', 1, 4]]);
    this.vaoPlate = bind(this.plate, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2, [['aUv', 2, 0]]);
  }

  private wordAspect = 6;

  private measure() {
    const { canvas, gl } = this;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h || !this.rects) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      const v = w / h;
      /* Both photographs cover the stage. The first is held a little high, the
         second by its top edge and slid sideways until the figure is on it. */
      const cover = (aspect: number) => (aspect > v ? { w: aspect / v, h: 1 } : { w: 1, h: v / aspect });
      const a = cover(PHOTO.a);
      const b = cover(PHOTO.b);
      const middle = (FIGURE.left + FIGURE.width / 2) * 2 - 1;
      const slide = Math.max(1 - b.w, Math.min(b.w - 1, -middle * b.w));
      const half = v > 1 ? 0.86 : 0.84; // the push brings it out to the edges
      const tall = (half / this.wordAspect) * v;
      /* The word stands on the shoulders; on a narrow stage, on the hair. */
      const foot = 1 - 2 * b.h * (v > 1 ? 0.52 : 0.3);
      this.rects = {
        a: { x: 0, y: -(a.h - 1) * 0.35, w: a.w, h: a.h },
        b: { x: slide, y: 1 - b.h, w: b.w, h: b.h },
        w: { x: 0, y: foot + tall, w: half, h: tall },
      };
    }
    return { ratio, rects: this.rects };
  }

  set(shot: Shot) {
    this.shot = shot;
    this.wake();
  }

  /** Where the figure is on the stage now, in CSS px: its box after the camera. */
  figure() {
    const { rects } = this.measure();
    const b = rects.b;
    const z = 0.04;
    const see = (x: number, y: number) => {
      const near = 1 / Math.max(0.12, 1 - z - this.shot.push * (1 + z));
      return [
        (x * (1 - z) * near + this.shot.leanX * (z + 0.12) * 0.09 + 1) / 2 * this.canvas.clientWidth,
        (1 - (y * (1 - z) * near + this.shot.leanY * (z + 0.12) * 0.09)) / 2 * this.canvas.clientHeight,
      ];
    };
    const left = b.x - b.w + 2 * b.w * FIGURE.left;
    const top = b.y + b.h - 2 * b.h * FIGURE.top;
    const [x0, y0] = see(left, top);
    const [x1, y1] = see(left + 2 * b.w * FIGURE.width, top - 2 * b.h * FIGURE.height);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  private wake() {
    if (this.visible && this.count && !this.raf && !this.dead) this.raf = requestAnimationFrame(this.tick);
  }

  /* While it is on screen the dust is alive; off screen it costs nothing. */
  private tick = (now: number) => {
    this.raf = 0;
    if (!this.visible || this.dead) return;
    const box = this.canvas.getBoundingClientRect();
    if (box.bottom > 0 && box.top < innerHeight && now - this.last > 14) {
      this.last = now;
      this.draw(now / 1000);
      this.onframe?.();
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  private draw(time: number) {
    const gl = this.gl;
    const { ratio, rects } = this.measure();
    const s = this.shot;
    const { width, height } = this.canvas;
    gl.clear(gl.COLOR_BUFFER_BIT);
    const begin = (program: WebGLProgram) => {
      gl.useProgram(program);
      const u = this.at.get(program)!;
      gl.uniform1f(u.uPush, s.push);
      gl.uniform2f(u.uLean, s.leanX, s.leanY);
      return u;
    };
    const rect = (u: WebGLUniformLocation | null, r: Rect) => gl.uniform4f(u, r.x, r.y, r.w, r.h);
    const texture = (unit: number, name: string) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[name]);
    };
    const plate = (name: string, r: Rect, z: number, o: { show: number; showDir: [number, number]; hide: number; hideDir: [number, number]; alpha: number; crop?: [number, number, number, number] }) => {
      if (o.alpha <= 0.003 || o.show <= 0 || (o.hide >= 1)) return;
      const u = begin(this.plate);
      texture(0, name);
      gl.uniform1i(u.uTex, 0);
      rect(u.uRect, r);
      gl.uniform1f(u.uZ, z);
      gl.uniform4fv(u.uCrop, o.crop ?? [0, 0, 1, 1]);
      gl.uniform1f(u.uShow, o.show);
      gl.uniform1f(u.uHide, o.hide);
      gl.uniform2fv(u.uShowDir, o.showDir);
      gl.uniform2fv(u.uHideDir, o.hideDir);
      gl.uniform1f(u.uAlpha, o.alpha);
      gl.bindVertexArray(this.vaoPlate);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const grains = (front: number) => {
      const u = begin(this.grains);
      texture(0, 'talk');
      texture(1, 'room');
      gl.uniform1i(u.uTalk, 0);
      gl.uniform1i(u.uRoom, 1);
      rect(u.uRectA, rects.a);
      rect(u.uRectB, rects.b);
      rect(u.uRectW, rects.w);
      gl.uniform1f(u.uIn, s.in);
      gl.uniform1f(u.uAB, s.ab);
      gl.uniform1f(u.uBW, s.bw);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uAspect, width / height);
      gl.uniform1f(u.uSize, Math.max(2.2 * ratio, (width / this.cols) * 0.62));
      gl.uniform1f(u.uFront, front);
      gl.bindVertexArray(this.vaoGrains);
      gl.drawArrays(gl.POINTS, 0, this.count);
    };
    const A: [number, number] = [0.94, 0.34];
    const B: [number, number] = [-0.55, 0.83];
    const I: [number, number] = [-0.3, -0.95];
    const b = rects.b;
    const cut: Rect = {
      x: b.x - b.w + 2 * b.w * (FIGURE.left + FIGURE.width / 2),
      y: b.y + b.h - 2 * b.h * (FIGURE.top + FIGURE.height / 2),
      w: b.w * FIGURE.width,
      h: b.h * FIGURE.height,
    };

    plate('dark', b, -0.4, { show: 1, showDir: A, hide: 0, hideDir: B, alpha: Math.min(1, s.bw * 1.6) * 0.42 });
    plate('room', b, -0.22, { show: s.ab, showDir: A, hide: s.bw, hideDir: B, alpha: 1 });
    plate('talk', rects.a, 0, { show: s.in, showDir: I, hide: s.ab, hideDir: A, alpha: 1 });
    grains(0);
    plate('figure', cut, 0.04, { show: s.ab, showDir: A, hide: 0, hideDir: B, alpha: 1, crop: [FIGURE.left, FIGURE.top, FIGURE.width, FIGURE.height] });
    grains(1);
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
