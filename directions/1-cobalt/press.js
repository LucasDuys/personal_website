// The press. One WebGL context prints every picture of the page; each print is a plain canvas that sits in the layout
// and scrolls with it, so scrolling costs nothing. A print is only pressed again when its dots move.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes; uniform float uPitch;
`;
const TONE = `
struct Pic { vec4 rect; vec4 k; vec2 act; vec4 fade; };   // k: mode (0 none, 1 tone, 2 relief), invert, lod, gain
uniform Pic uPic; uniform sampler2D uTone; uniform vec3 uLight; // xy px, z depth px
float toneOf(Pic p, sampler2D t, vec2 at, float lodBias){
  if (p.k.x < .5) return 0.;
  vec2 uv = (at - p.rect.xy) / p.rect.zw;
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 0.;
  vec4 s = textureLod(t, uv, max(0., p.k.z - lodBias));
  if (p.k.x < 1.5) { float v = mix(s.r, s.g, uv.x < .5 ? p.act.x : p.act.y); return clamp((p.k.y > .5 ? 1. - v : v) * p.k.w, 0., 1.) * smoothstep(p.fade.x, p.fade.y, at.x) * smoothstep(p.fade.z, p.fade.w, at.y); }
  float m = smoothstep(.04, .16, s.b); if (m <= 0.) return 0.;
  vec2 n = s.rg * 2. - 1.; float nz = sqrt(max(0., 1. - dot(n, n))), alb = clamp((s.b - .157) / .843, 0., 1.);
  vec3 l = normalize(vec3((uLight.xy - at) / p.rect.w, uLight.z));
  float dif = max(0., dot(vec3(n, nz), l)), rim = pow(1. - nz, 2.5) * smoothstep(.02, .22, alb);
  float body = p.k.w > .5 ? alb * (.42 + .75 * dif) + rim * (.15 + .8 * max(0., dot(n, l.xy))) : alb * (.05 + 1.08 * dif) + rim * (.24 + 1.1 * max(0., dot(n, l.xy)));
  return clamp(body * m, 0., 1.);
}
bool covers(Pic p, sampler2D t, vec2 at){ vec2 uv = (at - p.rect.xy) / p.rect.zw; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return false; return at.x > p.fade.y && at.y > p.fade.w; }
float rad(float t, float pitch){ return pitch * .6 * sqrt(t); }
`;

const DOT_V = HEAD + TONE + `
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in float aSeed; // x, y, radius, ink
uniform vec3 uInk[2]; uniform sampler2D uForce; uniform vec4 uRing[4], uLens; uniform vec2 uOrigin; uniform float uP, uReach, uFlight;
out vec2 v; flat out float vR; flat out vec3 vC;
void main(){
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  float d = mix(length(aB.xy - uOrigin) / uReach, aSeed, .12), q = clamp((uP * 1.45 - d) / .45, 0., 1.), e = 1. - pow(1. - q, 3.);
  float base = aB.z < 0. ? max(aB.z < -1.5 ? 0. : uPitch * .085, rad(toneOf(uPic, uTone, aB.xy, 0.), uPitch)) : aB.z;
  float r = mix(aA.z < 0. ? 0. : aA.z, base, max(aA.z, aB.z) > uPitch * 1.2 ? e * e * e : e);
  vec2 go = aB.xy - aA.xy, pos = mix(aA.xy, aB.xy, e) + vec2(-go.y, go.x) * sin(3.14159265 * e) * uFlight * (.4 + aSeed * .6);
  vec3 f = texture(uForce, pos / uRes).xyz; float live = step(.3, r); pos += f.xy; r += live * min(r * .3 + uPitch * .06, uPitch * .2) * f.z;
  for (int i = 0; i < 4; i++) { vec4 g = uRing[i]; if (g.w <= 0.) continue; vec2 c = pos - g.xy; float D = length(c) + .001, x = (D - g.z) / (uPitch * 9.), k = exp(-x * x) * g.w; pos += c / D * k * uPitch * 1.5; r += live * k * min(r * .8 + uPitch * .1, uPitch * .42); }
  if (uLens.w > .5 && length(aB.xy - uLens.xy) < uLens.z && covers(uPic, uTone, aB.xy)) r = 0.;
  if (r < .05) { gl_Position = vec4(2., 2., 0., 1.); return; }
  vC = uInk[int(q < .5 ? aA.w : aB.w)]; vR = r; v = corner * (r + 1.); pos += v; gl_Position = vec4(pos.x / uRes.x * 2. - 1., 1. - pos.y / uRes.y * 2., 0., 1.);
}`;
const DOT_F = `#version 300 es
precision highp float; in vec2 v; flat in float vR; flat in vec3 vC; out vec4 o;
void main(){ float a = clamp(vR - length(v) + .5, 0., 1.) * min(1., vR * vR * 3.2); if (a <= 0.) discard; o = vec4(vC, 1.) * a; }`;

// the lens: the same grid cut in 4, then in 16, then the photo itself
const LENS_V = HEAD + `uniform vec4 uLens; out vec2 vP; void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., pos = uLens.xy + c * (uLens.z + uPitch); vP = pos; gl_Position = vec4(pos.x / uRes.x * 2. - 1., 1. - pos.y / uRes.y * 2., 0., 1.); }`;
const LENS_F = HEAD + TONE + `in vec2 vP; uniform vec4 uLens; uniform vec2 uGrid; uniform sampler2D uPhoto; uniform vec3 uInk[2]; uniform float uRelit; out vec4 o;
void main(){
  vec2 rel = vP - uGrid; float p = uPitch; vec2 c = (floor(rel / p) + .5) * p; if (length(c + uGrid - uLens.xy) >= uLens.z || !covers(uPic, uTone, c + uGrid)) discard;
  p *= .5; c = (floor(rel / p) + .5) * p; int lvl = 1;
  if (length(c + uGrid - uLens.xy) < uLens.z * .74) { p *= .5; c = (floor(rel / p) + .5) * p; lvl = 2; if (length(c + uGrid - uLens.xy) < uLens.z * .54) lvl = 3; }
  vec4 R = uPic.rect; vec2 at = lvl == 3 ? vP : c + uGrid, uv = (at - R.xy) / R.zw; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) discard;
  bool lit = uPic.k.x > 1.5; float t = toneOf(uPic, uTone, at, lvl == 3 ? 9. : float(lvl));
  if (lvl == 1) { if (lit && textureLod(uTone, uv, 0.).b < .1) t = dot(textureLod(uPhoto, uv, 2.).rgb, vec3(.21, .72, .07)) * .8; float r = max(p * .085, rad(t, p)), a = clamp(r - length(rel - c) + .5, 0., 1.) * min(1., r * r * 3.2); o = vec4(uInk[0], 1.) * a; return; }
  vec4 s = textureLod(uPhoto, uv, lvl == 3 ? 0. : 1.); if (lit) s.rgb += (1. - s.rgb) * t * uRelit * smoothstep(.45, .5, uv.y); o = vec4(s.rgb, 1.);
}`;

const FW = 48, FH = 32;
export function createPress() {
  const sheet = document.createElement('canvas'), gl = sheet.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const compile = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const dot = compile(DOT_V, DOT_F), lens = compile(LENS_V, LENS_F); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const texture = (src, mip = true) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return Object.assign(t, { w: src.width, h: src.height });
  };
  const blank = texture(new ImageData(1, 1), false), bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t || blank); gl.uniform1i(loc, unit); };

  // canvas: a <canvas> in the page. o: ink, mode, invert, gain, tone, photo, rect, act, fade, p, origin, flight
  function print(canvas, o) {
    const ctx = canvas.getContext('2d'), P = Object.assign({ canvas, W: 0, H: 0, N: 0, pitch: 8, p: 1, act: [0, 0], fade: null, flight: 0, rings: [], light: [0, 0, .4], lens: { x: 0, y: 0, r: 0 }, energy: 0 }, o);
    const buf = [0, 0, 0].map(() => gl.createBuffer()), vao = gl.createVertexArray(), force = new Float32Array(FW * FH * 4), vel = new Float32Array(FW * FH * 2), ft = gl.createTexture(), ring = new Float32Array(16);
    gl.bindTexture(gl.TEXTURE_2D, ft); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, FW, FH); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    P.size = (w, h, dpr, pitch) => { P.dpr = dpr; P.W = canvas.width = Math.max(1, Math.round(w * dpr)); P.H = canvas.height = Math.max(1, Math.round(h * dpr)); P.pitch = Math.max(3, Math.round(pitch * dpr)); P.grid = [0, 0]; };
    // to: list of [x, y, r, ink]; from: the same dots before they fall into place
    P.dots = (to, from) => {
      const n = P.N = to.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), S = new Float32Array(n); let s = 7; for (let i = 0; i < n; i++) { B.set(to[i], i * 4); A.set(from ? from[i] : to[i], i * 4); s = (s * 16807) % 2147483647; S[i] = s / 2147483647; }
      gl.bindVertexArray(vao); [A, B, S].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf[i]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i < 2 ? 4 : 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i, 1); });
    };
    P.cells = (skip, r = -1) => { const o = [], p = P.pitch, C = Math.ceil(P.W / p), R = Math.ceil(P.H / p); P.grid = [Math.floor((P.W - C * p) / 2), P.anchor === 'top' ? 0 : P.H - R * p]; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const X = P.grid[0] + (x + .5) * p, Y = P.grid[1] + (y + .5) * p; if (!skip || !skip(X, Y)) o.push([X, Y, r, 0]); } return o; };
    P.push = (dt, ptr) => { // a spring per cell, pushed and turned by the hand
      const on = ptr.on; if (!on && P.energy < 1e-3) return; P.energy = 0; dt = Math.min(dt, 1 / 30); const { W, H, pitch } = P, s = pitch * 15, damp = Math.exp(-6.5 * dt), sp = Math.hypot(ptr.vx, ptr.vy);
      for (let y = 0, i = 0; y < FH; y++) for (let x = 0; x < FW; x++, i++) {
        const dx = (x + .5) / FW * W - ptr.x, dy = (y + .5) / FH * H - ptr.y, g = on * Math.exp(-(dx * dx + dy * dy) / (2 * s * s)), a = i * 2, b = i * 4, tw = g * (2.6 + Math.min(4, sp / 500)) * 8.4 * pitch / s;
        vel[a] = (vel[a] + (-dy * tw + ptr.vx * g * 5.2 - force[b] * 95) * dt) * damp; vel[a + 1] = (vel[a + 1] + (dx * tw + ptr.vy * g * 5.2 - force[b + 1] * 95) * dt) * damp;
        force[b] += vel[a] * dt; force[b + 1] += vel[a + 1] * dt; force[b + 2] += (g * 1.05 - force[b + 2]) * (1 - Math.exp(-(g > force[b + 2] ? 14 : 3.2) * dt)); P.energy = Math.max(P.energy, Math.abs(vel[a]) * .1, Math.abs(vel[a + 1]) * .1, force[b + 2]);
      }
      if (P.energy < 1e-3 && !on) { force.fill(0); vel.fill(0); } gl.bindTexture(gl.TEXTURE_2D, ft); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, FH, gl.RGBA, gl.FLOAT, force);
    };
    P.press = () => {
      const { W, H, pitch } = P, L = P.lens; if (sheet.width < W || sheet.height < H) { sheet.width = Math.max(sheet.width, W); sheet.height = Math.max(sheet.height, H); }
      const common = (Q) => { const t = P.tone, r = P.rect || [0, 0, 1, 1]; gl.useProgram(Q.p); gl.uniform2f(Q.u.uRes, W, H); gl.uniform1f(Q.u.uPitch, pitch); gl.uniform4f(Q.u['uPic.rect'], ...r); gl.uniform4f(Q.u['uPic.k'], t && P.rect ? P.mode : 0, P.invert ? 1 : 0, t ? Math.max(0, Math.log2(pitch * t.w / r[2])) : 0, P.gain ?? (P.mode === 2 ? 0 : 1)); gl.uniform2f(Q.u['uPic.act'], ...P.act); gl.uniform4f(Q.u['uPic.fade'], ...(P.fade || [-2, -1, -2, -1])); gl.uniform3f(Q.u.uLight, ...P.light); gl.uniform3fv(Q.u.uInk, P.ink.flat()); bind(0, t, Q.u.uTone); };
      gl.viewport(0, sheet.height - H, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, sheet.height - H, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const o = P.origin || [W / 2, H / 2], on = L.r > pitch * 2 && P.photo; common(dot); const u = dot.u; bind(2, ft, u.uForce); ring.fill(0); P.rings.forEach((g, j) => ring.set([g.x, g.y, g.r, g.a], j * 4));
      gl.uniform4fv(u.uRing, ring); gl.uniform4f(u.uLens, L.x, L.y, L.r, on ? 1 : 0); gl.uniform2f(u.uOrigin, ...o); gl.uniform1f(u.uP, P.p); gl.uniform1f(u.uFlight, P.flight); gl.uniform1f(u.uReach, Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map((c) => Math.hypot(c[0] - o[0], c[1] - o[1]))));
      gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.N);
      if (on) { common(lens); const v = lens.u; bind(3, P.photo, v.uPhoto); gl.uniform4f(v.uLens, L.x, L.y, L.r, 1); gl.uniform2f(v.uGrid, ...P.grid); gl.uniform1f(v.uRelit, P.gain ? 0 : .45); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      ctx.globalCompositeOperation = 'copy'; ctx.drawImage(sheet, 0, 0, W, H, 0, 0, W, H);
    };
    return P;
  }
  return { gl, texture, print };
}
