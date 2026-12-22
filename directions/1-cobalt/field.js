// One halftone screen for the whole page. Every dot is one instance that owns a home cell on the grid
// and a place (x, y, radius, ink) in each scene; the shader moves it between two scenes A and B.
const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes, uOrigin; uniform float uPitch, uP, uReach, uFlood, uJit;
const float BAND = .42;
float wave(vec2 p, float seed){ float d = mix(length(p - uOrigin) / uReach, seed, uJit); return clamp((uP * (1. + BAND) - d) / BAND, 0., 1.); }
`;
const TONE = `
struct Pic { vec4 rect; vec4 k; vec2 act; vec4 fade; };   // k: mode (0 none, 1 tone, 2 relief), invert, lod, gain
uniform Pic uPicA, uPicB; uniform sampler2D uToneA, uToneB; uniform vec3 uLight; // xy px, z depth px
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
const QUAD = `vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;`;
const place = `gl_Position = vec4(pos.x / uRes.x * 2. - 1., 1. - pos.y / uRes.y * 2., 0., 1.);`;

const DOT_V = COMMON + TONE + `
layout(location=0) in vec2 aHome; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in float aSeed;
uniform vec3 uInkA[3], uInkB[3]; uniform sampler2D uForce; uniform vec4 uRing[4]; uniform vec4 uLens; uniform float uIntro, uFlight; uniform vec4 uKeepA, uKeepB;
float outside(vec4 k, vec2 p){ vec2 d = max(k.xy - p, p - k.zw); return smoothstep(0., uPitch * 1.5, max(d.x, d.y)); }
out vec2 v; flat out float vR; flat out vec3 vC;
void main(){ ${QUAD}
  float q = wave(aA.xy, aSeed), back = step(.5, q);
  float rA = aA.z < 0. ? max(aA.z < -1.5 ? 0. : uPitch * .085, rad(toneOf(uPicA, uToneA, aHome, 0.), uPitch)) : aA.z;
  float rB = aB.z < 0. ? max(aB.z < -1.5 ? 0. : uPitch * .085, rad(toneOf(uPicB, uToneB, aHome, 0.), uPitch)) : aB.z;
  float e, r, tiny = uPitch * .13;
  if (uFlood > .5) {
    e = smoothstep(.46, 1., q); e = e * e * (3. - 2. * e);
    float g = smoothstep(.55, 1., q); if (rB > uPitch) g = g * g * g;
    r = q < .5 ? mix(rA, min(rA, tiny), smoothstep(.2, .5, q)) : mix(min(rB, tiny), rB, g);
  } else {
    e = q * q * (3. - 2. * q); float g = max(rA, rB) > uPitch ? (rB > rA ? e * e * e : 1. - pow(1. - e, 3.)) : e;
    r = mix(rA, rB, g);
  }
  int ia = int(aA.w), ib = int(aB.w);
  vC = back > .5 ? uInkB[ib] : uInkA[ia];
  vec2 go = aB.xy - aA.xy; float len = length(go), mid = sin(3.14159265 * e);
  vec2 pos = mix(aA.xy, aB.xy, e) + vec2(-go.y, go.x) * mid * uFlight * (.35 + aSeed * .65) * smoothstep(0., uPitch * 3., len);
  // the hand: a slow swirl kept in a small force map, plus rings from a press
  vec3 f = texture(uForce, pos / uRes).xyz; pos += f.xy; float live = step(.3, r); r += live * min(r * .3 + uPitch * .06, uPitch * .2) * f.z;
  for (int i = 0; i < 4; i++) { vec4 g = uRing[i]; if (g.w <= 0.) continue; vec2 d = pos - g.xy; float D = length(d) + .001, x = (D - g.z) / (uPitch * 9.), k = exp(-x * x) * g.w; pos += d / D * k * uPitch * 1.5; r += live * k * min(r * .8 + uPitch * .1, uPitch * .42); }
  r *= uP < .5 ? outside(uKeepA, pos) : outside(uKeepB, pos); // nothing ever crosses the text
  if (uIntro < 1.) { float d = length(aHome - uRes * .5) / length(uRes) * 1.6; float i = clamp((uIntro * 1.6 - d) / .6, 0., 1.); r = mix(uPitch * .36 * smoothstep(0., .5, i), r, smoothstep(.5, 1., i)); }
  if (uLens.w > .5 && length(aHome - uLens.xy) < uLens.z && (uP < .5 ? covers(uPicA, uToneA, aHome) : covers(uPicB, uToneB, aHome))) r = 0.;
  if (r < .05) { gl_Position = vec4(2., 2., 0., 1.); return; }
  vR = r; v = corner * (r + 1.); pos += v; ${place}
}`;
const DOT_F = `#version 300 es
precision highp float; in vec2 v; flat in float vR; flat in vec3 vC; out vec4 o;
void main(){ float a = clamp(vR - length(v) + .5, 0., 1.) * min(1., vR * vR * 3.2); if (a <= 0.) discard; o = vec4(vC, 1.) * a; }`;

