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
  const s = seats(), N = s.length, R = rng(3), pos = new Float32Array(N * 3), seed = new Float32Array(N * 4), ord = new Float32Array(N * 2), p = V3(), goal = V3(13.5, 6.4, -109); let best = 0, bd = 1e9;
  s.forEach(([r, y, u], i) => { at(r, u, p); p.y = y; pos.set([p.x + (R() - 0.5) * 0.16, y, p.z + (R() - 0.5) * 0.16], i * 3); const d = p.distanceTo(goal); if (d < bd) { bd = d; best = i; }
    seed.set([R(), R(), 0.86 + R() * 0.26, 0], i * 4); const block = Math.sin(Math.floor(u / 14) * 12.9 + (y > 11 ? 5 : 0)) * 43758.5; ord.set([clamp((Z0 - p.z) / 140 + (R() - 0.5) * 0.22), clamp((block - Math.floor(block)) * 0.72 + R() * 0.28)], i * 2); });
  const next = best + 1; [best, next].forEach((i, k) => { seed[i * 4 + 3] = 1; TWO[k].fromArray(pos, i * 3); });
  const quad = new THREE.PlaneGeometry(1, 1), mk = () => { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.instanceCount = N; g.setAttribute('iP', A); g.setAttribute('iS', B); g.setAttribute('iO', C); return g; };
  const A = new THREE.InstancedBufferAttribute(pos, 3), B = new THREE.InstancedBufferAttribute(seed, 4), C = new THREE.InstancedBufferAttribute(ord, 2);
  const LIT = /* glsl */`
    attribute vec3 iP; attribute vec4 iS; attribute vec2 iO;
    // how lit this person is, and how much the visitor's wave lifts them
    vec2 lit(){ float on = smoothstep(iO.x-.05, iO.x+.05, uOn*1.12-.05), off = smoothstep(iO.y-.05, iO.y+.05, uOff*1.12-.05)*(1.-iS.w*uTwo); float w = 0.;
      for (int i = 0; i < 8; i++) { float t = uT - uRip[i].w; if (t > 0. && t < 4.) { float d = distance(iP, uRip[i].xyz); float x = (d - t*24.)/(2.2 + t*1.6); w += exp(-x*x)*exp(-t*1.15); } }
      float d = distance(iP, uPtr); w += uPtrA*exp(-d*d*.018)*1.1; return vec2(on*(1.-off), min(w, 1.6)); }`;
  const body = new THREE.Mesh(mk(), mat({ alphaToCoverage: true, uniforms: { uPair: { value: TWO[0].clone().lerp(TWO[1], 0.5) } }, vertexShader: LIT + /* glsl */`
    varying vec2 v; varying vec4 c; varying float vd, vw, sp; uniform vec3 uPair;
    void main(){ vec2 l = lit(); vec3 f = cameraPosition - iP; sp = exp(-distance(iP, uPair)*.42)*uTwo; vec3 rt = normalize(vec3(f.z, 0., -f.x)); float sway = sin(uT*(.7+iS.y*.7) + iS.x*40.)*.05;
      v = vec2(position.x*1.0, (position.y+.5)*1.42); vec3 p = iP + rt*(v.x*iS.z + sway*v.y) + vec3(0., v.y*iS.z + .07*l.y*sin(uT*9.+iS.x*30.), 0.);
      c = vec4(iS.y, iS.w, l.x, iS.x); vw = l.y; vd = distance(cameraPosition, p); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`, fragmentShader: /* glsl */`
    varying vec2 v; varying vec4 c; varying float vd, vw, sp;
    void main(){ vec2 h = v - vec2(0., .93); float head = length(h*vec2(1.12, .92)) - .125; vec2 b = abs(v - vec2(0., .28)) - vec2(.10, .28); float torso = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .16;
      vec2 a = v - vec2(.22, .62); float arm = max(abs(a.x - a.y*.10) - .052, abs(a.y) - .5); arm = mix(9., arm, step(.35, c.z + c.y)); float d = min(min(head, torso), arm); float w = fwidth(d); float al = smoothstep(w, -w, d); if (al < .02) discard;
      float g = exp(-length(v - vec2(.24, 1.16))*3.2); vec3 light = mix(POW, SAF, max(c.y*uTwo, sat(vw))); float up = smoothstep(.2, 1.1, v.y);
      vec3 col = MID*(.06 + .34*up)*uAmb*(.5 + .8*c.w) + light*g*(.16 + vw*.5)*c.z + SAF*g*2.4*c.y*uTwo + SAF*sp*(.10 + .30*up)*(1.-c.y) + MID*uTwo*(1. + 3.*vw)*(.5*up + .5*smoothstep(.10, .0, abs(d))*up)*(.4 + c.w)*1.5; gl_FragColor = vec4(fogged(col, vd), al); }` }));
  const lights = (mir) => new THREE.Mesh(mk(), mat({ ...ADD, uniforms: { uM: { value: mir ? 1 : 0 } }, vertexShader: 'uniform float uM;' + LIT + /* glsl */`
    varying vec2 v; varying vec3 c; varying float k;
    void main(){ vec2 l = lit(); vec3 f = cameraPosition - iP; vec3 rt = normalize(vec3(f.z, 0., -f.x)); float bob = sin(uT*(.9+iS.y) + iS.x*40.);
      vec3 p = iP + rt*(.24*iS.z + bob*.05) + vec3(0., 1.18*iS.z + .03*bob + l.y*.34, 0.); if (uM > .5) p.y = -p.y;
      vec4 m = viewMatrix*vec4(p, 1.); float z = max(-m.z, .1), tw = .72 + .28*sin(uT*(1.3+iS.y*2.) + iS.x*90.), big = iS.w*uTwo; float core = .050 + .02*iS.x + .05*l.y + .10*big, r = max(core, uPx*z*.85); float e = core*core/(r*r);
      float warm = max(iS.w*uTwo, sat(l.y*1.15)), pw = .45 + 1.5*iS.x*iS.x; c = mix(mix(POW, vec3(.95,.86,.70), step(.72, iS.y)), SAF*1.25, warm)*(1.7*pw + 5.*l.y + 16.*big)*tw*l.x*(e*.8+.2); k = r;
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

export function floor(figure, name) { // the hall floor, black and wet: under it lie the mirrored lights, seen through
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 150), mat({ transparent: true, depthWrite: true, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: /* glsl */`
    varying vec3 w; void main(){ vec3 e = cameraPosition - w; float d = length(e); float f = clamp(pow(max(1. - abs(e.y)/d, 0.), 4.), 0., 1.); vec3 c = MID*.045*uAmb; gl_FragColor = vec4(fogged(c, d), .84 - .40*f); }` }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -78); m.renderOrder = -2; scene.add(m);
  // the stage he stands on: it catches the light of the hall and of the sign, and his shadow falls over it towards us
  const u = { him: { value: figure }, nm: { value: name.tex }, uN: { value: name.box } };
  const s = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), mat({ uniforms: u, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: /* glsl */`
    uniform sampler2D him, nm; uniform vec4 uN; varying vec3 w; // uN: left, bottom, width, height of the sign, on z -2.2
    float body(vec2 h, float l){ vec2 q = vec2(h.x/.659 + .5, (h.y - 1.1927)/1.8265); return textureLod(him, clamp(q, 0., 1.), l).r*step(abs(q.x-.5), .5)*step(q.y, 1.)*step(-.02, q.y); }
    void main(){ vec3 e = w - cameraPosition; float d = length(e); e /= d; vec3 r = vec3(e.x, -e.y, e.z); float el = r.y/length(r.xz), az = r.x/-r.z, lit = uOn*(1.-uOff);
      float fr = .05 + .95*pow(1. - r.y, 5.); float grain = .75 + .25*hash(floor(vec2(az*240., 1.))) + .22*sin(az*90. + sin(w.z*3.)*1.3)*sin(az*37.); float band = (exp(-pow((el-.10)/.085, 2.)) + .30*exp(-pow((el-.16)/.20, 2.)))*grain;
      float t = max(w.z, 0.)/max(-r.z, .001); float m = w.z > 0. ? body(w.xy + r.xy*t, 2.5 + 1.1*t) : 0.; // his mirror image
      vec3 L = vec3(-3., 10., -90.); vec3 l = L - w; float t2 = max(w.z, 0.)/-l.z; float sh = w.z > 0. ? body(vec2(w.x + l.x*t2, 1.2 + (l.y)*t2*1.5), 3.2 + .7*w.z) : 0.; sh = max(sh, w.z > 0. ? .8*exp(-pow(w.x/.34, 2.) - w.z*w.z*9.) : 0.);
      vec3 c = MID*.05 + (POW*.62*fr*band*(1.-.94*m) + (POW*.022 + COB*.030)*exp(-max(w.z+2., 0.)*.20)*(1.-.9*sh))*lit;
      float dx = max(max(uN.x - w.x, w.x - uN.x - uN.z), 0.), dz = w.z + 2.2; float sp = exp(-dx*1.5)*exp(-abs(dz)*.95); c += SAF*.075*sp*uSign*(1.-.8*sh); float tn = max(dz, 0.)/max(-r.z, .001); vec2 hn = w.xy + r.xy*tn; vec2 qn = vec2((hn.x-uN.x)/uN.z, (hn.y-uN.y)/uN.w); if (dz > 0. && qn.y < 1.3 && qn.y > -.6) c += SAF*.16*textureLod(nm, clamp(qn, 0., 1.), 5.5).g*fr*3.*uSign*smoothstep(1.3, .8, qn.y)*smoothstep(-.6, .1, qn.y)*smoothstep(-.03, .0, qn.x)*smoothstep(1.03, 1., qn.x);
      float edge = smoothstep(-2.86, -2.93, w.z); c += POW*.16*edge*lit; gl_FragColor = vec4(c, 1.); }` })); s.rotation.x = -Math.PI / 2; s.position.set(0, 1.2, 4.05); scene.add(s);
  const lip = new THREE.Mesh(new THREE.PlaneGeometry(60, 1.2), mat({ side: THREE.DoubleSide, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(MID*.05, 1.); }' })); lip.position.set(0, 0.6, -2.95); scene.add(lip);
  return { hall: m, stage: s, lip };
}

export function beams() { // cheap volumes: open cones, bright where the eye looks along the skin
  const g = new THREE.CylinderGeometry(0.04, 1, 1, 40, 1, true); g.translate(0, -0.5, 0); const list = [], R = rng(21);
  const add = (x, y, z, tx, tz, r, c, i, sp) => { const m = new THREE.Mesh(g, mat({ ...ADD, side: THREE.DoubleSide, uniforms: { uC: { value: c }, uI: { value: i }, uK: { value: 0 } }, vertexShader: /* glsl */`
      varying vec2 v; varying vec3 n, e, w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; v = uv; n = normalize(mat3(modelMatrix)*vec3(normal.x, 0., normal.z)); e = cameraPosition - p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`, fragmentShader: /* glsl */`
      uniform vec3 uC; uniform float uI, uK; varying vec2 v; varying vec3 n, e, w; void main(){ float l = length(e); float f = pow(abs(dot(normalize(n), e/l)) + 1e-4, 2.6); float t = clamp(1.-v.y, 0., 1.); float a = f*pow(max(1.-t, 0.), 1.4)*smoothstep(0., .02, t)*smoothstep(1., .8, t);
        float s = sin(w.x*.35 + uT*.23)*sin(w.y*.5 - uT*.31)*sin(w.z*.3 + uT*.17); a *= .82 + .30*s; a *= smoothstep(1., 9., l); gl_FragColor = vec4(uC*a*uI*uK, 0.); }` }));
    m.position.set(x, y, z); m.userData = { tx, tz, r, sp, ph: R() * 6.28, y }; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); list.push(m); return m; };
  const P = new THREE.Vector3(0.40, 0.58, 0.95), B = new THREE.Vector3(0.05, 0.16, 0.62);
  for (const [x, z, tx, tz, r, c, i, sp] of [[-26, -70, -6, -62, 4.2, B, 0.17, 0.13], [-6, -96, -16, -58, 4.4, P, 0.040, 0.17], [16, -92, 4, -66, 4.4, B, 0.15, 0.11], [28, -66, 10, -60, 4.0, P, 0.045, 0.15]]) add(x, 31, z, tx, tz, r, c, i, sp);
  const X = V3(1, 0, 0), D = V3(0, 0, 0), Y = V3(0, -1, 0);
  return { list, tick(t, k) { for (const m of list) { const u = m.userData; m.visible = k > 0.002; m.material.uniforms.uK.value = k; D.set(u.tx + Math.sin(t * u.sp + u.ph) * 5 - m.position.x, -u.y, u.tz + Math.cos(t * u.sp * 0.8 + u.ph) * 4 - m.position.z); const L = D.length(); m.quaternion.setFromUnitVectors(Y, D.divideScalar(L)); m.scale.set(u.r, L, u.r); } } };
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
export const SIGN = { W: 2048, H: 340, px: 236, x: 4, y: 236 };
// his name as a lit sign on the edge of the stage: flat faces, thin, on a slim frame
export function sign(text) {
  const c = document.createElement('canvas').getContext('2d'), f = (p) => `800 extra-expanded ${p}px Anybody`; c.font = f(100); SIGN.px = Math.floor(100 * (SIGN.W - 8) / c.measureText(text).width); SIGN.y = Math.round(SIGN.px * 0.86);
  const tx = letters([text], f(SIGN.px), SIGN.px, 0, SIGN.W, SIGN.H, 26, SIGN.x, SIGN.y), root = new THREE.Group(), box = new THREE.Vector4(-4.4, 1.5, 4, 0.7); scene.add(root);
  const VS = 'varying vec2 v; varying vec3 w; void main(){ v = uv; vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }', q = new THREE.PlaneGeometry(1, 1); q.translate(0.5, 0.5, 0);
  const back = new THREE.Mesh(q, mat({ transparent: true, depthWrite: false, uniforms: { t: { value: tx } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; varying vec2 v; varying vec3 w; void main(){ float a = smoothstep(.3, .7, texture2D(t, v).g); if (a < .01) discard; gl_FragColor = vec4(MID*.25 + SAF*.11*uSign, a); }' })); back.position.z = -0.035;
  const face = new THREE.Mesh(q, mat({ transparent: true, depthWrite: false, uniforms: { t: { value: tx } }, vertexShader: VS, fragmentShader: /* glsl */`
    uniform sampler2D t; varying vec2 v; varying vec3 w; void main(){ vec4 s = texture2D(t, v); float k = fwidth(s.g)*.7; float a = smoothstep(.5-k, .5+k, s.g); if (a < .01) discard; vec3 on = SAF*(.90 + .30*smoothstep(.1, .9, s.r)) + vec3(.02,.03,.010)*smoothstep(.4, 1., s.r); gl_FragColor = vec4(mix(MID*.4 + POW*.012, on, uSign), a); }` }));
  // the light it gives to the haze round it
  const air = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat({ ...ADD, vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ vec2 q = vec2(max(abs(v.x)-.62, 0.)*2.6, v.y); float d = dot(q, q); gl_FragColor = vec4(SAF*.050*exp(-d*4.2)*smoothstep(1., .4, d)*uSign*(.9 + .1*sin(v.x*9. + uT*.3)), 0.); }' })); air.position.z = -0.2;
  const steel = mat({ vertexShader: 'varying vec3 n; void main(){ n = normal; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; void main(){ gl_FragColor = vec4(MID*.12 + SAF*(.02 + .10*max(n.y, 0.))*uSign, 1.); }' }), cube = new THREE.BoxGeometry(1, 1, 1), bars = Array.from({ length: 6 }, () => new THREE.Mesh(cube, steel));
  root.add(back, face, air, ...bars); [back, face].forEach((m) => m.renderOrder = 6); air.renderOrder = 5;
  // laid on the page: the headline element decides where it hangs
  function fit(a, w) { const h = w * SIGN.H / SIGN.W, base = a.y - h * (SIGN.y / SIGN.H) - w * 0.006; root.position.set(a.x, 0, a.z); for (const m of [back, face]) { m.position.x = 0; m.position.y = a.y - h; m.scale.set(w, h, 1); } air.position.x = w / 2; air.position.y = a.y - h * 0.4; air.scale.set(w * 1.5, h * 4.4, 1); box.set(a.x, a.y - h, w, h);
    bars[0].position.set(w / 2, base, -0.03); bars[0].scale.set(w, 0.014, 0.03); bars[5].visible = false; [0.03, 0.34, 0.66, 0.97].forEach((k, i) => { const b = bars[i + 1], y = Math.max(0.02, base - 1.2); b.position.set(w * k, 1.2 + y / 2, -0.03); b.scale.set(0.014, y, 0.03); }); }
  return { root, face, tex: tx, box, fit };
}
