// The objects on the table. Everything moves on springs or falls under gravity; nothing is tweened.
import { T, S, scene, camera, view, solid, frost, paperMat, sheetGeo, shadows, hex, mix, clamp, seg, rnd, needFrost, LIGHT, drawn, renderer } from './gl.js';
export const GRAV = 78; // units per second squared, 10 units = one screen

const FW = 3.6, FH = 2.5;
function outline(w, h, tab, up, r = .17, s = .34, right = false) { // body with one raised part, counter clockwise
  const p = new T.Shape(), L = -w / 2, B = -h / 2, R = w / 2, U = h / 2, m = right ? -1 : 1, X = (x) => m * x;
  p.moveTo(X(L + r), B); p.lineTo(X(R - r), B); p.quadraticCurveTo(X(R), B, X(R), B + r); p.lineTo(X(R), U - r); p.quadraticCurveTo(X(R), U, X(R - r), U);
  p.lineTo(X(L + tab + s), U); p.bezierCurveTo(X(L + tab + s * .45), U, X(L + tab + s * .55), U + up, X(L + tab), U + up);
  p.lineTo(X(L + r), U + up); p.quadraticCurveTo(X(L), U + up, X(L), U + up - r); p.lineTo(X(L), B + r); p.quadraticCurveTo(X(L), B, X(L + r), B); return p;
}
const ext = (shape, depth, bevel = .02, seg = 3) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 10 }); g.translate(0, 0, bevel); return g; };
const PH = 1.62; // pocket height
const backGeo = ext(outline(FW, FH, 1.15, .27), .035), pockGeo = ext(outline(FW, PH, 1.5, .17, .17, .4, true), .03);
backGeo.boundingSphere = pockGeo.boundingSphere = new T.Sphere(new T.Vector3(), 3);
const lidGeo = ext(outline(FW, FH - .04, 1.5, 0, .17), .035); lidGeo.boundingSphere = backGeo.boundingSphere;
const spineGeo = ext(outline(FW - .02, .16, .3, 0, .07), .1, .03);

/** One sheet in the world or in a folder. All springs are in its parent's space. */
export class Card {
  constructor(o, parent) {
    this.o = o; this.w = o.w; this.h = o.h; this.mat = paperMat(o); this.mesh = new T.Mesh(sheetGeo(o.w, o.h, o.r ?? .1, o.t ?? .014), this.mat); this.mesh.layers.enable(1); this.mesh.rotation.order = 'ZXY'; parent.add(this.mesh);
    for (const k of ['x', 'y', 'z']) this[k] = new S(0, 130, 17); for (const k of ['rx', 'ry', 'rz']) this[k] = new S(0, 130, 14); this.s = new S(1, 120, 18);
    this.bx = new S(0, 420, 11); this.by = new S(0, 420, 11); this.flip = 0; this.base = 0; this.shown = false; this.axis = 1; this.spin = 0; this.goal = 0; this.out = false; this.free = false; this.held = false; this.fall = false;
  }
  snap() { for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's']) this[k].set(this[k].t); this.bx.set(0); this.by.set(0); this.base = this.shown ? Math.PI : 0; this.flip = this.goal = 0; this.spin = 0; this.fall = false; }
  step(d) {
    if (this.free && !this.held) { const f = Math.exp(-d * (this.z.x < .05 ? 4.6 : .5)); // sliding on the table, or in the air
      for (const k of ['x', 'y', 'rz']) { this[k].v *= f; this[k].x += this[k].v * d; this[k].t = this[k].x; }
    } else { this.x.step(d); this.y.step(d); this.rz.step(d); }
    if (this.fall) { this.z.v -= GRAV * d; this.z.x += this.z.v * d; if (this.z.x < this.z.t) { const hit = -this.z.v; this.z.x = this.z.t; this.z.v = hit > 2.5 ? hit * .2 : 0; if (hit > 2) { this.by.v += hit * .035; this.bx.v -= hit * .02; } else this.fall = false; } }
    else this.z.step(d);
    if (this.spin) { this.flip += this.spin * d; if ((this.goal - this.flip) * this.spin <= 0) { this.flip = this.goal = 0; this.base = this.shown ? Math.PI : 0; this.rx.v += this.axis ? 0 : this.spin * .1; this.ry.v += this.axis ? this.spin * .1 : 0; this.spin = 0; } }
    this.rx.step(d); this.ry.step(d); this.s.step(d);
    const v = Math.hypot(this.x.v, this.y.v); this.by.t = clamp(-this.z.v * .006 + Math.abs(this.y.v) * .0035, -.09, .09); this.bx.t = clamp(v * .003, -.07, .07); this.bx.step(d); this.by.step(d);
  }
  /** turn over in the air: n half turns around the y axis (or x), thrown up with speed v */
  toss(v, n, axis = 1, dir = 1) { if (this.spin) return; this.fall = true; this.z.v = Math.max(this.z.v, v); this.axis = axis; this.flip = 0; this.goal = dir * n * Math.PI; this.spin = this.goal / (2 * v / GRAV); if (n % 2) this.shown = !this.shown; }
  apply() {
    const m = this.mesh, lift = Math.abs(Math.sin(this.flip)) * (this.axis ? this.w : this.h) * .5 * this.s.x;
    Q0.setFromEuler(E0.set(this.rx.x, this.ry.x, this.rz.x, 'ZXY')); this.hit?.quaternion.copy(Q0);
    if (this.axis) Q0.multiply(Q1.setFromAxisAngle(AY, this.base + this.flip)); else { Q0.multiply(Q1.setFromAxisAngle(AX, this.flip)); if (Math.round(this.flip / Math.PI) % 2) Q0.multiply(Q1.setFromAxisAngle(AZ, Math.PI)); if (this.base) Q0.multiply(Q1.setFromAxisAngle(AY, Math.PI)); } // seen from the edge a half turn in plane is invisible, so pictures always land upright
    m.quaternion.copy(Q0); const tilt = Math.abs(Math.sin(this.ry.x)) * this.w / 2 + Math.abs(Math.sin(this.rx.x)) * this.h / 2;
    m.position.set(this.x.x, this.y.x, Math.max(this.z.x, lift) + tilt * this.s.x); m.scale.setScalar(this.s.x);
    if (this.hit) { this.hit.position.copy(m.position); this.hit.scale.copy(m.scale); }
    this.mat.uniforms.uBend.value.set(this.bx.x, this.by.x, 0);
    if (!this.fitted) this.fitted = this.mat.fit();
  }
  get e() { return this.x.e + this.y.e + this.z.e + this.rz.e + this.rx.e + this.ry.e + this.bx.e + this.by.e + this.s.e + Math.abs(this.spin) + (this.fall ? 1 : 0); }
}
const Q0 = new T.Quaternion(), Q1 = new T.Quaternion(), E0 = new T.Euler(), AX = new T.Vector3(1, 0, 0), AY = new T.Vector3(0, 1, 0), AZ = new T.Vector3(0, 0, 1), IM = new T.Matrix4(), V0 = new T.Vector3();

