// The hall: bowl, 10,000 people with a light each, floor, beams, and the two signs (one on, one off).
import { THREE, V3, mat, ADD, scene, rng, clamp } from './core.js';
const STR = 84, Z0 = 6, ZC = Z0 - STR; // straight side, where it starts, centre of the far curve
export const ROWS = []; for (let k = 0; k < 16; k++) ROWS.push([27.4 + 0.92 * k, 1.55 + 0.49 * k]); for (let k = 0; k < 14; k++) ROWS.push([43.2 + 0.9 * k, 12.6 + 0.64 * k]);
const at = (r, u, out) => { const C = Math.PI * r; if (u < STR) return out.set(-r, 0, Z0 - u); if (u < STR + C) { const a = (u - STR) / r; return out.set(-r * Math.cos(a), 0, ZC - r * Math.sin(a)); } return out.set(r, 0, ZC + (u - STR - C)); };

function seats() {
  const all = (gap) => { const o = []; ROWS.forEach(([r, y], k) => { const L = 2 * STR + Math.PI * r, blocks = 20; for (let b = 0; b < blocks; b++) { const w = L / blocks - 1.5; const n = Math.floor(w / gap); for (let i = 0; i <= n; i++) o.push([r, y, L / blocks * b + 0.75 + (w - n * gap) / 2 + i * gap, k]); } }); return o; };
  let a = 0.4, b = 2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; all(m).length >= 10000 ? a = m : b = m; }
  const s = all(a), R = rng(9); while (s.length > 10000) s.splice(Math.floor(R() * s.length), 1); return s;
}
export const TWO = [V3(), V3()];
export function crowd() {
  const s = seats(), N = s.length, R = rng(3), pos = new Float32Array(N * 3), seed = new Float32Array(N * 4), ord = new Float32Array(N * 2), p = V3(), goal = V3(-7.5, 6.5, -112); let best = 0, bd = 1e9;
  s.forEach(([r, y, u], i) => { at(r, u, p); p.y = y; pos.set([p.x + (R() - 0.5) * 0.16, y, p.z + (R() - 0.5) * 0.16], i * 3); const d = p.distanceTo(goal); if (d < bd) { bd = d; best = i; }
    seed.set([R(), R(), 0.86 + R() * 0.26, 0], i * 4); const block = Math.sin(Math.floor(u / 14) * 12.9 + (y > 11 ? 5 : 0)) * 43758.5; ord.set([clamp((Z0 - p.z) / 140 + (R() - 0.5) * 0.22), clamp((block - Math.floor(block)) * 0.72 + R() * 0.28)], i * 2); });
  const next = best + 1; [best, next].forEach((i, k) => { seed[i * 4 + 3] = 1; TWO[k].fromArray(pos, i * 3); });
  const quad = new THREE.PlaneGeometry(1, 1), mk = () => { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.instanceCount = N; g.setAttribute('iP', A); g.setAttribute('iS', B); g.setAttribute('iO', C); return g; };
  const A = new THREE.InstancedBufferAttribute(pos, 3), B = new THREE.InstancedBufferAttribute(seed, 4), C = new THREE.InstancedBufferAttribute(ord, 2);
  const LIT = /* glsl */`
    attribute vec3 iP; attribute vec4 iS; attribute vec2 iO;
    // how lit this person is, and how much the visitor's wave lifts them
    vec2 lit(){ float on = smoothstep(iO.x-.05, iO.x+.05, uOn*1.12-.05), off = smoothstep(iO.y-.05, iO.y+.05, uOff*1.12-.05)*(1.-iS.w); float w = 0.;
      for (int i = 0; i < 8; i++) { float t = uT - uRip[i].w; if (t > 0. && t < 4.) { float d = distance(iP, uRip[i].xyz); float x = (d - t*24.)/(2.2 + t*1.6); w += exp(-x*x)*exp(-t*1.15); } }
      float d = distance(iP, uPtr); w += uPtrA*exp(-d*d*.018)*1.1; return vec2(on*(1.-off), min(w, 1.6)); }`;
  const body = new THREE.Mesh(mk(), mat({ alphaToCoverage: true, uniforms: { uPair: { value: TWO[0].clone().lerp(TWO[1], 0.5) } }, vertexShader: LIT + /* glsl */`
    varying vec2 v; varying vec4 c; varying float vd, vw, sp; uniform vec3 uPair;
    void main(){ vec2 l = lit(); vec3 f = cameraPosition - iP; sp = exp(-distance(iP, uPair)*.42)*uOff; vec3 rt = normalize(vec3(f.z, 0., -f.x)); float sway = sin(uT*(.7+iS.y*.7) + iS.x*40.)*.05;
      v = vec2(position.x*1.0, (position.y+.5)*1.42); vec3 p = iP + rt*(v.x*iS.z + sway*v.y) + vec3(0., v.y*iS.z + .07*l.y*sin(uT*9.+iS.x*30.), 0.);
      c = vec4(iS.y, iS.w, l.x, iS.x); vw = l.y; vd = distance(cameraPosition, p); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`, fragmentShader: /* glsl */`
    varying vec2 v; varying vec4 c; varying float vd, vw, sp;
    void main(){ vec2 h = v - vec2(0., .93); float head = length(h*vec2(1.12, .92)) - .125; vec2 b = abs(v - vec2(0., .28)) - vec2(.10, .28); float torso = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .16;
      vec2 a = v - vec2(.22, .62); float arm = max(abs(a.x - a.y*.10) - .052, abs(a.y) - .5); arm = mix(9., arm, step(.35, c.z + c.y)); float d = min(min(head, torso), arm); float w = fwidth(d); float al = smoothstep(w, -w, d); if (al < .02) discard;
      float g = exp(-length(v - vec2(.24, 1.16))*3.2); vec3 light = mix(POW, SAF, max(c.y*uOff, sat(vw))); float up = smoothstep(.2, 1.1, v.y);
      vec3 col = MID*(.06 + .34*up)*uAmb*(.5 + .8*c.w) + light*g*(.16 + vw*.5)*c.z + SAF*g*2.4*c.y*uOff + SAF*sp*(.10 + .30*up)*(1.-c.y) + MID*uOff*(.5*up + .5*smoothstep(.10, .0, abs(d))*up)*(.4 + c.w)*1.5; gl_FragColor = vec4(fogged(col, vd), al); }` }));
  const lights = (mir) => new THREE.Mesh(mk(), mat({ ...ADD, uniforms: { uM: { value: mir ? 1 : 0 } }, vertexShader: 'uniform float uM;' + LIT + /* glsl */`
    varying vec2 v; varying vec3 c; varying float k;
    void main(){ vec2 l = lit(); vec3 f = cameraPosition - iP; vec3 rt = normalize(vec3(f.z, 0., -f.x)); float bob = sin(uT*(.9+iS.y) + iS.x*40.);
      vec3 p = iP + rt*(.24*iS.z + bob*.05) + vec3(0., 1.18*iS.z + .03*bob + l.y*.34, 0.); if (uM > .5) p.y = -p.y;
      vec4 m = viewMatrix*vec4(p, 1.); float z = max(-m.z, .1), tw = .72 + .28*sin(uT*(1.3+iS.y*2.) + iS.x*90.), big = iS.w*uOff; float core = .050 + .02*iS.x + .05*l.y + .10*big, r = max(core, uPx*z*.85); float e = core*core/(r*r);
      float warm = max(iS.w*uOff, sat(l.y*1.15)), pw = .45 + 1.5*iS.x*iS.x; c = mix(mix(POW, vec3(.95,.86,.70), step(.72, iS.y)), SAF*1.25, warm)*(1.7*pw + 5.*l.y + 16.*big)*tw*l.x*(e*.8+.2); k = r;
      c *= exp(-pow(z*.0045, 2.)); float s = 7.; if (uM > .5) { c *= .16; m.y += position.y*r*s*9.; } m.xy += position.xy*r*s*2.; v = position.xy*2.*s; gl_Position = projectionMatrix*m; if (l.x < .01) gl_Position = vec4(2.,2.,2.,1.); }`, fragmentShader: /* glsl */`
    varying vec2 v; varying vec3 c; varying float k; void main(){ float d = dot(v, v); float a = exp(-d*.9) + .035*exp(-d*.10); a *= smoothstep(49., 30., d); gl_FragColor = vec4(c*a, 0.); }` }));
  const L = lights(false), Mi = lights(true); [body, L, Mi].forEach((m) => { m.frustumCulled = false; scene.add(m); }); Mi.renderOrder = -3; L.renderOrder = 4; return { body, L, Mi };
}

