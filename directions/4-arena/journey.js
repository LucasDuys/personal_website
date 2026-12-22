// What the camera passes: 70 columns, one line that becomes 500, and the talk photo in 500 pieces.
import { THREE, V3, mat, ADD, scene, rng, tex, mix } from './core.js';
import { EYE } from './path.js';

export function columns() {
  const N = 70, pos = new Float32Array(N * 4), g0 = new THREE.CylinderGeometry(0.115, 0.115, 1, 14, 1, true); g0.translate(0, 0.5, 0); const cap = new THREE.CircleGeometry(0.115, 14); cap.rotateX(-Math.PI / 2); cap.translate(0, 1, 0);
  const R = rng(5); for (let i = 0; i < N; i++) { const h = i === 69 ? 9.5 : i === 68 ? 8.45 : 0.5 + 6.1 * (i / 67) ** 1.45 + (R() - 0.5) * 0.12; pos.set([-14.3 + i * 0.372, -58, h, i], i * 4); }
  const A = new THREE.InstancedBufferAttribute(pos, 4), k = { uGrow: { value: 0 }, uSq: { value: 1 } };
  const inst = (g) => { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setAttribute('iC', A); q.instanceCount = N; return q; };
  const VS = /* glsl */`attribute vec4 iC; uniform float uGrow, uSq; float cx(){ return (iC.x + .4)*uSq - .4; } float grow(){ float q = clamp(uGrow*1.35 - iC.w/70.*.35, 0., 1.); q = 1.-pow(1.-q, 3.); return iC.z*q; } `;
  const FS = /* glsl */`varying vec3 w; varying float y, id, hh, nv; void main(){ float two = step(67.5, id)*step(id, 68.5); vec3 c = mix(mix(COB, POW, .30), SAF*1.35, two); float yy = clamp(y, 0., 1.); float e = .34 + .9*yy*yy*yy + 1.6*smoothstep(.985, 1., yy); e *= mix(.55, 1., sqrt(clamp(nv, 0., 1.))); e *= mix(.40, 1.6, two);
      gl_FragColor = vec4(fogged(c*e, distance(cameraPosition, w)*.8), 1.); }`;
  const body = (mir, geo) => new THREE.Mesh(inst(geo), mat({ side: THREE.DoubleSide, uniforms: k, vertexShader: VS + `varying vec3 w; varying float y, id, hh, nv; void main(){ hh = grow(); vec3 p = position; y = p.y; id = iC.w; p.y *= hh${mir ? '*-1.' : ''}; p.xz = p.xz*mix(.6, 1., uSq) + vec2(cx(), iC.y); w = p; vec3 e = normalize(cameraPosition - p); nv = max(abs(normal.y), abs(dot(normalize(normal.xz + 1e-5), normalize(e.xz)))); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`, fragmentShader: mir ? FS.replace('c*e', 'c*e*.55*exp(-yy*hh*.16)') : FS }));
  const top = body(false, cap), a = body(false, g0), b = body(true, g0); b.renderOrder = -4;
  const q = new THREE.PlaneGeometry(1, 1); q.translate(0, 0.5, 0); // the light each column gives to the air
  const glow = new THREE.Mesh(inst(q), mat({ ...ADD, uniforms: k, vertexShader: VS + `varying vec2 v; varying float id, dd; void main(){ float h = grow(); vec3 f = cameraPosition - vec3(cx(), 0., iC.y); vec3 r = normalize(vec3(f.z, 0., -f.x)); v = vec2(position.x*2., position.y); id = iC.w; float two = step(67.5, id)*step(id, 68.5); vec3 p = vec3(cx(), position.y*(h + 2.4) - .2, iC.y) + r*position.x*mix(1.6, 7., two)*min(1., h); dd = distance(cameraPosition, p); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: `varying vec2 v; varying float id, dd; void main(){ float two = step(67.5, id)*step(id, 68.5); float x = abs(v.x); float a = pow(max(1.-x, 0.), 3.)*smoothstep(1., .72, v.y)*smoothstep(-.02, .06, v.y); gl_FragColor = vec4(mix(COB*.05, SAF*.24, two)*a*smoothstep(1., 5., dd)*exp(-dd*.012), 0.); }` })); glow.renderOrder = 5;
  const all = [top, a, b, glow]; all.forEach((m) => { m.frustumCulled = false; m.visible = false; scene.add(m); }); return { all, k, second: V3(pos[68 * 4], 8.5, pos[68 * 4 + 1]) };
}

// One tree cuts the photo into 500 pieces; the same tree splits one light into 500.
export const PIC = { w: 12.8, h: 12.8 * 708 / 1108, c: V3(5.55, 7.25, -58) };
function split() {
  const R = rng(12), leaves = []; (function cut(x, y, w, h, n, path) {
    if (n === 1) { leaves.push({ x, y, w, h, path }); return; }
    const a = n === 2 ? 1 : n === 3 ? 1 + Math.floor(R() * 2) : Math.round(n * (0.5 + (R() - 0.5) * 0.24)), f = a / n, A = [...path, path.at(-1) + 'a'], B = [...path, path.at(-1) + 'b']; // equal light, so equal area
    if (w * 1.565 > h * 1.15) { cut(x, y, w * f, h, a, A); cut(x + w * f, y, w * (1 - f), h, n - a, B); } else { cut(x, y, w, h * f, a, A); cut(x, y + h * f, w, h * (1 - f), n - a, B); }
  })(0, 0, 1, 1, 500, ['0']); return leaves;
}
export async function pieces() {
  const L = split(), N = L.length, R = rng(31), map = await tex('img/talk.webp'); const fwd = PIC.c.clone().sub(EYE), right = V3(1, 0, 0), up = V3(0, 1, 0), D = -fwd.z; fwd.set(0, 0, -1);
  const rect = new Float32Array(N * 4), dep = new Float32Array(N * 4), end = []; const on = (u, v, k, o = V3()) => o.copy(PIC.c).addScaledVector(right, (u - 0.5) * PIC.w).addScaledVector(up, (0.5 - v) * PIC.h).sub(EYE).multiplyScalar(k).add(EYE);
  L.forEach((l, i) => { const cx = l.x + l.w / 2, cy = l.y + l.h / 2, r = R() * 2 - 1, k = 1 + r * (r > 0 ? 0.42 : 0.34); rect.set([l.x, l.y, l.w, l.h], i * 4); dep.set([k, (R() - 0.5) * 0.03, (R() - 0.5) * 0.03, R()], i * 4); end.push(on(cx, cy, k)); });
  const q = new THREE.PlaneGeometry(1, 1), inst = () => { const g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = N; return g; };
  const g = inst(); g.setAttribute('iR', new THREE.InstancedBufferAttribute(rect, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(dep, 4));
  const u = { t: { value: map }, uE: { value: EYE }, uC: { value: PIC.c }, uW: { value: new THREE.Vector2(PIC.w, PIC.h) }, uShow: { value: 0 }, uFar: { value: 0 }, uHit: { value: 0 } };
  const m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, uniforms: u, vertexShader: /* glsl */`
    attribute vec4 iR, iD; uniform vec3 uE, uC; uniform vec2 uW; uniform float uFar, uShow; varying vec3 w; varying vec2 q; varying vec4 r, d; varying float s;
    void main(){ q = position.xy + .5; r = iR; d = iD; s = smoothstep(iD.w*.5, iD.w*.5+.5, uShow); vec2 uv = iR.xy + iR.zw*.5 + vec2(position.x, -position.y)*iR.zw*s; vec3 on = uC + vec3((uv.x-.5)*uW.x, (.5-uv.y)*uW.y, 0.);
      float k = iD.x*(1. + uFar*(iD.w - .2)) + position.x*iD.y + position.y*iD.z; w = uE + (on - uE)*k; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); if (s < .001) gl_Position = vec4(2.,2.,2.,1.); }`, fragmentShader: /* glsl */`
    uniform sampler2D t; uniform vec3 uE, uC; uniform vec2 uW; uniform float uHit; varying vec3 w; varying vec2 q; varying vec4 r, d; varying float s;
    void main(){ vec3 ray = w - uE; ray *= (uC.z - uE.z)/ray.z; vec3 on = uE + ray - uC; vec2 uv = vec2(on.x/uW.x + .5, on.y/uW.y + .5); // the photo is thrown from one eye onto whatever hangs there
      vec3 c = texture2D(t, uv).rgb; vec2 cell = uv*vec2(1108., 708.)*.5; float fw = fwidth(cell.x) + fwidth(cell.y); vec2 f = fract(cell)-.5; float dotm = smoothstep(.46, .30, length(f)); c = mix(c, c*dotm*1.9, smoothstep(.55, .16, fw)*.85);
      vec2 e = min(q, 1.-q)*r.zw*uW*d.x; float ed = min(e.x, e.y); c += SAF*smoothstep(.02 + fwidth(ed), .02, ed)*(1.-uHit)*.25; c += SAF*1.6*(1.-s); if (!gl_FrontFacing) c = MID*.5; gl_FragColor = vec4(c, 1.); }` })); m.frustumCulled = false; m.visible = false; scene.add(m);

  // one light at the left; it splits and splits again, and every one of the 500 ends carries a light
  const ROOT = V3(-13.2, 6.4, -58), SEG = 46, V = N * (SEG + 1) * 2, P = new Float32Array(V * 3), B = new Float32Array(V * 4), idx = new Uint32Array(N * SEG * 6), sum = new Map(); let vi = 0, ii = 0;
  L.forEach((l, i) => l.path.forEach((key) => { const a = sum.get(key) || { n: 0, p: V3() }; a.n++; a.p.add(end[i]); sum.set(key, a); }));
  const node = (key, k, n, o) => { const a = sum.get(key); return o.copy(a.p).divideScalar(a.n).sub(ROOT).multiplyScalar(k === 0 ? 0 : 0.16 + 0.84 * ((k - 1) / Math.max(1, n - 1)) ** 0.9).add(ROOT); }, a = V3(), b = V3();
  L.forEach((l, i) => { const n = l.path.length - 1, j = rng(i + 1)(); for (let s = 0; s <= SEG; s++) { const t = s / SEG, x = t * n * 0.9999, f = Math.floor(x), h = x - f, e = h * h * (3 - 2 * h); node(l.path[f], f, n, a); node(l.path[f + 1], f + 1, n, b); if (f + 1 === n) b.copy(end[i]); const c = mix(sum.get(l.path[f]).n, sum.get(l.path[f + 1]).n, e);
    for (const sd of [-1, 1]) { P.set([mix(a.x, b.x, h), mix(a.y, b.y, e), mix(a.z, b.z, e)], vi * 3); B.set([t, sd, c, j], vi * 4); if (s < SEG && sd < 0) { idx.set([vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2], ii); ii += 6; } vi++; } } });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(P, 3)); lg.setAttribute('b', new THREE.BufferAttribute(B, 4)); lg.setIndex(new THREE.BufferAttribute(idx, 1)); const lu = { uHead: { value: 0 }, uK: { value: 0 }, uRoot: { value: ROOT } };
  const lines = new THREE.Mesh(lg, mat({ ...ADD, side: THREE.DoubleSide, uniforms: lu, vertexShader: /* glsl */`
    attribute vec4 b; uniform float uHead; varying float sd, br, t; void main(){ t = b.x; sd = b.y; vec4 m = viewMatrix*vec4(position, 1.); float z = max(-m.z, .2), wd = .010 + .075*pow(b.z/500., .5), r = max(wd, uPx*z*.9); br = (wd/r)*(.4+.6*wd/r); m.y += sd*r*2.2; gl_Position = projectionMatrix*m; br *= 2.6/pow(b.z, .90); br *= smoothstep(uHead, uHead-.03, t);
      float f = fract(t*1.6 - uT*.32 + b.w*.25*step(.3, t)); br *= .55 + 1.7*pow(f, 9.); }`, fragmentShader: `varying float sd, br, t; uniform float uK; void main(){ gl_FragColor = vec4(SAF*exp(-sd*sd*4.5)*br*uK, 0.); }` })); lines.frustumCulled = false; lines.visible = false; lines.renderOrder = 6; scene.add(lines);
  const dg = new THREE.InstancedBufferGeometry(); dg.index = q.index; dg.setAttribute('position', q.attributes.position); const dp = new Float32Array((N + 1) * 4); end.forEach((e, i) => dp.set([e.x, e.y, e.z, dep[i * 4 + 3]], i * 4)); dp.set([ROOT.x, ROOT.y, ROOT.z, -1], N * 4); dg.setAttribute('iE', new THREE.InstancedBufferAttribute(dp, 4)); dg.instanceCount = N + 1;
  const dots = new THREE.Mesh(dg, mat({ ...ADD, uniforms: { ...lu, uShow: u.uShow }, vertexShader: /* glsl */`
    attribute vec4 iE; uniform float uHead, uK, uShow; varying vec2 v; varying float k; void main(){ float root = step(iE.w, -.5); vec4 m = viewMatrix*vec4(iE.xyz, 1.); float r = mix(.062, .24, root); k = mix(smoothstep(.93, 1.02, uHead)*(1.-smoothstep(0., .4, uShow)), 1., root)*uK*(.85 + .15*sin(uT*2. + iE.w*60.)); v = position.xy*2.*6.; m.xy += position.xy*r*2.*6.; gl_Position = projectionMatrix*m; if (k < .003) gl_Position = vec4(2.,2.,2.,1.); }`, fragmentShader: 'varying vec2 v; varying float k; void main(){ float d = dot(v, v); gl_FragColor = vec4(SAF*k*(3.4*exp(-d*.9) + .06*exp(-d*.12))*smoothstep(36., 22., d), 0.); }' })); dots.frustumCulled = false; dots.visible = false; dots.renderOrder = 7; scene.add(dots);
  return { m, u, lines, lu, dots, D };
}
export async function panel() { // his portrait on a screen that hangs in the hall, as it is
  const t = await tex('../_shared/photos/portrait.webp'), g = new THREE.Group(), u = { t: { value: t }, uK: { value: 0 } }; scene.add(g);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; uniform float uK; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(t, v).rgb*uK, 1.); }' }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.022, 1.022), mat({ vertexShader: 'void main(){ gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(.0012,.0018,.005,1.); }' })); back.position.z = -0.01; g.add(back, m); g.visible = false; [back, m].forEach((x) => x.renderOrder = 7); return { g, u };
}