export class Folder {
  constructor({ back, pocket, glow = .8, cards = [], shut = false, cs = [] }) {
    this.g = new T.Group(); this.g.rotation.order = 'ZXY'; scene.add(this.g); this.shut = shut; this.tint = hex(back).multiplyScalar(.55);
    this.back = new T.Mesh(backGeo, solid(back, .5, .03)); this.g.add(this.back);
    const spine = new T.Mesh(spineGeo, solid(shut ? pocket : back, .45, .03)); spine.position.set(0, -FH / 2 + .08, .02); this.g.add(spine);
    this.hinge = new T.Group(); this.hinge.position.set(0, -FH / 2 + .01, .12); this.g.add(this.hinge);
    this.pocket = new T.Mesh(shut ? lidGeo : pockGeo, shut ? solid(pocket, .7, .17, 7) : frost(pocket, back, glow, PH)); this.pocket.position.y = (shut ? FH - .04 : PH) / 2; this.hinge.add(this.pocket);
    this.cards = cards.map((c, i) => { const k = new Card({ w: 3.12, h: 2.02, r: .09, ...c }, this.g); k.i = i; return k; });
    for (const k of ['x', 'y']) this[k] = new S(0, 70, 13); this.z = new S(0, 120, 16); for (const k of ['rx', 'ry']) this[k] = new S(0, 150, 13); this.rz = new S(0, 80, 11); this.s = new S(1, 90, 15);
    this.open = new S(.09, 240, 13); this.peek = new S(0, 170, 17); this.fan = new S(0, 170, 17); this.hover = -1; this.floor = 0; this.air = false; this.on = false; this.leanX = this.leanY = 0; this.alpha = 1;
  }
  pose(p) { for (const k in p) if (k === 'floor') this.floor = p[k]; else this[k].t = p[k]; if ('floor' in p && !this.air && !('z' in p)) this.z.t = this.floor; return this; }
  snap() { for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's', 'open', 'peek', 'fan']) this[k].set(this[k].t); this.air = false; this.cardTargets(); for (const c of this.cards) c.snap(); }
  drop(h, spin = 0) { this.air = true; this.z.x = this.floor + h; this.z.v = 0; this.rz.v = spin; this.rx.x = (rnd(h) - .5) * .9; this.ry.x = (rnd(h + 3) - .5) * 1.1; }
  hop(v) { this.air = true; this.z.v = Math.max(this.z.v, v); }
  cardTargets() {
    const n = this.cards.length, pk = this.peek.x, fn = this.fan.x;
    for (const c of this.cards) { if (c.out) continue; const i = c.i, q = n > 1 ? (i / (n - 1) - .5) * 2 : 0, hov = this.hover === i ? fn : 0;
      const y0 = (this.shut ? -.2 + pk * .6 : .06) + (n - 1 - i) * .1 + pk * (.26 + (n - 1 - i) * .05); // furthest back stands highest
      c.x.t = mix((rnd(i + this.tint.x * 9) - .5) * .06, n > 1 ? q * .86 : .1, fn) + hov * q * .12; c.y.t = mix(y0, .86 - .2 * q * q, fn) + hov * .42;
      c.rz.t = mix((rnd(i * 3 + this.tint.y * 7) - .5) * .02, n > 1 ? -q * .2 : -.07, fn) * (1 - hov * .55); c.z.t = .075 + i * .034 + hov * .05 * (n - i); c.s.t = 1; c.rx.t = this.open.x * .35; c.ry.t = 0; }
  }
  /** world pose for a card that has left the folder */
  send(c, w) { this.g.updateMatrix(); IM.copy(this.g.matrix).invert(); V0.set(w.x, w.y, w.z ?? .03).applyMatrix4(IM); c.x.t = V0.x; c.y.t = V0.y; c.z.t = V0.z; c.s.t = (w.s ?? 1) / this.s.x; c.rz.t = (w.rz ?? 0) - this.rz.x; c.rx.t = (w.rx ?? 0) - this.g.rotation.x; c.ry.t = (w.ry ?? 0) - this.g.rotation.y; }
  step(d) {
    this.x.step(d); this.y.step(d); this.rz.step(d); this.s.step(d); this.rx.step(d); this.ry.step(d);
    if (this.air) { this.z.v -= GRAV * d; this.z.x += this.z.v * d;
      if (this.z.x <= this.floor) { const hit = -this.z.v; this.z.x = this.floor; if (hit > 3) { this.z.v = hit * .24; this.open.v += hit * .1; this.rx.v += (rnd(hit) - .5) * hit * .1; this.ry.v += (rnd(hit + 1) - .5) * hit * .1; for (const c of this.cards) if (!c.out) c.y.v += hit * (.12 + .05 * c.i); this.onHit?.(hit); } else { this.z.set(this.floor); this.air = false; } } }
    else this.z.step(d);
    this.open.step(d); if (this.open.x < 0) { this.open.x = 0; if (this.open.v < -3) this.onSlam?.(-this.open.v); this.open.v *= -.35; } this.peek.step(d); this.fan.step(d); this.cardTargets(); for (const c of this.cards) c.step(d);
  }
  apply() {
    const g = this.g, s = this.s.x; g.visible = this.on && Math.abs(this.x.x - camera.position.x) < view.W / 2 + 6 * s; if (!g.visible) return; if (!this.shut) needFrost();
    g.rotation.set(this.rx.x, this.ry.x, this.rz.x); const tilt = Math.abs(Math.sin(this.ry.x)) * FW / 2 + Math.abs(Math.sin(this.rx.x)) * FH / 2; g.position.set(this.x.x, this.y.x, this.z.x + tilt * s); g.scale.setScalar(s);
    this.hinge.rotation.x = this.open.x; for (const c of this.cards) c.apply(); g.updateMatrixWorld(true);
    shadows.of(g.matrixWorld, FW / 2, FH / 2, .17, this.shadowOn ?? this.floor, this.alpha, [this.tint.x, this.tint.y, this.tint.z]);
    for (const c of this.cards) { const up = c.out || this.fan.x > .05 || this.peek.x > .3; if (up && c.mesh.visible) shadows.of(c.mesh.matrixWorld, c.w / 2, c.h / 2, .09, c.recv ?? 0, c.out ? 1 : .7 * clamp(this.fan.x + this.peek.x), undefined, c.out ? 0 : .026 * s); }
  }
  get e() { let e = this.x.e + this.y.e + this.z.e + this.rz.e + this.rx.e + this.ry.e + this.s.e + this.open.e + this.peek.e + this.fan.e + (this.air ? 1 : 0); for (const c of this.cards) e += c.e; return e; }
}
Folder.W = FW; Folder.H = FH; Folder.PH = PH;