export function bowl() {
  const prof = [[26.6, 0, 0], [26.6, 1.5, 0.5], [26.6, 1.5, 1], [42.1, 9.3, 2], [42.1, 9.3, 2.01], [42.1, 12.4, 3], [42.4, 12.4, 4], [55.6, 21.6, 5], [55.6, 21.6, 5.01], [55.6, 31, 6]], nu = 90, pos = [], a = [], idx = [], p = V3(), np = prof.length;
  for (let i = 0; i <= nu; i++) for (const [r, y, k] of prof) { const L = 2 * STR + Math.PI * r; at(r, L * i / nu, p); pos.push(p.x, y, p.z); a.push(26.6 * i / nu * 9.4, k); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < np - 1; j++) { const A = i * np + j, B = A + np; idx.push(A, B, A + 1, B, B + 1, A + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, vertexShader: 'attribute vec2 a; varying vec2 v; varying vec3 w; void main(){ v = a; w = position; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }', fragmentShader: /* glsl */`
    varying vec2 v; varying vec3 w; void main(){ float k = v.y; vec3 c = MID*.10; float d = distance(cameraPosition, w); float lit = uOn*(1.-uOff);
      if (k > 1. && k < 2.) { float s = fract((k-1.)*16.9); c = MID*(.05 + .22*smoothstep(.55, .95, s)); } else if (k > 4. && k < 5.) { float s = fract((k-4.)*14.5); c = MID*(.05 + .22*smoothstep(.55, .95, s)); }
      else if (k <= .5) { c = MID*.25*smoothstep(1.6, .2, w.y); } c *= uAmb; c += POW*.006*lit*step(1., k);
      float wl = fwidth(w.y)*.8; float r1 = smoothstep(.045+wl, .045, abs(w.y-1.42))*step(k, .6), r2 = smoothstep(.09+wl, .09, abs(w.y-11.4))*step(2., k)*step(k, 3.01);
      float seg = .75 + .25*step(.06, fract(v.x*.5)); c += (r1*.55 + r2*.8)*mix(COB*.9, POW, .28)*seg*(.16 + .84*lit)*min(1., uOn*1.5);
      c *= 1. - .6*smoothstep(21., 31., w.y); gl_FragColor = vec4(fogged(c, d), 1.); }` })); m.frustumCulled = false; scene.add(m); return m;
}