const COVER_V = COMMON + `layout(location=0) in vec2 aHome; layout(location=3) in float aSeed; uniform vec3 uGroundB; out vec2 v; flat out float vR; flat out vec3 vC;
void main(){ ${QUAD} float q = wave(aHome, aSeed); float r = uPitch * .8 * smoothstep(0., .5, q); if (r < .1) { gl_Position = vec4(2., 2., 0., 1.); return; }
  vC = uGroundB; vR = r; v = corner * (r + 1.); vec2 pos = aHome + v; ${place} }`;

const LINE_V = COMMON + `layout(location=0) in vec4 aBox; layout(location=1) in float aDash; out vec2 vP; flat out float vD;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 pos = aBox.xy + c * aBox.zw; vP = pos; vD = aDash; ${place} }`;
const LINE_F = COMMON + `in vec2 vP; flat in float vD; uniform vec3 uLineA, uLineB, uInkSA, uInkSB; out vec4 o;
void main(){ float s = vD > .5 ? (vD > 1.5 ? vP.y : vP.x) : 0.; if (vD > .5 && mod(s, uPitch * 1.5) > uPitch * .75) discard;
  bool b = wave(vP, .5) > (uFlood > .5 ? .34 : .5); o = vec4(vD > .5 ? (b ? uLineB : uLineA) : (b ? uInkSB : uInkSA), 1.); }`;

// The lens: the same grid cut in 4, then in 16, then the photo itself.
const LENS_V = COMMON + `uniform vec4 uLens; out vec2 vP; void main(){ ${QUAD} vec2 pos = uLens.xy + corner * (uLens.z + uPitch); vP = pos; ${place} }`;
const LENS_F = COMMON + TONE + `in vec2 vP; uniform vec4 uLens; uniform vec2 uGrid; uniform sampler2D uPhoto; uniform vec3 uInkA[3], uGroundA; uniform float uUseB, uRelit; out vec4 o;
float tone(vec2 at, float b){ return uUseB > .5 ? toneOf(uPicB, uToneB, at, b) : toneOf(uPicA, uToneA, at, b); }
void main(){
  vec2 rel = vP - uGrid; float p = uPitch; vec2 c = (floor(rel / p) + .5) * p; if (length(c + uGrid - uLens.xy) >= uLens.z || !(uUseB > .5 ? covers(uPicB, uToneB, c + uGrid) : covers(uPicA, uToneA, c + uGrid))) discard;
  p *= .5; c = (floor(rel / p) + .5) * p; int lvl = 1;
  if (length(c + uGrid - uLens.xy) < uLens.z * .74) { p *= .5; c = (floor(rel / p) + .5) * p; lvl = 2; if (length(c + uGrid - uLens.xy) < uLens.z * .54) lvl = 3; }
  vec4 R = uUseB > .5 ? uPicB.rect : uPicA.rect; vec2 at = lvl == 3 ? vP : c + uGrid, uv = (at - R.xy) / R.zw;
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) discard;
  bool lit = (uUseB > .5 ? uPicB.k.x : uPicA.k.x) > 1.5;
  if (lvl == 3) { vec4 s = textureLod(uPhoto, uv, 0.); if (lit) s.rgb += (1. - s.rgb) * tone(at, 9.) * uRelit * smoothstep(.45, .5, uv.y); o = vec4(s.rgb, 1.); return; }
  float d = length(rel - c), t = tone(at, float(lvl));
  if (lvl == 1) { if (lit && (uUseB > .5 ? textureLod(uToneB, uv, 0.).b : textureLod(uToneA, uv, 0.).b) < .1) t = dot(textureLod(uPhoto, uv, 2.).rgb, vec3(.21, .72, .07)) * .8; float r = max(p * .085, rad(t, p)); float a = clamp(r - d + .5, 0., 1.) * min(1., r * r * 3.2); o = vec4(uInkA[0], 1.) * a; return; }
  vec4 s = textureLod(uPhoto, uv, 1.); if (lit) s.rgb += (1. - s.rgb) * t * uRelit * smoothstep(.45, .5, uv.y); o = vec4(s.rgb, 1.);
}`;