// ---------- elastic band on the shut folder: a real string, 18 points, that you can pull ----------
export class Band {
  constructor(folder, color) {
    const N = this.N = 18; this.f = folder; this.dx = new Float32Array(N); this.dy = new Float32Array(N); this.vx = new Float32Array(N); this.vy = new Float32Array(N); this.grab = -1; this.gx = this.gy = 0; this.bx = 1.12; this.live = 0;
    const g = this.geo = new T.BufferGeometry(); this.p = new T.BufferAttribute(new Float32Array(N * 6), 3); g.setAttribute('position', this.p); const u = new Float32Array(N * 2), I = [];
    for (let i = 0; i < N; i++) { u[i * 2 + 1] = 1; if (i < N - 1) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } g.setAttribute('u', new T.BufferAttribute(u, 1)); g.setIndex(I);
    const mk = (sh) => new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: !sh, uniforms: { uC: { value: hex(color) } }, vertexShader: `attribute float u; varying float vU; void main(){ vU=u; vec3 p=position; ${sh ? 'p+=vec3(.035,-.03,-.02);' : ''} gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform vec3 uC; varying float vU; void main(){ ${sh ? 'float a=.42*smoothstep(0.,.3,vU)*smoothstep(1.,.7,vU); gl_FragColor=vec4(0.,0.,0.,a);' : 'float y=vU*2.-1.; gl_FragColor=vec4(uC*(1.02-.26*y*y+.08*y),1.);'} }` });
    for (const sh of [1, 0]) { const m = new T.Mesh(g, mk(sh)); m.frustumCulled = false; m.renderOrder = 20 - sh; folder.g.add(m); }
  }
  step(d) { const N = this.N, K = 150000; if (this.grab < 0 && this.live < .002) return; let e = 0; const n = Math.ceil(d / .0016), h = d / n;
    for (let k = 0; k < n; k++) { if (this.grab >= 0) { const i = this.grab; for (const [a, v, t] of [[this.dx, this.vx, this.gx], [this.dy, this.vy, this.gy]]) { const nv = (t - a[i]) * 60; v[i] = nv; a[i] += nv * h; } }
      for (let i = 1; i < N - 1; i++) { if (i === this.grab) continue; for (const [a, v] of [[this.dx, this.vx], [this.dy, this.vy]]) v[i] += ((a[i - 1] + a[i + 1] - 2 * a[i]) * K - v[i] * 7) * h; }
      for (let i = 1; i < N - 1; i++) { if (i === this.grab) continue; this.dx[i] += this.vx[i] * h; this.dy[i] += this.vy[i] * h; } }
    for (let i = 0; i < N; i++) e += Math.abs(this.dx[i]) + Math.abs(this.dy[i]); this.live = e; }
  apply() { const N = this.N, open = this.f.open.x, b = -FH / 2 - .03, top = FH / 2 + .03;
    for (let i = 0; i < N; i++) { const end = i === 0 || i === N - 1, t = clamp((i - 1) / (N - 3)), y = mix(b, top, t) + this.dy[i], up = Math.sin(open) * Math.max(0, y + FH / 2) * 1.02 + open * .06; const z = (end ? -.01 : .205 + up + .5 * Math.hypot(this.dx[i], this.dy[i]) * .25);
      const w = .062 / (1 + Math.abs(this.dx[i]) * .25), x = this.bx + this.dx[i], j = Math.min(N - 2, i), tx = this.dx[j + 1] - this.dx[j], ty = (top - b) / (N - 3) + this.dy[j + 1] - this.dy[j], l = Math.hypot(tx, ty); const nx = ty / l * w, ny = -tx / l * w; this.p.array.set([x - nx, y - ny, z, x + nx, y + ny, z], i * 6); }
    this.p.needsUpdate = true; }
}

