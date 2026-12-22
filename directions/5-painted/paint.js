// The brush engine. Every mark on the page is one instanced ribbon: a quadratic curve with bristles,
// a paint load that runs out, and a height that is lit from the side afterwards.
const F = 16; // floats per stroke: x0 y0 cx cy | x1 y1 w seed | r g b dry | t0 dt kind clip
export const STRIDE = F;
const SEG = 10;

const NOISE = 512;
function noiseTexture() { // R tooth of the paper, G bristles, B slow blotches, A specks. Tiles.
  const n = NOISE, out = new Uint8Array(n * n * 4); let s = 1234567;
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const blur = (src, r) => { // box blur x3 with wrap, separable
    let a = src, b = new Float32Array(n * n);
    for (let k = 0; k < 3; k++) for (const [dx, dy] of [[1, n], [n, 1]]) {
      for (let j = 0; j < n; j++) { let sum = 0; const at = (i) => a[j * dy + ((i + n) % n) * dx]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < n; i++) { b[j * dy + i * dx] = sum; sum += at(i + r + 1) - at(i - r); } }
      const t = a === src ? new Float32Array(n * n) : a; a = b; b = t; const q = 1 / (2 * r + 1); for (let i = 0; i < a.length; i++) a[i] *= q;
    }
    return a;
  };
  const make = (r) => { const f = new Float32Array(n * n); for (let i = 0; i < f.length; i++) f[i] = rnd(); return r ? blur(f, r) : f; };
  const level = (f) => { let m = 0, v = 0; for (const x of f) m += x; m /= f.length; for (const x of f) v += (x - m) ** 2; v = Math.sqrt(v / f.length); for (let i = 0; i < f.length; i++) f[i] = Math.min(1, Math.max(0, 0.5 + (f[i] - m) / v * 0.2)); return f; };
  const a = level(make(1)), b = level(make(4)), c = level(make(14)), g1 = level(make(1)), g2 = level(make(5)), d = level(make(40));
  for (let i = 0; i < n * n; i++) { out[i * 4] = 255 * (a[i] * 0.5 + b[i] * 0.3 + c[i] * 0.2); out[i * 4 + 1] = 255 * (g1[i] * 0.55 + g2[i] * 0.45); out[i * 4 + 2] = 255 * (c[i] * 0.4 + d[i] * 0.6); out[i * 4 + 3] = 255 * rnd(); }
  return out;
}

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c; layout(location=4) in vec4 d;
uniform vec2 res; uniform vec3 xf; uniform float t; uniform vec4 wave; uniform float minW; uniform float dpr;
out vec2 uv; flat out vec4 col; flat out vec4 par; flat out vec2 kc; out vec2 pic;
void main(){
  float g = d.y <= 0. ? 2. : (t - d.x) / d.y;
  if (g <= 0.) { gl_Position = vec4(2.,2.,2.,1.); uv=vec2(0.); col=vec4(0.); par=vec4(0.); kc=vec2(0.); pic=vec2(0.); return; }
  g = g >= 1. ? 2. : 1.-(1.-g)*(1.-g);
  vec2 p0 = a.xy, p1 = a.zw, p2 = b.xy;
  float s = q.x, k = 1.-s;
  vec2 p = k*k*p0 + 2.*k*s*p1 + s*s*p2;
  vec2 tan_ = 2.*k*(p1-p0) + 2.*s*(p2-p1); float tl = length(tan_); tan_ = tl > 1e-6 ? tan_/tl : vec2(1.,0.);
  float len = length(p1-p0)+length(p2-p1); len = mix(len, length(p2-p0), .4);
  float W = max(b.z*xf.z, minW), L = len*xf.z;
  float tp = smoothstep(46.*dpr, 9.*dpr, W); float prof = mix(1., sqrt(max(0.,1.-pow(abs(2.*s-1.),2.4))), tp);
  vec2 px = p*xf.z + xf.xy + (q.y*W*.5*prof)*vec2(-tan_.y, tan_.x) + tan_*(s*2.-1.)*W*.34;
  if (d.z > 1.5 && d.z < 2.5) { float h = exp(-pow((px.x-wave.x)/wave.z,2.)) ; px.y -= h*wave.y*(.5+.5*fract(b.w*7.3))*W; }
  pic = (px-xf.xy)/xf.z;
  gl_Position = vec4(px/res*2.-1., 0., 1.); gl_Position.y = -gl_Position.y;
  uv = vec2(s, q.y); col = c; par = vec4(b.w, L+W*.68, W, g); kc = d.zw;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 uv; flat in vec4 col; flat in vec4 par; flat in vec2 kc; in vec2 pic;
uniform sampler2D N; uniform sampler2D S; uniform sampler2D C; uniform vec2 res; uniform vec4 sbox; uniform vec3 xf; uniform vec3 coat; uniform float dpr; uniform vec4 rim; uniform vec3 tear;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){
  float seed = par.x, L = par.y, W = par.z, dry = col.a;
  float s = uv.x*L, n = uv.y*W*.5; vec2 fc = gl_FragCoord.xy/dpr;
  float pitch = clamp(W*.055/dpr, 1.1, 7.)*8.*dpr, streak = clamp(L*.9, 60.*dpr, 900.*dpr)*8.;
  float br = texture(N, vec2(s/streak + seed*3.7, n/pitch/64.*8. + seed*17.)).g;
  float bl = texture(N, vec2(s/(W*5.+60.) + seed, n/(W*4.+40.) + seed*5.)).b;
  float tooth = texture(N, fc/390.).r;
  float front = par.w - (1.-br)*min(.5, W*.8/L)*1.3 ;
  if (par.w < 1.5 && uv.x > front) discard;
  // sides: a little ragged, following the bristles; ends: bristles lift one by one
  float edge = (1.-abs(uv.y))*W*.5 - (br*.75+tooth*.4)*min(W*.10, 9.*dpr);
  float e0 = s - (1.-br)*min(W*.42, 60.*dpr)*.8, e1 = (L-s) - br*min(W*.55, 90.*dpr);
  edge = min(edge, min(e0, e1));
  float a = clamp(edge + .5, 0., 1.);
  float run = uv.x*uv.x*(.10+dry*.35);
  // paint runs out where the paper stays bare: rim = left, top, right, bottom; tear = how long the loose ends are
  vec2 pc = vec2(fc.x, res.y/dpr-fc.y); float dg = texture(N, vec2(pc.x/2600., pc.y/150.)).g*.7 + texture(N, vec2(pc.x/900.+.4, pc.y/60.)).b*.3, row = texture(N, vec2(pc.x/9000., pc.y/170.+.3)).g*.75 + texture(N, vec2(.7, pc.y/900.)).b*.35;
  float ov = max(max(rim.y-pc.y, pc.y-rim.w)/tear.y + (dg-.5)*1.5, max(rim.x-pc.x, pc.x-rim.z)/tear.x + (row-.5)*1.7); if (tear.z > .5 && kc.y > .5) ov = max(pc.y-rim.w, -1e4)/tear.y + (dg-.5)*1.5;
  float out_ = smoothstep(-.28, .28, ov);
  float d = dry*.95 + run - .06 + out_*out_*1.15;
  float ink = br*.5 + tooth*.5 + (bl-.5)*.25;
  a *= smoothstep(d-.09, d+.07, ink);
  if (kc.y > .5) { vec2 suv = (pic - sbox.xy)/sbox.zw; float sd = texture(S, suv).r + (tooth-.5)*.035; a *= smoothstep(.492, .506, sd); }
  if (a < .004) discard;
  vec3 rgb = col.rgb;
  if (kc.x > .5 && kc.x < 1.5) { float m = texture(C, vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)/res).a; rgb = mix(coat, vec3(.985,.965,.92), m); }
  bool coatk = kc.x > 2.5;
  rgb += ((br-.5)*vec3(.12,.10,.085) + (bl-.5)*vec3(.05,.045,.05)) * (coatk ? .42 : 1.);
  float ridge = smoothstep(min(W*.16, 7.*dpr), 0., edge);
  float h = (.18 + .4*br + .3*ridge) * (1.-dry*.55) * (1.-.45*uv.x) * (coatk ? .55 : .34 + .4*smoothstep(8.*dpr, 50.*dpr, W));
  if (coatk) { float sp = texture(N, fc/233.).r*.6 + texture(N, fc.yx/171.).r*.4; a *= smoothstep(.165+dry*.3, .215+dry*.3, sp); }
  o0 = vec4(clamp(rgb,0.,1.)*a, a); o1 = vec4(h*a, 0., 0., a);
}`;
const QVS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0.,1.); }`;
const LIGHT = `#version 300 es
precision highp float; uniform sampler2D A; uniform sampler2D H; uniform sampler2D N; uniform vec2 L; uniform float dpr; uniform vec2 res; out vec4 o;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = ivec2(res)-1;
  vec4 ca = texelFetch(A,p,0); vec3 c = ca.rgb/max(ca.a,.01); float tooth = texture(N, gl_FragCoord.xy/dpr/390.).r;
  #define h(x,y) texelFetch(H, clamp(p+ivec2(x,y),ivec2(0),m),0).r
  vec2 g = vec2(h(1,0)-h(-1,0), h(0,1)-h(0,-1)) + .5*vec2(h(2,1)-h(-2,-1), h(-1,2)-h(1,-2));
  vec2 tg = vec2(dFdx(tooth), dFdy(tooth));
  float d = dot(-g, L)*1.15 + dot(-tg, L)*.28;
  d = clamp(d, -.42, .5);
  c = d > 0. ? c + (vec3(1.,.97,.9)-c*.55)*d*.62 : c*(1.+d*.85);
  o = vec4(c*ca.a, ca.a); }`;
