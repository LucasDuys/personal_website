// What the camera passes: 70 columns, one line that becomes 500, and the talk photo in 500 pieces.
import { THREE, V3, mat, ADD, scene, rng, tex, U, mix, clamp } from './core.js';
import { EYE } from './path.js';

export function columns() {
  const N = 70, pos = new Float32Array(N * 4), g0 = new THREE.CylinderGeometry(0.3, 0.3, 1, 14, 1, true); g0.translate(0, 0.5, 0); const cap = new THREE.CircleGeometry(0.3, 14); cap.rotateX(-Math.PI / 2); cap.translate(0, 1, 0);
  const R = rng(5); for (let i = 0; i < N; i++) { const u = i / (N - 1) * 71.5; let x = -15, z = -18 - u; if (u > 48) { const a = (u - 48) / 15; x = -15 * Math.cos(a); z = -66 - 15 * Math.sin(a); } const h = i === 69 ? 9.6 : i === 68 ? 8.5 : 0.7 + 6.1 * (i / 67) ** 1.7 + (R() - 0.5) * 0.16; pos.set([x, z, h, i], i * 4); }
  const A = new THREE.InstancedBufferAttribute(pos, 4), k = { uGrow: { value: 0 } };
  const inst = (g) => { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setAttribute('iC', A); q.instanceCount = N; return q; };
  const VS = /* glsl */`attribute vec4 iC; uniform float uGrow; float grow(){ float q = clamp(uGrow*1.35 - iC.w/70.*.35, 0., 1.); q = 1.-pow(1.-q, 3.); return iC.z*q; } `;
  const FS = /* glsl */`varying vec3 w; varying float y, id, hh, nv; void main(){ float two = step(67.5, id)*step(id, 68.5); vec3 c = mix(mix(COB*1.5, POW, .22 + .5*step(68.5, id)), SAF*1.35, two); float yy = clamp(y, 0., 1.); float e = .34 + .9*yy*yy*yy + 1.6*smoothstep(.985, 1., yy); e *= mix(.55, 1., sqrt(clamp(nv, 0., 1.))); e *= mix(.62, 1.5, two);
      gl_FragColor = vec4(fogged(c*e, distance(cameraPosition, w)*.8), 1.); }`;
  const body = (mir, geo) => new THREE.Mesh(inst(geo), mat({ side: THREE.DoubleSide, uniforms: k, vertexShader: VS + `varying vec3 w; varying float y, id, hh, nv; void main(){ hh = grow(); vec3 p = position; y = p.y; id = iC.w; p.y *= hh${mir ? '*-1.' : ''}; p.xz += iC.xy; w = p; vec3 e = normalize(cameraPosition - p); nv = max(abs(normal.y), abs(dot(normalize(normal.xz + 1e-5), normalize(e.xz)))); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`, fragmentShader: mir ? FS.replace('c*e', 'c*e*.55*exp(-yy*hh*.16)') : FS }));
  const top = body(false, cap), a = body(false, g0), b = body(true, g0); b.renderOrder = -4;
  const q = new THREE.PlaneGeometry(1, 1); q.translate(0, 0.5, 0); // the light each column gives to the air
  const glow = new THREE.Mesh(inst(q), mat({ ...ADD, uniforms: k, vertexShader: VS + `varying vec2 v; varying float id, dd; void main(){ float h = grow(); vec3 f = cameraPosition - vec3(iC.x, 0., iC.y); vec3 r = normalize(vec3(f.z, 0., -f.x)); v = vec2(position.x*2., position.y); id = iC.w; float two = step(67.5, id)*step(id, 68.5); vec3 p = vec3(iC.x, position.y*(h + 2.4) - .2, iC.y) + r*position.x*mix(3.4, 9., two)*min(1., h); dd = distance(cameraPosition, p); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: `varying vec2 v; varying float id, dd; void main(){ float two = step(67.5, id)*step(id, 68.5); float x = abs(v.x); float a = pow(max(1.-x, 0.), 3.)*smoothstep(1., .72, v.y)*smoothstep(-.02, .06, v.y); gl_FragColor = vec4(mix(COB*.30 + POW*.012, SAF*.20, two)*a*smoothstep(1., 5., dd)*exp(-dd*.012), 0.); }` })); glow.renderOrder = 5;
  const all = [top, a, b, glow]; all.forEach((m) => { m.frustumCulled = false; m.visible = false; scene.add(m); }); return { all, k, second: V3(pos[68 * 4], 8.5, pos[68 * 4 + 1]) };
}

// One tree cuts the photo into 500 pieces; the same tree splits the line on the runway into 500.
const PIC = { w: 15.6, h: 15.6 * 708 / 1108, c: V3(-0.9, 8.6, 4) };
function split() {
  const R = rng(12), leaves = []; (function cut(x, y, w, h, n, path) {
    path = [...path, [x + w / 2, y + h / 2]]; if (n === 1) { leaves.push({ x, y, w, h, path }); return; }
    const a = n === 2 ? 1 : n === 3 ? 1 + Math.floor(R() * 2) : Math.round(n * (0.5 + (R() - 0.5) * 0.24)), f = a / n; // equal light, so equal area
    if (w * 1.565 > h * 1.15) { cut(x, y, w * f, h, a, path); cut(x + w * f, y, w * (1 - f), h, n - a, path); } else { cut(x, y, w, h * f, a, path); cut(x, y + h * f, w, h * (1 - f), n - a, path); }
  })(0, 0, 1, 1, 500, []); return leaves;
}
export async function pieces() {
  const L = split(), N = L.length, R = rng(31), map = await tex('img/talk.webp'); const fwd = PIC.c.clone().sub(EYE), D = fwd.length(); fwd.divideScalar(D); const right = V3().crossVectors(fwd, V3(0, 1, 0)).normalize(), up = V3().crossVectors(right, fwd);
  const rect = new Float32Array(N * 4), dep = new Float32Array(N * 4), end = []; const on = (u, v, k, o = V3()) => o.copy(PIC.c).addScaledVector(right, (u - 0.5) * PIC.w).addScaledVector(up, (0.5 - v) * PIC.h).sub(EYE).multiplyScalar(k).add(EYE);
  L.forEach((l, i) => { const cx = l.x + l.w / 2, cy = l.y + l.h / 2, him = Math.exp(-(((cx - 0.52) / 0.13) ** 2) - ((cy - 0.6) / 0.42) ** 2); // he is cut the least far apart, so he comes together first
    const r = R() * 2 - 1, k = 1 + r * mix(0.62, 0.36, him) * (r > 0 ? 0.85 : 0.72); rect.set([l.x, l.y, l.w, l.h], i * 4); dep.set([k, (R() - 0.5) * 0.10, (R() - 0.5) * 0.10, R()], i * 4); end.push(on(cx, cy, k)); });
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = N; g.setAttribute('iR', new THREE.InstancedBufferAttribute(rect, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(dep, 4));
  const u = { t: { value: map }, uE: { value: EYE }, uC: { value: PIC.c }, uX: { value: right }, uY: { value: up }, uF: { value: fwd }, uW: { value: new THREE.Vector2(PIC.w, PIC.h) }, uShow: { value: 0 }, uFar: { value: 0 }, uHit: { value: 0 }, uP: { value: new THREE.Vector2(9, 9) } };
  const m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, uniforms: u, vertexShader: /* glsl */`
    attribute vec4 iR, iD; uniform vec3 uE, uC, uX, uY; uniform vec2 uW, uP; uniform float uFar, uShow; varying vec3 w; varying vec2 q; varying vec4 r, d;
    void main(){ q = position.xy + .5; r = iR; d = iD; vec2 c = iR.xy + iR.zw*.5; vec2 uv = iR.xy + vec2(q.x, 1.-q.y)*iR.zw; vec3 on = uC + uX*(uv.x-.5)*uW.x + uY*(.5-uv.y)*uW.y; float near = exp(-dot((c-uP)*vec2(1.56,1.), (c-uP)*vec2(1.56,1.))*26.);
      float k = iD.x + (iD.x-1.)*uFar + position.x*iD.y + position.y*iD.z - near*.10; w = uE + (on - uE)*k; float s = smoothstep(iD.w*.75, iD.w*.75+.25, uShow); w.y -= (1.-s)*(1.-s)*7.; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); if (s < .001) gl_Position = vec4(2.,2.,2.,1.); }`, fragmentShader: /* glsl */`
    uniform sampler2D t; uniform vec3 uE, uC, uX, uY, uF; uniform vec2 uW; uniform float uShow, uHit; varying vec3 w; varying vec2 q; varying vec4 r, d;
    void main(){ vec3 ray = w - uE; ray *= dot(uC - uE, uF)/dot(ray, uF); vec3 on = uE + ray - uC; vec2 uv = vec2(dot(on, uX)/uW.x + .5, dot(on, uY)/uW.y + .5); // the photo is thrown from the eye onto whatever hangs there
      float dist = distance(cameraPosition, w); vec3 c = texture2D(t, uv).rgb; c = pow(c, vec3(1.04))*1.02; vec2 cell = uv*vec2(1108., 708.)*.5; float fw = fwidth(cell.x) + fwidth(cell.y); vec2 f = fract(cell)-.5; float dotm = smoothstep(.46, .30, length(f)); c = mix(c, c*dotm*1.9, smoothstep(.55, .16, fw)*.85);
      float s = smoothstep(d.w*.75, d.w*.75+.25, uShow); vec2 e = min(q, 1.-q)*r.zw*uW*d.x; float ed = min(e.x, e.y); float el = smoothstep(.045 + fwidth(ed), .045, ed)*(1.-uHit); c += SAF*el*.30; c *= mix(.80 + .2*d.w, 1., uHit); c += SAF*2.2*exp(-pow((s-.55)*7., 2.))*step(.01, s)*step(s, .985);
      if (!gl_FrontFacing) c = MID*.5 + SAF*el*.3; gl_FragColor = vec4(fogged(c*smoothstep(0., .7, s), dist*.8), 1.); }` })); m.frustumCulled = false; m.visible = false; scene.add(m);

  // the lines: they start as one under the saffron column, branch along the runway and rise to the piece they carry
  const SEG = 62, V = N * (SEG + 1) * 2, P = new Float32Array(V * 3), B = new Float32Array(V * 4), idx = new Uint32Array(N * SEG * 6), z0 = -79.5, z1 = -31; let vi = 0, ii = 0; const count = new Map(); L.forEach((l) => l.path.forEach((p, k) => { const key = k + ':' + p[0].toFixed(5) + p[1].toFixed(5); count.set(key, (count.get(key) || 0) + 1); }));
  L.forEach((l, i) => { const n = l.path.length - 1, X = l.path.map((p, k) => (0.5 - p[0]) * mix(5.2, 7.4, clamp(k / 9)) ), C = l.path.map((p, k) => count.get(k + ':' + p[0].toFixed(5) + p[1].toFixed(5))), e = end[i], j = rng(i)();
    for (let s = 0; s <= SEG; s++) { const t = s / SEG; let x, y, z, c = 1; if (t < 0.66) { const a = t / 0.66, k = a * 9.999, f = Math.min(n, Math.floor(k)), g2 = Math.min(n, f + 1); let h = clamp((k - f) * 1.5 - 0.25); h = h * h * (3 - 2 * h); x = mix(X[f], X[g2], h); c = mix(C[f], C[g2], h); y = 1.28; z = mix(z0, z1, a ** 0.92); } else { const a = (t - 0.66) / 0.34, h = a * a * (3 - 2 * a), b = a * a; x = mix(X[n], e.x, h); y = mix(1.28, e.y, b * (0.6 + 0.4 * a)); z = mix(z1, e.z, a); }
      for (const sd of [-1, 1]) { P.set([x, y, z], vi * 3); B.set([t, sd, c, j], vi * 4); if (s < SEG && sd < 0) { idx.set([vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2], ii); ii += 6; } vi++; } } });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(P, 3)); lg.setAttribute('b', new THREE.BufferAttribute(B, 4)); lg.setIndex(new THREE.BufferAttribute(idx, 1)); const lu = { uHead: { value: 0 }, uK: { value: 1 } };
  const lines = new THREE.Mesh(lg, mat({ ...ADD, side: THREE.DoubleSide, uniforms: lu, vertexShader: /* glsl */`
    attribute vec4 b; uniform float uHead; varying float sd, br, t, warm; void main(){ t = b.x; sd = b.y; vec4 m = viewMatrix*vec4(position, 1.); float z = max(-m.z, .2), wd = .014 + .030*pow(b.z/500., .5), r = max(wd, uPx*z*1.0); br = (wd/r)*(.35+.65*wd/r); m.x += sd*r*2.4; gl_Position = projectionMatrix*m; br *= 2.4/pow(b.z, .86); br *= smoothstep(uHead, uHead-.012, t)*(1. + 5.*exp(-pow((t-uHead)*42., 2.)));
      float f = fract(t*5. - uT*.55 + b.w); br *= .62 + 2.6*pow(f, 14.); br *= exp(-pow(z*.0115, 2.)); warm = b.w; }`, fragmentShader: `varying float sd, br, t, warm; uniform float uK; void main(){ float a = exp(-sd*sd*4.5); gl_FragColor = vec4(mix(SAF, SAF*.6+POW*.35, step(.82, warm)*smoothstep(.2,.7,t))*a*br*uK, 0.); }` })); lines.frustumCulled = false; lines.visible = false; lines.renderOrder = 6; scene.add(lines);

  // the runway itself
  const run = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.2, 78), mat({ vertexShader: 'varying vec3 w, n; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; n = normal; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `varying vec3 w, n; void main(){ float d = distance(cameraPosition, w); vec3 c = MID*.10*uAmb; if (n.y > .5) { float e = abs(abs(w.x)-3.1); c = MID*.16*uAmb + POW*.35*smoothstep(.03+fwidth(w.x), .03, e)*uAmb; float p = abs(fract(w.z/2.) - .5); c += MID*.12*smoothstep(.485, .5, p); } gl_FragColor = vec4(fogged(c, d), 1.); }` })); run.position.set(0, 0.6, -42); run.visible = false; scene.add(run);
  return { m, u, lines, lu, run, right, up, D };
}