export function floor() { // black and wet: things under it are the mirrored lights, seen through
  const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 140), mat({ transparent: true, depthWrite: true, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: /* glsl */`
    varying vec3 w; void main(){ vec3 e = cameraPosition - w; float d = length(e); float f = pow(max(1. - abs(e.y)/d, 0.), 4.); vec3 c = MID*.05*uAmb + SAF*.030*uSign*exp(-dot(w.xz-vec2(-8.,-27.), w.xz-vec2(-8.,-27.))*.006);
      vec2 g = abs(fract(w.xz/vec2(2.4, 1.2)) - .5); f = clamp(f, 0., 1.); float ln = smoothstep(.492, .5, max(g.x, g.y))*exp(-d*.05); c += MID*.10*ln*uAmb; gl_FragColor = vec4(fogged(c, d), .82 - .42*f); }` }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -50); m.renderOrder = -2; scene.add(m); return m;
}

export function beams() { // cheap volumes: open cones, bright where the eye looks along the skin
  const g = new THREE.CylinderGeometry(0.04, 1, 1, 40, 1, true); g.translate(0, -0.5, 0); const list = [], R = rng(21);
  const add = (x, y, z, tx, tz, r, c, i, sp) => { const m = new THREE.Mesh(g, mat({ ...ADD, side: THREE.DoubleSide, uniforms: { uC: { value: c }, uI: { value: i }, uK: { value: 0 } }, vertexShader: /* glsl */`
      varying vec2 v; varying vec3 n, e, w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; v = uv; n = normalize(mat3(modelMatrix)*vec3(normal.x, 0., normal.z)); e = cameraPosition - p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`, fragmentShader: /* glsl */`
      uniform vec3 uC; uniform float uI, uK; varying vec2 v; varying vec3 n, e, w; void main(){ float l = length(e); float f = pow(abs(dot(normalize(n), e/l)) + 1e-4, 2.6); float t = clamp(1.-v.y, 0., 1.); float a = f*pow(max(1.-t, 0.), 1.4)*smoothstep(0., .02, t)*smoothstep(1., .8, t);
        float s = sin(w.x*.35 + uT*.23)*sin(w.y*.5 - uT*.31)*sin(w.z*.3 + uT*.17); a *= .82 + .30*s; a *= smoothstep(1., 9., l); gl_FragColor = vec4(uC*a*uI*uK, 0.); }` }));
    m.position.set(x, y, z); m.userData = { tx, tz, r, sp, ph: R() * 6.28, y }; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); list.push(m); return m; };
  const P = new THREE.Vector3(0.40, 0.58, 0.95), B = new THREE.Vector3(0.05, 0.16, 0.62);
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; add(-20 + i * 10, 29, -52 - (i % 2) * 22, (-20 + i * 10) * 0.3 + s * 5, -66 + i * 3, 3.6, i % 2 ? P : B, i % 2 ? 0.050 : 0.16, 0.16 + 0.05 * i); }
  const X = V3(1, 0, 0), D = V3(0, 0, 0), Y = V3(0, -1, 0);
  return { list, tick(t, k) { for (const m of list) { const u = m.userData; m.visible = k > 0.002; m.material.uniforms.uK.value = k; D.set(u.tx + Math.sin(t * u.sp + u.ph) * 9 - m.position.x, -u.y, u.tz + Math.cos(t * u.sp * 0.8 + u.ph) * 7 - m.position.z); const L = D.length(); m.quaternion.setFromUnitVectors(Y, D.divideScalar(L)); m.scale.set(u.r, L, u.r); } } };
}