const COPY = `#version 300 es
precision highp float; uniform sampler2D A; uniform sampler2D H; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); o0 = texelFetch(A,p,0); o1 = texelFetch(H,p,0); }`;

export class Paint {
  constructor(canvas, dpr, alpha = true) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.dpr = dpr; 
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.stroke = prog(VS, FS); this.light = prog(QVS, LIGHT); this.copyP = prog(QVS, COPY);
    this.noise = this.tex(NOISE, NOISE, gl.RGBA8, gl.RGBA, noiseTexture(), true);
    this.white = this.tex(1, 1, gl.RGBA8, gl.RGBA, new Uint8Array([255, 255, 255, 0]));
    const q = new Float32Array((SEG + 1) * 4); for (let i = 0; i <= SEG; i++) q.set([i / SEG, -1, i / SEG, 1], i * 4);
    this.ribbon = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ribbon); gl.bufferData(gl.ARRAY_BUFFER, q, gl.STATIC_DRAW);
    this.empty = gl.createVertexArray();
  }
  tex(w, h, int, fmt, data, tile) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, tile ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wr = tile ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); if (tile) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  imageTex(img, alpha) { const gl = this.gl, t = this.tex(1, 1, gl.RGBA8, gl.RGBA, null); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, alpha ? gl.RGBA8 : gl.R8, alpha ? gl.RGBA : gl.RED, gl.UNSIGNED_BYTE, img); return t; }
  /** a sheet: colour and height, w x h css pixels */
  sheet(w, h) { const gl = this.gl, W = Math.max(1, Math.round(w * this.dpr)), H = Math.max(1, Math.round(h * this.dpr)), f = gl.createFramebuffer(), c = this.tex(W, H, gl.RGBA8, gl.RGBA, null), hh = this.tex(W, H, gl.R8, gl.RED, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, hh, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); const s = { f, c, h: hh, w: W, H }; this.clear(s, [0, 0, 0], 0); return s; }
  drop(s) { const gl = this.gl; gl.deleteFramebuffer(s.f); gl.deleteTexture(s.c); gl.deleteTexture(s.h); }
  /** strokes: Float32Array, F per stroke, sorted by t0 when timed */
  batch(data, dynamic) {
    const gl = this.gl, b = { data, n: data.length / F, buf: gl.createBuffer(), vao: gl.createVertexArray() };
    gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ribbon); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    this.point(b, 0); gl.bindVertexArray(null); return b;
  }
  point(b, first) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); for (let i = 1; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, first * F * 4 + (i - 1) * 16); gl.vertexAttribDivisor(i, 1); } }
  update(b, from, n) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, from * F * 4, b.data, from * F, n * F); }
  free(b) { this.gl.deleteBuffer(b.buf); this.gl.deleteVertexArray(b.vao); }
  target(s) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, s.w, s.H); }
  clear(i, c, a = 1) { const gl = this.gl; this.target(i); gl.clearBufferfv(gl.COLOR, 0, [...c, a]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); }
  copy(from, to) { const gl = this.gl; this.target(to); gl.disable(gl.BLEND); gl.useProgram(this.copyP.p); this.bind(0, from.c, this.copyP.u.A); this.bind(1, from.h, this.copyP.u.H); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  bind(u, t, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, u); }
  /** draw strokes [from, to) of a batch at time t into buffer i */
  draw(i, b, { t = 1e9, from = 0, to = b.n, x = 0, y = 0, s = 1, sdf, sbox = [0, 0, 1, 1], coat = [0, 0, 0], coatTex, wave = [0, 0, 1, 0], minW = 0, rim = [-1e6, -1e6, 1e6, 1e6], tear = [40, 40, 0] } = {}) {
    if (to <= from) return; const gl = this.gl, { p, u } = this.stroke; this.target(i); gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.bind(0, this.noise, u.N); this.bind(1, sdf || this.white, u.S); this.bind(2, coatTex || this.white, u.C);
    gl.uniform2f(u.res, i.w, i.H); gl.uniform3f(u.xf, x * this.dpr, y * this.dpr, s * this.dpr); gl.uniform1f(u.t, t); gl.uniform4fv(u.sbox, sbox); gl.uniform3fv(u.coat, coat); gl.uniform1f(u.dpr, this.dpr); gl.uniform1f(u.minW, minW * this.dpr);
    gl.uniform4fv(u.rim, rim); gl.uniform3fv(u.tear, tear); gl.uniform4f(u.wave, wave[0] * this.dpr, wave[1], wave[2] * this.dpr, 0);
    gl.bindVertexArray(b.vao); if (from) this.point(b, from); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, to - from); if (from) this.point(b, 0);
  }
  /** light the sheet and copy it (or one rectangle of it, css pixels) into a 2d canvas */
  present(s, ctx, r, lx = -0.7, ly = 0.72) {
    const gl = this.gl, { p, u } = this.light, c = this.canvas, d = this.dpr; if (c.width < s.w || c.height < s.H) { c.width = Math.max(c.width, s.w); c.height = Math.max(c.height, s.H); }
    let x = 0, y = 0, w = s.w, h = s.H; if (r) { x = Math.max(0, Math.floor(r[0] * d)); y = Math.max(0, Math.floor(r[1] * d)); w = Math.min(s.w, Math.ceil(r[2] * d)) - x; h = Math.min(s.H, Math.ceil(r[3] * d)) - y; if (w <= 0 || h <= 0) return; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, s.w, s.H); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, s.H - y - h, w, h); gl.disable(gl.BLEND); gl.useProgram(p); this.bind(0, s.c, u.A); this.bind(1, s.h, u.H); this.bind(2, this.noise, u.N); gl.uniform2f(u.L, lx, ly); gl.uniform1f(u.dpr, d); gl.uniform2f(u.res, s.w, s.H); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    ctx.clearRect(x, y, w, h); ctx.drawImage(c, x, c.height - s.H + y, w, h, x, y, w, h);
  }
}