// ---------- 10,000 paper slips ----------
export class Slips {
  constructor(n = 10000, chosen = '#1F3D2B') {
    this.n = n; const g = this.geo = new T.InstancedBufferGeometry(), P = [], I = [];
    for (let k = 0; k < 2; k++) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, y, k); I.push(0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7);
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.instanceCount = n; this.rest = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aR', this.rest);
    this.u = { uB: { value: 0 }, uM: { value: new T.Vector3() }, uSz: { value: new T.Vector2(.085, .052) }, uN: { value: n }, uWind: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 1)) }, uC: { value: hex(chosen) }, uTwo: { value: 1.5 } };
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: this.u, vertexShader: `
attribute vec4 aR; uniform float uB,uN,uTwo; uniform vec3 uM; uniform vec2 uSz; uniform vec4 uWind[10]; varying vec2 vP; varying vec4 vI; varying float vH; ${LIGHT}
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
void main(){ float id=float(gl_InstanceID), s1=hash(vec2(id,1.)), s2=hash(vec2(id,2.)), s3=hash(vec2(id,3.)), s4=hash(vec2(id,4.)); float two=step(uN-2.5,id);
 float dl=mix(.02+s1*.5,.5+.04*(id-uN+2.),two), t=clamp((uB-dl)/.44,0.,1.);
 float o=1.-pow(1.-t,2.1); vec2 xy=mix(uM.xy+vec2((s2-.5)*1.9,0.),aR.xy,o); float arc=4.*t*(1.-t); float z=uM.z*(1.-t)+arc*mix(1.6,8.5,s3*s3)+.012+id*.000022+two*.1;
 vec2 sw=vec2(sin(t*9.+s2*6.),cos(t*7.+s4*6.))*arc*.5; xy+=sw;
 float air=pow(1.-t,1.4), yaw=aR.z+air*(s2-.5)*16., tum=air*(6.+s3*14.); float curl=(s4-.35)*.8;
 for(int i=0;i<10;i++){ vec2 q=aR.xy-uWind[i].xy; float d=length(q), f=uWind[i].z*exp(-d*d/uWind[i].w)*step(.9,t)*(1.-two); xy+=q/(d+.12)*f*(.7+s1*.9); z+=f*(.35+1.1*s3); tum+=f*(3.+5.*s2); yaw+=f*(s4-.5)*4.; }
 vec2 sz=uSz*(.82+.36*s2)*mix(1.,uTwo,two)*smoothstep(0.,.06,t); vec3 l=vec3(position.xy*sz,0.);
 if(position.z<.5){ float h=max(z-.012-id*.000022,0.); vec2 pd=sz+.03+.2*h; vec2 q=position.xy*pd; vP=q; vI=vec4(sz,h,two); vH=0.; vec3 w=vec3(xy+rot(yaw)*q+vec2(.014,-.03)+vec2(.17,-.4)*h,.008+id*.000022); if(t<=0.) w.z=-99.; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); return; }
 float ct=cos(tum), st=sin(tum); l=vec3(l.x,l.y*ct,l.y*st); vec3 nn=vec3(0.,-st,ct); l.xy=rot(yaw)*l.xy; nn.xy=rot(yaw)*nn.xy; if(nn.z<0.) nn=-nn;
 vP=position.xy; vI=vec4(s1,curl,s3,two); vH=lit(nn,.3); vec3 w=vec3(xy,z)+l; if(t<=0.) w.z=-99.; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform vec3 uC; varying vec2 vP; varying vec4 vI; varying float vH;
void main(){ if(vH<=0.){ vec2 d=abs(vP)-vI.xy; float dd=length(max(d,0.))+min(max(d.x,d.y),0.); float s=.026+.2*vI.z; float a=(.5-.5*tanh(1.3*dd/s))*(.34*exp(-vI.z*6.)+.012); if(a<.004) discard; gl_FragColor=vec4(vec3(.09,.1,.14)*a,a); return; }
 float k=.955+.045*vI.x+vI.y*.09*vP.x; vec3 c=vec3(k)*vec3(.995,.997,1.); float ln=step(abs(fract((vP.y*.5+.5)*3.2)-.5),.13)*step(abs(vP.x+.12*vI.z),.62)*step(abs(vP.y),.7); c-=ln*.13; c=mix(c,uC*(1.+vI.y*.25*vP.x),vI.w); c*=vH; gl_FragColor=vec4(c,1.); }` }));
    const m = this.mesh.material; m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; this.mesh.visible = false; scene.add(this.mesh); this.b = 0; this.w = 0; this.lx = this.ly = 0;
  }
  wind(x, y, v) { const a = this.u.uWind.value, d = Math.hypot(x - this.lx, y - this.ly); if (d < .28) { return; } this.lx = x; this.ly = y; const q = a[this.w = (this.w + 1) % a.length]; q.set(x, y, Math.min(1, .25 + v * .05), .55); }
  step(d) { let e = 0; for (const q of this.u.uWind.value) { q.z *= Math.exp(-d * 2.1); if (q.z < .004) q.z = 0; e += q.z; } return e; }
}