const FW = 64, FH = 36;
export function createField(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const compile = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const dot = compile(DOT_V, DOT_F), cover = compile(COVER_V, DOT_F), line = compile(LINE_V, LINE_F), lens = compile(LENS_V, LENS_F);
  const F = { gl, N: 0, pitch: 8, W: 0, H: 0, home: null, scenes: {} };
  const homeBuf = gl.createBuffer(), seedBuf = gl.createBuffer(), lineBuf = gl.createBuffer(), vao = gl.createVertexArray(), lineVao = gl.createVertexArray();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  F.texture = (src, { mip = true, premul = false } = {}) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return Object.assign(t, { w: src.width, h: src.height });
  };
  const blank = F.texture(new ImageData(1, 1), { mip: false });

  // force map: a spring per cell, pushed and turned by the pointer
  const force = new Float32Array(FW * FH * 4), vel = new Float32Array(FW * FH * 2), forceTex = gl.createTexture(); let energy = 0;
  gl.bindTexture(gl.TEXTURE_2D, forceTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, FW, FH);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  F.push = (dt, ptr) => {
    const { W, H, pitch } = F, s = pitch * 15, on = ptr.on; if (!on && energy < 1e-3) return; energy = 0;
    dt = Math.min(dt, 1 / 30); const damp = Math.exp(-6.5 * dt), sp = Math.hypot(ptr.vx, ptr.vy), vx = ptr.vx, vy = ptr.vy;
    for (let y = 0, i = 0; y < FH; y++) for (let x = 0; x < FW; x++, i++) {
      const dx = (x + .5) / FW * W - ptr.x, dy = (y + .5) / FH * H - ptr.y, g = on * Math.exp(-(dx * dx + dy * dy) / (2 * s * s)), a = i * 2, b = i * 4;
      const tw = g * (2.6 + Math.min(4, sp / 500)) * 38;
      vel[a] = (vel[a] + (-dy / s * tw * pitch * .22 + vx * g * 5.2 - force[b] * 95) * dt) * damp; vel[a + 1] = (vel[a + 1] + (dx / s * tw * pitch * .22 + vy * g * 5.2 - force[b + 1] * 95) * dt) * damp;
      force[b] += vel[a] * dt; force[b + 1] += vel[a + 1] * dt; force[b + 2] += (g * 1.05 - force[b + 2]) * (1 - Math.exp(-(g > force[b + 2] ? 14 : 3.2) * dt));
      energy = Math.max(energy, Math.abs(vel[a]), Math.abs(vel[a + 1]), force[b + 2]);
    }
    gl.bindTexture(gl.TEXTURE_2D, forceTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, FH, gl.RGBA, gl.FLOAT, force);
  };

  F.resize = (cssW, cssH, dpr, pitchCss) => {
    const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr); canvas.width = W; canvas.height = H; F.W = W; F.H = H; F.dpr = dpr;
    const p = F.pitch = Math.max(3, Math.round(pitchCss * dpr)), C = Math.ceil(W / p) + 1, R = Math.ceil(H / p) + 1; F.cols = C; F.rows = R; F.N = C * R;
    F.gx = Math.floor((W - C * p) / 2); F.gy = Math.floor((H - R * p) / 2);
    const home = F.home = new Float32Array(F.N * 2), seed = new Float32Array(F.N); let s = 7;
    for (let r = 0, i = 0; r < R; r++) for (let c = 0; c < C; c++, i++) { home[i * 2] = F.gx + (c + .5) * p; home[i * 2 + 1] = F.gy + (r + .5) * p; s = (s * 16807) % 2147483647; seed[i] = s / 2147483647; }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, homeBuf); gl.bufferData(gl.ARRAY_BUFFER, home, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf); gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1);
    F.seed = seed;
  };
  F.setScene = (id, sc, data) => { const old = F.scenes[id]; const buf = old?.buf || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); F.scenes[id] = Object.assign(sc, { buf }); };

  const pic = (P, n, s) => {
    const t = s.tone, m = !t || !s.rect ? 0 : s.mode, r = s.rect || [0, 0, 1, 1];
    gl.uniform4f(P.u[`uPic${n}.rect`], ...r); gl.uniform4f(P.u[`uPic${n}.k`], m, s.invert ? 1 : 0, t ? Math.max(0, Math.log2(F.pitch * t.w / r[2])) : 0, s.gain ?? (m === 2 ? 0 : 1)); gl.uniform4f(P.u[`uPic${n}.fade`], ...(s.fade || [-2, -1, -2, -1])); if (P.u[`uPic${n}.act`]) gl.uniform2f(P.u[`uPic${n}.act`], ...(s.act || [0, 0]));
  };
  const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t || blank); gl.uniform1i(loc, unit); };
  const flat = (a) => [].concat(...a);
  F.render = (st) => {
    const A = F.scenes[st.a], B = F.scenes[st.b], { W, H, pitch } = F, p = st.p, o = st.origin || [W / 2, H / 2];
    const reach = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map((c) => Math.hypot(c[0] - o[0], c[1] - o[1]))), flood = A.ground !== B.ground, jit = st.jit ?? (flood ? .06 : .3);
    const common = (P) => { gl.useProgram(P.p); gl.uniform2f(P.u.uRes, W, H); gl.uniform1f(P.u.uPitch, pitch); gl.uniform1f(P.u.uP, p); gl.uniform2f(P.u.uOrigin, ...o); gl.uniform1f(P.u.uReach, reach); gl.uniform1f(P.u.uFlood, flood ? 1 : 0); gl.uniform1f(P.u.uJit, jit); };
    gl.viewport(0, 0, W, H); const g = p >= 1 ? B.ground : A.ground; gl.clearColor(...g, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (flood && p > 0 && p < 1) { common(cover); gl.uniform3f(cover.u.uGroundB, ...B.ground); gl.bindVertexArray(vao); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.N); }
    if (st.lines?.length) {
      common(line); gl.uniform3f(line.u.uLineA, ...A.line); gl.uniform3f(line.u.uLineB, ...B.line); gl.uniform3f(line.u.uInkSA, ...A.ink[0]); gl.uniform3f(line.u.uInkSB, ...B.ink[0]);
      gl.bindVertexArray(lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, st.lines, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, st.lines.length / 5);
    }
    common(dot); const u = dot.u, L = st.lens;
    pic(dot, 'A', A); pic(dot, 'B', B); bind(0, A.tone, u.uToneA); bind(1, B.tone, u.uToneB); bind(2, forceTex, u.uForce);
    gl.uniform3f(u.uLight, ...st.light); gl.uniform3fv(u.uInkA, flat(A.ink)); gl.uniform3fv(u.uInkB, flat(B.ink)); gl.uniform4fv(u.uRing, st.rings); gl.uniform4f(u.uLens, L.x, L.y, L.r, L.r > pitch * 2 && (p < .5 ? A : B).photo ? 1 : 0);
    gl.uniform1f(u.uIntro, st.intro); gl.uniform4f(u.uKeepA, ...(A.keep || [-9, -9, -8, -8])); gl.uniform4f(u.uKeepB, ...(B.keep || [-9, -9, -8, -8])); gl.uniform1f(u.uFlight, st.flight ?? .16);
    gl.bindVertexArray(vao); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.bindBuffer(gl.ARRAY_BUFFER, A.buf); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.buf); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.N);
    const S = p < .5 ? A : B;
    if (L.r > pitch * 2 && S.photo) { common(lens); const v = lens.u; pic(lens, 'A', A); pic(lens, 'B', B); bind(0, A.tone, v.uToneA); bind(1, B.tone, v.uToneB); bind(3, S.photo, v.uPhoto); gl.uniform3f(v.uLight, ...st.light); gl.uniform3fv(v.uInkA, flat(S.ink)); gl.uniform4f(v.uLens, L.x, L.y, L.r, 1); gl.uniform2f(v.uGrid, F.gx, F.gy); gl.uniform1f(v.uUseB, p < .5 ? 0 : 1); gl.uniform1f(v.uRelit, S.gain ? 0 : .45); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  };
  F.calm = () => energy < 1e-3;
  return F;
}
