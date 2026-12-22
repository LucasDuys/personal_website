// The table: renderer, camera, light, springs, soft contact shadows, paper that bends, HTML pinned to 3D surfaces.
// World = the table seen from above: x right, y up the screen, z = height above the table. 10 units = one screen height.
import * as T from '../_shared/three.module.js';
T.ColorManagement.enabled = false;
export { T };

export const view = { w: 1, h: 1, W: 17, H: 10, ppu: 144, phone: false, dpr: 1 };
export const ink = '#141414';
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (a, b, x) => clamp((x - a) / (b - a));
export const ss = (a, b, x) => { x = seg(a, b, x); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export const rnd = (s) => { let x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- springs ----------
export class S {
  constructor(x = 0, k = 150, c = 19) { this.x = this.t = x; this.v = 0; this.k = k; this.c = c; }
  step(d) { this.v += ((this.t - this.x) * this.k - this.v * this.c) * d; this.x += this.v * d; }
  set(x) { this.x = this.t = x; this.v = 0; }
  get e() { return Math.abs(this.v) + Math.abs(this.t - this.x) * 4; }
}

// ---------- renderer and camera ----------
const canvas = document.getElementById('table');
export const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
export const scene = new T.Scene();
const FOV = 22, DIST = 5 / Math.tan((FOV * Math.PI) / 360);
export const camera = new T.PerspectiveCamera(FOV, 1, 6, 90);
export const cam = { th: new S(.42, 46, 13), x: new S(0, 60, 15), y: new S(0, 60, 15), z: new S(0, 46, 13) };
const rt = new T.WebGLRenderTarget(4, 4, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true });
const G = { uRT: { value: rt.texture }, uRes: { value: new T.Vector2(1, 1) } };

export function resize() {
  const w = innerWidth, h = innerHeight; // canvas is fixed to the large viewport
  const box = canvas.getBoundingClientRect(), ch = Math.max(h, Math.round(box.height));
  Object.assign(view, { w, h: ch, W: (10 * w) / ch, ppu: ch / 10, phone: w < 760, dpr: Math.min(devicePixelRatio, w < 760 ? 2 : 1.5) });
  renderer.setPixelRatio(view.dpr); renderer.setSize(w, ch, false);
  camera.aspect = w / ch; camera.updateProjectionMatrix();
  rt.setSize(Math.ceil(w / 4), Math.ceil(ch / 4)); G.uRes.value.set(w * view.dpr, ch * view.dpr);
}
export function placeCamera() {
  const th = cam.th.x, x = cam.x.x, y = cam.y.x, z = cam.z.x;
  camera.position.set(x, y - Math.sin(th) * DIST, z + Math.cos(th) * DIST);
  camera.up.set(0, Math.cos(th), Math.sin(th)); camera.lookAt(x, y, z); camera.updateMatrixWorld();
}
const ray = new T.Vector3();
/** screen px -> point on the table plane at height z */
export function onTable(sx, sy, z = 0) {
  ray.set((sx / view.w) * 2 - 1, 1 - (sy / view.h) * 2, .5).unproject(camera).sub(camera.position);
  const k = (z - camera.position.z) / ray.z;
  return { x: camera.position.x + ray.x * k, y: camera.position.y + ray.y * k };
}

let frosted = 0; export const needFrost = () => { frosted = 2; };
export function render() {
  shadows.flush();
  if (frosted) { frosted--; camera.layers.set(1); renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); camera.layers.set(0); }
  renderer.render(scene, camera);
}