// ---- signs ----
function edt(f, w, h) { // exact squared distance to the nearest 0, Felzenszwalb
  const n = Math.max(w, h), d = new Float32Array(n), v = new Int16Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
  const row = (o, st, len) => { for (let q = 0; q < len; q++) g[q] = f[o + q * st]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s; do { const p = v[k]; s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + g[p]; } for (let q = 0; q < len; q++) f[o + q * st] = d[q]; };
  for (let x = 0; x < w; x++) row(x, w, h); for (let y = 0; y < h; y++) row(y * w, 1, w); return f;
}
function letters(lines, font, px, lh, W, H, R, x0, y0) { // text as a distance map: how deep inside a stroke, 0 to 1 over R px
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.font = font; x.textBaseline = 'alphabetic'; lines.forEach((l, i) => x.fillText(l, x0, y0 + i * lh));
  const im = x.getImageData(0, 0, W, H), n = W * H, f = new Float32Array(n), out = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const a = im.data[i * 4 + 3] / 255; f[i] = a > 0.5 ? 1e8 : 0; } edt(f, W, H);
  for (let i = 0; i < n; i++) { const a = im.data[i * 4 + 3]; out[i * 4] = Math.min(255, Math.sqrt(f[i]) / R * 255); out[i * 4 + 1] = a; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, W, H); t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export const NAME = { W: 2048, H: 860, px: 425, lh: 372, x: 4, y: 352 }, OFF = { W: 2048, H: 210, px: 124, x: 40, y: 138 };