export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** one flat coat over everything: a few huge strokes, then a dry second pass that breaks the bands, then flecks.
 *  bands come back so the type can be wiped off by the same strokes */
export function coat(W, H, c, { at = 0, span = 1, seed = 1, n = 0, angle = 0, flecks = 90, paper = '#EFE4CF' } = {}) {
  const r = rng(seed), out = [], col = hex(c), pap = hex(paper), bands = []; n ||= Math.max(4, Math.round(H / Math.max(210, W * 0.1))); const w = H / n * 1.42, W0 = Math.min(W, 1800), sl = Math.tan(angle);
  const put = (x0, y0, x1, y1, x2, y2, w, c, dry, t, dt, k) => out.push(x0, y0, x1, y1, x2, y2, w, r(), c[0], c[1], c[2], dry, t, dt, k, 0);
  const tint = (a) => { const j = (r() - 0.5) * a; return col.map((v) => Math.min(1, Math.max(0, v + j + (r() - 0.5) * a * 0.4))); };
  const order = [...Array(n).keys()];
  for (const i of order) { const L = (i + seed) % 2 === 0, y = (i + 0.5) / n * H, o = w * 0.5, b = (r() - 0.5) * w * 0.35, t = at + span * 0.72 * i / n * 0.8, dt = span * (0.72 / n * 2.1), y0 = y - sl * W / 2 + (r() - 0.5) * w * 0.1, y1 = y + sl * W / 2 + (r() - 0.5) * w * 0.1;
    const a = L ? [-o, y0, W / 2, y + b, W + o * 2.4, y1] : [W + o, y1, W / 2, y + b, -o * 2.4, y0]; put(...a, w, tint(0.012), 0, t, dt, 3); bands.push({ a, w, t, dt }); }
  const m = Math.round(W * H / 62000); for (let i = 0; i < m; i++) { const x = r() * W, y = r() * H, a = angle + (r() - 0.5) * 1.1 + (r() < 0.5 ? Math.PI : 0), l = W0 * (0.05 + r() * 0.09), dx = Math.cos(a) * l, dy = Math.sin(a) * l, b = (r() - 0.5) * l * 0.4; put(x - dx, y - dy, x - b * Math.sin(a), y + b * Math.cos(a), x + dx, y + dy, w * (0.22 + r() * 0.3), tint(0.03), 0.34 + r() * 0.2, at + span * (0.5 + 0.42 * (y / H * 0.6 + r() * 0.4)), span * 0.08, 3); }
  for (let i = 0; i < flecks; i++) { const x = r() * W, y = r() * H, a = r() * 6.3, l = 1 + r() * r() * 9; put(x, y, x + l, y + l * 0.3, x + Math.cos(a) * l * 1.6, y + Math.sin(a) * l * 1.6, 1.2 + r() * 2.6, r() < 0.8 ? pap : col.map((v) => v * 0.55), 0.1, at + span * (0.86 + 0.12 * r()), span * 0.02, 0); }
  const rows = []; for (let i = 0; i < out.length; i += F) rows.push(out.slice(i, i + F)); rows.sort((a, b) => a[12] - b[12]);
  return { data: new Float32Array(rows.flat()), bands };
}
/** planned painting: 20 bytes per stroke, see brush.py. Returns strokes in picture space (height = 1) */
export async function load(name, at = 0, span = 1, grow = 0.05) {
  const [buf, img] = await Promise.all([fetch(new URL(`data/${name}.bin`, import.meta.url)).then((r) => r.arrayBuffer()), fetch(new URL(`data/${name}-sdf.webp`, import.meta.url)).then((r) => r.ok ? r.blob() : null).then((b) => b && createImageBitmap(b, { colorSpaceConversion: 'none' }))]);
  const v = new DataView(buf), n = v.getUint32(0, true), w = v.getUint16(4, true), h = v.getUint16(6, true), out = new Float32Array(n * F), r = rng(5), layers = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = 8 + i * 20, k = i * F; for (let j = 0; j < 6; j++) out[k + j] = v.getUint16(o + j * 2, true) / 65535 * 2.5 - 0.25;
    out[k + 6] = v.getUint16(o + 12, true) / 65535; out[k + 7] = r(); for (let j = 0; j < 3; j++) out[k + 8 + j] = v.getUint8(o + 14 + j) / 255; out[k + 11] = v.getUint8(o + 17) / 255;
    out[k + 15] = v.getUint8(o + 18); layers[i] = v.getUint8(o + 19);
  }
  // big brushes are few and slow, small ones many and fast: time runs with the square root of the amount in each layer
  const count = new Array(16).fill(0); for (const l of layers) count[l]++; const cost = count.map((c) => Math.pow(c, 0.45)), tot = cost.reduce((a, b) => a + b); let acc = 0; const start = cost.map((c) => { const s = acc; acc += c / tot; return s; }), seen = new Array(16).fill(0);
  for (let i = 0; i < n; i++) { const l = layers[i], k = i * F; out[k + 12] = at + span * (1 - grow) * (start[l] + cost[l] / tot * (seen[l]++ / count[l])); out[k + 13] = span * grow; }
  return { data: out, n, aspect: w / h, img, layers };
}