// ---------- light ----------
export const LIGHT = /* glsl */`
const vec3 Ld = vec3(-.302,.517,.801);
float lit(vec3 n, float k){ return 1. + k*(dot(n,Ld)-Ld.z); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }`;
const VERT = /* glsl */`
varying vec3 vN,vW,vL; varying float vF; uniform vec3 uBend; uniform vec2 uPivot;
void main(){ vec3 p=position; vec2 q=p.xy-uPivot; p.z += clamp(uBend.x*q.x*q.x + uBend.y*q.y*q.y + uBend.z*q.x*q.y,-1.6,1.6);
 vec3 n=normalize(normal+vec3(-(2.*uBend.x*q.x+uBend.z*q.y),-(2.*uBend.y*q.y+uBend.z*q.x),0.)*normal.z);
 vL=position; vF=normal.z; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;
const bend0 = () => ({ uBend: { value: new T.Vector3() }, uPivot: { value: new T.Vector2() } });

/** One colour with light: folder backs, plates, bodies. */
export function solid(color, k = .5, spec = .05, broad = 28) {
  return new T.ShaderMaterial({ uniforms: { ...bend0(), uC: { value: hex(color) }, uK: { value: k }, uS: { value: spec }, uE: { value: broad } }, vertexShader: VERT,
    fragmentShader: `uniform vec3 uC; uniform float uK,uS,uE; varying vec3 vN,vW,vL; varying float vF; ${LIGHT}
    void main(){ vec3 n=normalize(vN); vec3 h=normalize(normalize(vec3(-.4,.7,.6))+normalize(cameraPosition-vW));
    vec3 c=uC*lit(n,uK)+mix(uC,vec3(1.),.35)*uS*pow(max(dot(n,h),0.),uE); c+=(hash(floor(gl_FragCoord.xy))-.5)*.008; gl_FragColor=vec4(c,1.); }` });
}

/** Frosted front pocket: what lies inside glows through, blurred, from a quarter-size picture of the cards alone. */
export function frost(tint, deep, glow, h) {
  return new T.ShaderMaterial({ uniforms: { ...bend0(), ...G, uC: { value: hex(tint) }, uD: { value: hex(deep) }, uG: { value: glow }, uH: { value: h } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D uRT; uniform vec2 uRes; uniform vec3 uC,uD; uniform float uG,uH; varying vec3 vN,vW,vL; varying float vF; ${LIGHT}
    void main(){ vec3 n=normalize(vN); vec2 px=4./uRes*vec2(uRes.y/1440.); vec2 uv=gl_FragCoord.xy/uRes+n.xy*.012;
     vec4 s=vec4(0.); float a=hash(gl_FragCoord.xy)*.5;
     for(int i=0;i<10;i++){ float r=sqrt((float(i)+.5)/10.)*13.; float t=float(i)*2.399+a; s+=textureLod(uRT,uv+vec2(cos(t),sin(t))*r*px,3.2); }
     s/=10.; vec3 g=mix(uC,s.rgb/max(s.a,.02),clamp(s.a*1.15,0.,1.));
     float y=clamp(vL.y/uH+.5,0.,1.);
     vec3 c=mix(uC,g,uG*smoothstep(.05,1.,y)); c=mix(c,uC,.12);
     c*=1.+.035*(y-.5); c*=lit(n,.24);
     float rim=smoothstep(.02,.7,length(n.xy-vec2(0.))*step(abs(vF),.98)); c=mix(c,c+.5*(1.-c),rim*clamp(dot(n,normalize(vec3(-.3,.9,.3))),0.,1.));
     c+=(hash(floor(gl_FragCoord.xy*.5))-.5)*.018; gl_FragColor=vec4(c,1.); }` });
}