// ---------- a fan of 70 ----------
export class Fan {
  constructor(n, back, front) {
    this.n = n; const base = sheetGeo(1.3, 1.95, .1, .02, 2, 2), g = new T.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.normal = base.attributes.normal; g.instanceCount = n;
    this.iP = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.iR = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.iP.setUsage(T.DynamicDrawUsage); this.iR.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', this.iP); g.setAttribute('iR', this.iR);
    this.tex = new T.CanvasTexture(document.createElement('canvas')); this.tex.colorSpace = T.NoColorSpace; this.tex.anisotropy = 4;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uT: { value: this.tex }, uA: { value: hex(back) }, uF: { value: hex(front) } }, vertexShader: `
attribute vec4 iP,iR; varying vec2 vL; varying vec3 vN,vW; varying float vF,vI; void main(){ float cx=cos(iR.x),sx=sin(iR.x),cy=cos(iR.y),sy=sin(iR.y),cz=cos(iR.z),sz=sin(iR.z);
 mat3 R=mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy); vL=position.xy; vF=normal.z; vI=float(gl_InstanceID); vN=R*normal; vec3 p=position*iP.w; p.z+=iR.w*p.y*p.y; vW=R*p+iP.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `uniform sampler2D uT; uniform vec3 uA,uF; varying vec2 vL; varying vec3 vN,vW; varying float vF,vI; ${LIGHT}
void main(){ vec3 n=normalize(vN); vec2 q=vL/vec2(1.3,1.95)+.5; float his=step(.5,vI)*step(vI,1.5); float c0=mod(vI,10.), r0=floor(vI/10.); vec2 uv=(vec2(c0,6.-r0)+clamp(q,.004,.996))/vec2(10.,7.); vec3 t=texture2D(uT,uv).rgb;
 vec3 c=vF>.5?t:(vF<-.5?mix(vec3(.96),uA,his):mix(vec3(.90),uA*.9,his)); c*=lit(n,.5); vec3 h=normalize(normalize(vec3(-.4,.8,.5))+normalize(cameraPosition-vW)); c+=.12*pow(max(dot(n,h),0.),30.); gl_FragColor=vec4(c,1.); }` }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
    this.b = Array.from({ length: n }, (_, i) => { const o = { i }; for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz']) o[k] = new S(0, 105 + 20 * rnd(i), 15.5); o.s = new S(1, 90, 14); o.bend = new S(0, 300, 12); return o; });
  }
  paint(font) { const c = this.tex.image; const W = 208, H = 312; c.width = W * 10; c.height = H * 7; const g = c.getContext('2d');
    for (let i = 0; i < 70; i++) { const x = (i % 10) * W, y = Math.floor(i / 10) * H, his = i === 1; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = his ? '#B3123A' : i % 2 ? '#ffffff' : '#fbfbfa'; g.fillRect(0, 0, W, H); g.fillStyle = his ? '#FBE8B5' : '#141414';
      g.font = `600 ${his ? 190 : 19}px ${font}`; g.textAlign = his ? 'center' : 'right'; g.textBaseline = 'alphabetic'; if (his) g.fillText('2', W / 2, H / 2 + 68); else { g.fillText(String(i + 1), W - 6, 27); g.fillStyle = '#d9d9d6'; g.fillRect(24, H - 34, W - 48, 5); g.fillRect(24, H - 50, (W - 48) * (.35 + .6 * rnd(i)), 5); } g.restore(); }
    this.tex.needsUpdate = true; }
  step(d) { for (const o of this.b) { for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's']) o[k].step(d); o.bend.t = clamp(Math.hypot(o.x.v, o.y.v) * .005, 0, .12); o.bend.step(d); } }
  snap() { for (const o of this.b) for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's', 'bend']) o[k].set(o[k].t); }
  apply() { const P = this.iP.array, R = this.iR.array; for (const o of this.b) { const i = o.i * 4; P[i] = o.x.x; P[i + 1] = o.y.x; P[i + 2] = o.z.x + Math.abs(Math.sin(o.ry.x)) * .6 + Math.abs(Math.sin(o.rx.x)) * .9; P[i + 3] = o.s.x; R[i] = o.rx.x; R[i + 1] = o.ry.x; R[i + 2] = o.rz.x; R[i + 3] = o.bend.x;
      if (o.sh > .01) shadows.add(o.x.x, o.y.x, .65 * o.s.x, .975 * o.s.x, o.rz.x, .1, o.recv, P[i + 2], -Math.sin(o.ry.x), Math.sin(o.rx.x), o.sh); }
    this.iP.needsUpdate = this.iR.needsUpdate = true; }
  get e() { let e = 0; for (const o of this.b) e = Math.max(e, o.x.e + o.y.e + o.z.e + o.rz.e + o.s.e); return e; }
}

// ---------- one sheet, 500 times ----------
export function rowsTexture(font) { return drawn(600, 780, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#2340B0'; g.fillRect(44, 44, 210, 18); for (let i = 0; i < 20; i++) { const y = 96 + i * 32.4; g.fillStyle = '#E9ECF6'; g.fillRect(44, y + 24, w - 88, 2); g.fillStyle = '#20264a'; g.fillRect(44, y + 7, 90 + 120 * rnd(i), 9); g.fillStyle = '#9aa3c8'; g.fillRect(290, y + 7, 60 + 60 * rnd(i + 40), 9); g.fillStyle = i % 5 === 2 ? '#F5A623' : '#c9cee2'; g.fillRect(w - 44 - 90, y + 5, 90, 13); } }); }
export class Tower {
  constructor(n = 500) {
    this.n = n; this.w = 2.5; this.h = 3.2; this.t = .03; const b = new T.BoxGeometry(1, 1, 1), g = new T.InstancedBufferGeometry(); g.index = b.index; g.attributes = { position: b.attributes.position, normal: b.attributes.normal }; g.instanceCount = n;
    this.u = { uG: { value: 0 }, uO: { value: new T.Vector3() }, uS: { value: new T.Vector3(this.w, this.h, this.t) }, uL: { value: new T.Vector2() }, uP: { value: new T.Vector3(0, -99, 0) }, uT: { value: null }, uN: { value: n } };
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, vertexShader: `uniform float uG,uN; uniform vec3 uO,uS,uP; uniform vec2 uL; varying vec3 vL,vN; varying float vS,vI; ${LIGHT}
void main(){ float i=float(gl_InstanceID), r=hash(vec2(i,7.)), r2=hash(vec2(i,9.)), t=clamp((uG*1.05-i/uN)/.05,0.,1.); float f=1.-t*t; float base=(i+.5)*uS.z; float z=base+f*3.2; vL=position; vN=normal; vS=r; vI=i;
 float k=exp(-pow((base-uP.y)/.45,2.))*uP.z; float a=(r-.5)*.05+f*(r2-.5)*.7+k*(.22+.1*r)*(r2>.5?1.:-1.); vec2 p=position.xy*uS.xy*step(.0001,t); float c=cos(a),s=sin(a); p=mat2(c,s,-s,c)*p; p+=vec2(r2-.5,r-.5)*.05+vec2(f*(r-.5)*1.4+k*.12*(r-.5),0.); float q=base/12.; p+=uL*q*q;
 vN=vec3(mat2(c,s,-s,c)*normal.xy,normal.z); gl_Position=projectionMatrix*viewMatrix*vec4(uO.xy+p,uO.z+z+position.z*uS.z*.86,1.); }`,
      fragmentShader: `uniform sampler2D uT; varying vec3 vL,vN; varying float vS,vI; ${LIGHT} void main(){ vec3 c; if(vN.z>.5) c=texture2D(uT,vL.xy+.5).rgb; else { float e=abs(vN.y)>.7?.945-.05*smoothstep(-.1,-.5,vL.x)+.035*smoothstep(.0,.4,vL.x):.80; c=vec3(.955+.045*vS)*vec3(.992,.995,1.)*e*(.74+.27*smoothstep(-.5,.2,vL.z)); } gl_FragColor=vec4(c,1.); }` }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh); this.G = 0; this.lx = new S(0, 30, 3.2); this.k = new S(0, 90, 12); this.py = -99;
  }
  apply() { this.u.uG.value = this.G; this.u.uL.value.set(this.lx.x, 0); this.u.uP.value.set(0, this.py, this.k.x); const o = this.u.uO.value; if (this.G > 0) shadows.add(o.x, o.y, this.u.uS.value.x / 2, this.u.uS.value.y / 2, 0, .03, 0, .02 + .5 * Math.min(1, this.G * 4), 0, 0, clamp(this.G * 30)); }
}

// ---------- keys and the little screen ----------
function ring(w, h, r, n = 14) { const p = []; for (let c = 0; c < 4; c++) { const sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1; for (let i = 0; i <= n; i++) { const a = (c + i / n) * Math.PI / 2; p.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]); } } return p; }
export function capGeo(w, h, z) {
  const prof = [[0, 0, .2], [.0, .12, .22], [.09, z * .55, .25], [.17, z * .86, .28], [.21, z * .945, .28], [.27, z * .985, .27], [.35, z, .25]], P = [], I = []; let n = 0;
  for (const [ins, hz, r] of prof) { const R = ring(w - ins * 2, h - ins * 2, r); n = R.length; for (const [x, y] of R) P.push(x, y, hz); }
  const K = 7, last = ring(w - .7, h - .7, .25); for (let k = 1; k <= K; k++) { const q = 1 - k / K; for (const [x, y] of last) P.push(x * q, y * q, z - .085 * (1 - q * q)); }
  const L = prof.length + K; for (let j = 0; j < L - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export class Key {
  constructor(w, h, color, plate) { this.w = w; this.h = h; this.g = new T.Group(); scene.add(this.g); const pl = ext(outline(w + .34, h + .34, .5, 0, .34), .1, .04); this.plate = new T.Mesh(pl, solid(plate, .5, .06)); this.g.add(this.plate); this.cap = new T.Mesh(capGeo(w, h, .92), solid(color, .62, .16)); this.g.add(this.cap); this.zc = .92;
    this.x = new S(0, 70, 13); this.y = new S(0, 70, 13); this.z = new S(0, 120, 14); this.rz = new S(0, 90, 11); this.rx = new S(0, 150, 13); this.ry = new S(0, 150, 13); this.s = new S(1, 90, 14); this.d = new S(.42, 900, 26); this.on = false; this.air = false; this.floor = 0; this.g.rotation.order = 'ZXY'; }
  press(v) { this.d.t = v ? .1 : .42; }
  tap() { this.press(1); clearTimeout(this.to); this.to = setTimeout(() => this.press(0), 95); }
  drop(h) { this.air = true; this.z.x = h; this.z.v = 0; this.rx.x = .5; this.ry.x = -.4; this.rz.v = 2; }
  step(d) { for (const k of ['x', 'y', 'rz', 'rx', 'ry', 's', 'd']) this[k].step(d); if (this.air) { this.z.v -= GRAV * d; this.z.x += this.z.v * d; if (this.z.x <= 0) { const hit = -this.z.v; this.z.x = 0; if (hit > 3) { this.z.v = hit * .22; this.d.v -= hit * .5; this.rx.v += hit * .05; } else { this.z.set(0); this.air = false; } } } else this.z.step(d); }
  apply() { const g = this.g, s = this.s.x; g.visible = this.on; if (!this.on) return; const tilt = Math.abs(Math.sin(this.ry.x)) * this.w / 2 + Math.abs(Math.sin(this.rx.x)) * this.h / 2; g.position.set(this.x.x, this.y.x, this.z.x + tilt * s); g.rotation.set(this.rx.x, this.ry.x, this.rz.x); g.scale.setScalar(s); this.cap.position.z = Math.max(.08, this.d.x); g.updateMatrixWorld(true);
    shadows.of(g.matrixWorld, this.w / 2 + .17, this.h / 2 + .17, .34, 0, 1); shadows.of(this.cap.matrixWorld, this.w / 2 - .03, this.h / 2 - .03, .22, g.position.z + .19 * s, .9); shadows.of(this.cap.matrixWorld, this.w / 2 - .1, this.h / 2 - .1, .25, -.25, .55); }
  get e() { return this.x.e + this.y.e + this.z.e + this.rz.e + this.rx.e + this.ry.e + this.d.e + this.s.e + (this.air ? 1 : 0); }
}
export class Slab { // the little screen, two sides
  constructor(w, h, body, glassA, glassB) { this.w = w; this.h = h; this.t = .42; this.g = new T.Group(); this.g.rotation.order = 'XYZ'; scene.add(this.g); const b = ext(outline(w, h, 1, 0, .42), this.t - .16, .08, 5); b.translate(0, 0, -this.t / 2); this.g.add(new T.Mesh(b, solid(body, .5, .08)));
    const gl = ext(outline(w - .36, h - .36, 1, 0, .28), .004, .012, 1); const A = new T.Mesh(gl, solid(glassA, .3, .05)), B = new T.Mesh(gl, solid(glassB, .3, .05)); A.position.z = this.t / 2 - .008; B.position.z = -this.t / 2 + .008; B.rotation.x = Math.PI; this.g.add(A, B);
    for (const k of ['x', 'y']) this[k] = new S(0, 60, 12); this.z = new S(0, 120, 14); this.rz = new S(0, 80, 11); this.turn = new S(0, 70, 11.5); this.rx = new S(0, 150, 13); this.ry = new S(0, 150, 13); this.s = new S(1, 90, 15); this.on = false; this.air = false; }
  drop(h) { this.air = true; this.z.x = h; this.z.v = 0; this.rx.x = -.5; this.ry.x = .5; }
  step(d) { for (const k of ['x', 'y', 'rz', 'rx', 'ry', 's', 'turn']) this[k].step(d); if (this.air) { this.z.v -= GRAV * d; this.z.x += this.z.v * d; if (this.z.x <= 0) { const hit = -this.z.v; this.z.x = 0; if (hit > 3) { this.z.v = hit * .2; this.rx.v -= hit * .06; this.onHit?.(hit); } else { this.z.set(0); this.air = false; } } } else this.z.step(d); }
  apply() { const g = this.g; g.visible = this.on; if (!this.on) return; const s = this.s.x, a = this.turn.x + this.rx.x; g.rotation.set(a, this.ry.x, this.rz.x); g.scale.setScalar(s); const lift = Math.abs(Math.sin(a)) * this.h / 2 + Math.abs(Math.cos(a)) * this.t / 2 + Math.abs(Math.sin(this.ry.x)) * this.w / 2; g.position.set(this.x.x, this.y.x, this.z.x + lift * s); g.updateMatrixWorld(true);
    shadows.of(g.matrixWorld, this.w / 2, this.h / 2, .42, 0, 1); shadows.of(g.matrixWorld, this.w / 2 - .1, this.h / 2 - .1, .42, -.3, .5); }
  get e() { return this.x.e + this.y.e + this.z.e + this.rz.e + this.rx.e + this.ry.e + this.turn.e + this.s.e + (this.air ? 1 : 0); }
}