const fit = (text, font, px, w) => { const x = document.createElement('canvas').getContext('2d'); x.font = font(px); return Math.floor(px * w / x.measureText(text).width); };
export function signs() {
  const root = new THREE.Group(); scene.add(root); const S = 17.6 / 2048; // metres per texture px
  const nf = (p) => `800 extra-expanded ${p}px Anybody`, of = (p) => `420 expanded ${p}px Anybody`; NAME.px = fit('Lucas', nf, NAME.px, NAME.W - 12); OFF.px = fit('Building in stealth right now.', of, OFF.px, OFF.W - 80);
  const nameT = letters(['Lucas', 'Duys'], nf(NAME.px), NAME.px, NAME.lh, NAME.W, NAME.H, 34, NAME.x, NAME.y), offT = letters(['Building in stealth right now.'], of(OFF.px), OFF.px, 0, OFF.W, OFF.H, 9, OFF.x, OFF.y);
  const VS = 'varying vec2 v; varying vec3 w; void main(){ v = uv; vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }';
  const name = new THREE.Group(); root.add(name); const plane = new THREE.PlaneGeometry(NAME.W * S, NAME.H * S), side = mat({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { t: { value: nameT } }, vertexShader: VS, fragmentShader: /* glsl */`
    uniform sampler2D t; varying vec2 v; varying vec3 w; void main(){ vec4 s = texture2D(t, v); if (s.g < .3) discard; gl_FragColor = vec4(fogged(MID*.35*uAmb + SAF*(.012 + .10*uSign), distance(cameraPosition, w)), s.g); }` });
  for (let i = 9; i >= 1; i--) { const m = new THREE.Mesh(plane, side); m.position.z = -i * 0.075; name.add(m); }
  const face = new THREE.Mesh(plane, mat({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { t: { value: nameT } }, vertexShader: VS, fragmentShader: /* glsl */`
    uniform sampler2D t; varying vec2 v; varying vec3 w; void main(){ vec4 s = texture2D(t, v); float w1 = fwidth(s.g); float a = smoothstep(.5-w1, .5+w1, s.g); if (a < .02) discard; float trim = smoothstep(.06, .13, s.r);
      vec3 on = SAF*(.92 + .42*smoothstep(.15, 1., s.r)); vec3 off = MID*(.16 + .5*(1.-smoothstep(.0, .22, s.r)))*uAmb + POW*.02*(1.-smoothstep(.02, .10, s.r)); float d = distance(w, uPtr); vec3 c = mix(off, on, uSign*trim) + SAF*.05*uSign; c += POW*.05*(1.-uSign)*exp(-d*d*.05)*uPtrA; gl_FragColor = vec4(fogged(c, distance(cameraPosition, w)*.5), a); }` })); name.add(face);
  // the sign that is off: glass tubes that only show what light falls on them
  const off = new THREE.Mesh(new THREE.PlaneGeometry(OFF.W * S, OFF.H * S), mat({ side: THREE.DoubleSide, transparent: true, uniforms: { t: { value: offT }, uCam: { value: 1 } }, vertexShader: VS, fragmentShader: /* glsl */`
    uniform sampler2D t; uniform float uCam; varying vec2 v; varying vec3 w; void main(){ vec2 px = 1./vec2(2048., 210.); vec4 s = texture2D(t, v); float a = smoothstep(.25, .75, s.g); if (a < .01) discard;
      float h = s.r; vec2 g = vec2(texture2D(t, v+vec2(px.x*1.5,0.)).r - texture2D(t, v-vec2(px.x*1.5,0.)).r, texture2D(t, v+vec2(0.,px.y*1.5)).r - texture2D(t, v-vec2(0.,px.y*1.5)).r); float nz = clamp(h, 0., 1.); vec3 n = normalize(vec3(-g*2.2, .25 + nz));
      vec3 e = normalize(cameraPosition - w); vec3 lp = uPtr + vec3(0., 0., 7.); vec3 l = lp - w; float ld = length(l); l /= ld; float sp = pow(max(dot(n, normalize(l + e)), 0.), 22.); float near = exp(-pow(distance(w.xy, uPtr.xy)*.26, 2.))*uPtrA;
      vec3 up = normalize(vec3(-.2, 1., .5)); float top = pow(max(dot(n, up), 0.), 3.); float cam = exp(-pow(distance(cameraPosition, w)*.085, 2.));
      vec3 c = POW*(.075 + .16*(1.-nz)) + SAF*.55*top*uSign + POW*(sp*1.6 + .35)*near + POW*cam*(.35 + 1.6*pow(max(dot(n, e), 0.), 14.)); gl_FragColor = vec4(c, a); }` }));
  off.position.y = -(NAME.H / 2 + OFF.H / 2 - 20) * S; root.add(off); off.renderOrder = 2;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(OFF.W * S, OFF.H * S), mat({ side: THREE.DoubleSide, uniforms: { t: { value: offT } }, vertexShader: VS, fragmentShader: `
    uniform sampler2D t; varying vec2 v; varying vec3 w; void main(){ vec2 q = min(v, 1.-v)*vec2(2048., 210.); float e = min(q.x, q.y); float sh = textureLod(t, v + vec2(-.003, .05), 3.).g; vec3 c = vec3(.0012,.0018,.0052)*(1.-.7*sh) + (MID*.5*uAmb + SAF*.10*uSign*step(.5, v.y))*smoothstep(7., 5., e); gl_FragColor = vec4(c, 1.); }` })); board.position.set(0, off.position.y, -0.12); root.add(board);
  const bar = new THREE.BoxGeometry(1, 1, 1), steel = mat({ vertexShader: 'varying vec3 w; varying vec3 n; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; n = normal; gl_Position = projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying vec3 w; varying vec3 n; void main(){ gl_FragColor = vec4(fogged(MID*(.12 + .4*max(n.y,0.))*uAmb + SAF*.035*uSign*max(n.z, .2), distance(cameraPosition, w)), 1.); }' });
  const add = (x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(bar, steel); m.position.set(x, y, z); m.scale.set(sx, sy, sz); root.add(m); };
  const w = NAME.W * S, h = NAME.H * S; add(0, h * 0.5 - 1.3, -0.85, w * 1.02, 0.1, 0.1); add(0, -h * 0.02, -0.85, w * 1.02, 0.1, 0.1); add(0, off.position.y, -0.35, w * 0.98, 0.05, 0.05); for (const k of [-0.42, -0.14, 0.14, 0.42]) add(k * w, 9.5, -0.95, 0.05, 28, 0.05);
  return { root, name, off, S, face };
}