// ---------- paper ----------
const geos = new Map();
/** Thin sheet with rounded corners, front, back and edge, fine enough to bend. */
export function sheetGeo(w, h, r = .1, t = .014, cols = 12, mid = 8) {
  const key = [w, h, r, t, cols].join(); if (geos.has(key)) return geos.get(key);
  const rows = [], c = 4;
  for (let i = 0; i <= c; i++) { const a = (1 - i / c) * Math.PI / 2; rows.push([h / 2 - r + r * Math.sin(a), w / 2 - r + r * Math.cos(a)]); }
  for (let i = 1; i < mid; i++) rows.push([mix(h / 2 - r, r - h / 2, i / mid), w / 2]);
  for (let i = 0; i <= c; i++) { const a = (i / c) * Math.PI / 2; rows.push([r - h / 2 - r * Math.sin(a), w / 2 - r + r * Math.cos(a)]); }
  const P = [], N = [], I = [];
  for (const f of [1, -1]) { const b = P.length / 3;
    for (const [y, hw] of rows) for (let j = 0; j <= cols; j++) { P.push(mix(-hw, hw, j / cols), y, f * t / 2); N.push(0, 0, f); }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols; j++) { const q = b + i * (cols + 1) + j, s = q + cols + 1; f > 0 ? I.push(q, s, q + 1, q + 1, s, s + 1) : I.push(q, q + 1, s, q + 1, s + 1, s); } }
  const loop = []; for (let j = 0; j <= cols; j++) loop.push([mix(-rows[0][1], rows[0][1], j / cols), rows[0][0]]);
  for (const [y, hw] of rows) loop.push([hw, y]); const z = rows.at(-1); for (let j = cols; j >= 0; j--) loop.push([mix(-z[1], z[1], j / cols), z[0]]);
  for (const [y, hw] of [...rows].reverse()) loop.push([-hw, y]);
  for (let i = 0; i < loop.length; i++) { const p = loop[i], q = loop[(i + 1) % loop.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); if (l < 1e-6) continue;
    const b = P.length / 3; for (const [u, v] of [[p, 1], [p, -1], [q, 1], [q, -1]]) { P.push(u[0], u[1], v * t / 2); N.push(-dy / l, dx / l, 0); } I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
  g.boundingSphere = new T.Sphere(new T.Vector3(), Math.hypot(w, h)); geos.set(key, g); return g;
}
const PAPER_F = `uniform sampler2D uMap,uBack; uniform vec4 uUv,uUvB; uniform vec3 uP,uPB; uniform float uM,uMB,uB,uGl; uniform vec2 uSz; varying vec3 vN,vW,vL; varying float vF; ${LIGHT}
void main(){ vec3 n=normalize(vN); vec3 c; vec2 hb=uSz*.5-uB, e=hb-abs(vL.xy); float d=min(e.x,e.y), m=clamp(d/fwidth(d)+.5,0.,1.); vec2 q=vL.xy/(2.*hb);
 vec3 a=texture2D(uMap,q*uUv.xy+uUv.zw).rgb, b=texture2D(uBack,vec2(-q.x,q.y)*uUvB.xy+uUvB.zw).rgb;
 if(vF>.5) { c=mix(uP,a,m*uM); if(uB<.001) c*=1.-.16*clamp(1.6-d/fwidth(d),0.,1.); } else if(vF<-.5) c=mix(uPB,b,m*uMB); else c=mix(uP,vec3(1.),.4)*.93;
 c*=lit(n,.42); vec3 h=normalize(normalize(vec3(-.5,.8,.52))+normalize(cameraPosition-vW));
 c+=uGl*(pow(max(dot(n,h),0.),26.)*.55-.02); c+=(hash(floor(gl_FragCoord.xy))-.5)*.01; gl_FragColor=vec4(c,1.); }`;
const blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
export const wake = { on: true }; // anything that arrives late asks for one more frame
const loader = new T.TextureLoader(), cache = new Map();
export function photo(name) {
  if (!cache.has(name)) { const t = loader.load(`../_shared/photos/${name}.webp`, () => { t.ok = true; wake.on = true; }); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; cache.set(name, t); }
  return cache.get(name);
}
export function drawn(w, h, fn) { // a card painted with canvas 2D
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.ok = true; return t;
}
export function paperMat({ w, h, map, back, border = 0, paper = '#ffffff', paperBack = '#f6f6f4', gloss = 0, focus = [.5, .5], zoom = 1 }) {
  const m = new T.ShaderMaterial({ uniforms: { ...bend0(), uMap: { value: map || blank }, uBack: { value: back || blank }, uUv: { value: new T.Vector4(1, 1, .5, .5) }, uUvB: { value: new T.Vector4(1, 1, .5, .5) },
    uP: { value: hex(paper) }, uPB: { value: hex(paperBack) }, uM: { value: map ? 1 : 0 }, uMB: { value: back ? 1 : 0 }, uB: { value: border }, uGl: { value: gloss }, uSz: { value: new T.Vector2(w, h) } }, vertexShader: VERT, fragmentShader: PAPER_F });
  const cover = (t, u) => { const img = t.image; if (!img?.width) return; const ca = (w - 2 * border) / (h - 2 * border), ia = img.width / img.height; const sx = (ia > ca ? ca / ia : 1) / zoom, sy = (ia > ca ? 1 : ia / ca) / zoom;
    u.value.set(sx, sy, clamp(focus[0], sx / 2, 1 - sx / 2), clamp(1 - focus[1], sy / 2, 1 - sy / 2)); };
  m.fit = () => { if (map) cover(map, m.uniforms.uUv); if (back) cover(back, m.uniforms.uUvB); return (!map || map.ok) && (!back || back.ok); };
  return m;
}

// ---------- soft shadows: one instanced draw, each knows how high every point of its paper is ----------
const MAXS = 220, sg = new T.InstancedBufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]);
const sA = new T.InstancedBufferAttribute(new Float32Array(MAXS * 4), 4), sB = sA.clone(), sC = sA.clone(), sD = sA.clone(), sE = sA.clone(); for (const [k, a] of Object.entries({ sA, sB, sC, sD, sE })) { a.setUsage(T.DynamicDrawUsage); sg.setAttribute(k, a); }
const sm = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, vertexShader: `
attribute vec4 sA,sB,sC,sD,sE; varying vec2 vP; varying vec4 A,B,C; varying vec3 D; void main(){ A=sA;B=sB;C=sC;D=sD.rgb; float top=C.x+abs(C.y)*A.z+abs(C.z)*A.w; float pad=.55+top*1.15;
 vP=position.xy*(vec2(length(A.zw))+pad)*vec2(1.)+vec2(.16,-.36)*top*.5; gl_Position=projectionMatrix*viewMatrix*vec4(A.xy+vP,B.w+.006+dot(sE.xy,vec2(B.x*vP.x+B.y*vP.y,B.x*vP.y-B.y*vP.x)),1.); }`,
  fragmentShader: `varying vec2 vP; varying vec4 A,B,C; varying vec3 D;
float box(vec2 q,float r){ vec2 d=abs(q)-A.zw+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
float edge(float d,float s){ return .5-.5*tanh(clamp(1.25*d/s,-6.,6.)); }
void main(){ mat2 R=mat2(B.x,-B.y,B.y,B.x); vec2 q=R*vP; float h=C.x+dot(C.yz,clamp(q,-A.zw,A.zw)); q=R*(vP-vec2(.17,-.40)*h); h=max(0.,C.x+dot(C.yz,clamp(q,-A.zw,A.zw)));
 vec2 q1=R*(vP-vec2(.05,-.12)-vec2(.17,-.40)*h); float near=edge(box(q,B.z),.022+.22*h)*.30*exp(-h*3.2); float s=.17+.42*h; float far=edge(box(q1,B.z+s*.5)+s*.12,s)*.21/(1.+h*.75);
 float a=(1.-(1.-near)*(1.-far))*C.w; if(a<.002) discard; gl_FragColor=vec4(D*a,a); }` })); sm.frustumCulled = false; sm.renderOrder = 10; scene.add(sm);
sm.material.blending = T.CustomBlending; sm.material.blendSrc = T.OneFactor; sm.material.blendDst = T.OneMinusSrcAlphaFactor;
export const shadows = { n: 0,
  add(x, y, hx, hy, rz, r, recv, h0, sx, sy, alpha = 1, c = [.07, .08, .12], gx = 0, gy = 0) { if (this.n >= MAXS || alpha < .01) return; const i = this.n++ * 4;
    sA.array.set([x, y, hx, hy], i); sB.array.set([Math.cos(rz), Math.sin(rz), Math.min(r, hx, hy), recv], i); sC.array.set([h0 - recv, sx, sy, alpha], i); sD.array.set([c[0], c[1], c[2], 1], i); sE.array.set([gx, gy, 0, 0], i); },
  /** from any matrix: hx, hy are half sizes in local units */
  of(m, hx, hy, r, recv = 0, alpha = 1, c, flat = 0) { const e = m.elements, lx = Math.hypot(e[0], e[1]), ly = Math.hypot(e[4], e[5]), k = Math.hypot(e[0], e[1], e[2]); const rz = lx > ly * .3 ? Math.atan2(e[1], e[0]) : Math.atan2(-e[4], e[5]);
    const gx = clamp(e[2] / Math.max(lx, .2), -1.5, 1.5), gy = clamp(e[6] / Math.max(ly, .2), -1.5, 1.5); // flat: the shadow lies parallel to the paper, just behind it, on the next card
    flat ? this.add(e[12], e[13], hx * lx, hy * ly, rz, r * k, e[14] - flat, e[14], 0, 0, alpha, c, gx, gy) : this.add(e[12], e[13], Math.max(.02, hx * lx), Math.max(.02, hy * ly), rz, r * k, recv, e[14], gx, gy, alpha, c); },
  flush() { sg.instanceCount = this.n; sm.visible = this.n > 0; for (const a of [sA, sB, sC, sD, sE]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } this.n = 0; } };

// ---------- HTML that lies on a 3D surface ----------
const VP = new T.Matrix4(), M = new T.Matrix4(), Q = new T.Matrix4();
export class Decal {
  /** el covers w x h units around (x,y,z) of obj; 1em = .1 unit at scale k */
  constructor(el, obj, { x = 0, y = 0, z = 0, w, h, k = 1, flip = false }) { Object.assign(this, { el, obj, x, y, z, w, h, k, flip, show: true, was: '' }); Decal.all.push(this); this.size(); }
  size() { const p = view.ppu * this.k; this.p = p; this.el.style.width = this.w * p + 'px'; this.el.style.height = this.h * p + 'px'; this.el.style.fontSize = .1 * p + 'px'; }
  update() {
    let vis = this.show, t = 'none'; for (let o = this.obj; o && vis; o = o.parent) vis = o.visible;
    if (vis) { const s = 1 / this.p, f = this.flip ? -1 : 1; // flip: on the underside, turned over the x axis
      M.set(s, 0, 0, this.x - this.w / 2, 0, -s * f, 0, this.y + f * this.h / 2, 0, 0, s, this.z, 0, 0, 0, 1);
      Q.multiplyMatrices(VP, this.obj.matrixWorld).multiply(M); const e = Q.elements;
      const facing = (e[0] * e[5] - e[1] * e[4]) / (e[15] * e[15]);
      if (facing > 0) { const n = 1 / e[15]; const v = (i) => (e[i] * n).toFixed(7); t = `matrix3d(${v(0)},${v(1)},0,${v(3)},${v(4)},${v(5)},0,${v(7)},0,0,1,0,${(e[12] * n).toFixed(2)},${(e[13] * n).toFixed(2)},0,1)`; } }
    if (t === this.was) return; const st = this.el.style;
    if (t === 'none') { st.opacity = 0; st.pointerEvents = 'none'; } else { if (this.was === 'none' || !this.was) { st.opacity = 1; st.pointerEvents = ''; } st.transform = t; }
    this.was = t;
  }
  static all = [];
  static updateAll() { const w = view.w / 2, h = view.h / 2; VP.set(w, 0, 0, w, 0, -h, 0, h, 0, 0, 1, 0, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse); for (const d of Decal.all) d.update(); }
}
