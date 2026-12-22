import { Paint, coat, load, hex, rng, STRIDE as F } from './paint.js';
import { Marks, COL, crowd, race, fan, easel, easelCoat, laptop } from './scenes.js';
import { recall } from './recall.js';
import { folders } from './folders.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const secs = $$('main section'), posters = secs.map((s) => $('.poster', s)), nav = $('nav'), dab = $('nav i');
const PAPER = hex('#EADFCB'), T0 = 0.46; // the picture starts when the coat is down
const L = {}; let P, cur = -1, queued = -1, tl = null, dirty = true, raf = 0, then = 0;

function layout() {
  const W = L.W = innerWidth, H = L.H = $('#paint').clientHeight, phone = L.phone = W <= 800; L.strip = phone ? 62 : 88; L.rim = H - L.strip - (phone ? 2 : 0);
  if (phone) { L.px = 0; L.pw = W; L.py = Math.round(Math.max(H * 0.42, 300)); L.ph = L.rim - L.py; } else { L.px = Math.round(W * 0.44); L.pw = W - L.px; L.py = 0; L.ph = L.rim; }
  let sw = phone ? W - 40 : Math.min(L.pw * 0.86, L.ph * 1.12), sh = sw * (phone ? 0.7 : 0.66), lap = sw * 0.21; if (sh + lap > L.ph * 0.94) { sh = L.ph * 0.94 - lap; } // screen of the laptop
  const S = L.S = { w: Math.round(sw), h: Math.round(sh), x: Math.round(L.px + (L.pw - sw) * (phone ? 0.5 : 0.36)), y: Math.round(L.py + Math.max(phone ? 14 : 60, (L.ph - sh - lap) * 0.5)) };
  const kw = phone ? 92 : Math.min(W * 0.115, H * 0.2);
  for (const [k, v] of Object.entries({ px: L.px, pw: L.pw, py: L.py, ph: L.ph, sx: S.x, sy: S.y, sw: S.w, sh: S.h, kw })) root.style.setProperty('--' + k, v + 'px');
  root.style.setProperty('--kx', phone ? W - kw - 14 + 'px' : 'calc(var(--edge) - ' + kw * 0.1 + 'px)'); root.style.setProperty('--ky', (phone ? L.rim - kw * 0.95 : H * 0.70) + 'px');
}
function sizeCanvas() { const c = $('#paint'), d = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4.6e6 / (L.W * L.H)))); c.width = Math.round(L.W * d); c.height = Math.round(L.H * d); return d; }

// ---------- pictures
const pics = {}; const fetchPic = (n) => pics[n] ||= load(n, 0, 1, 0.07).then((p) => { p.sdf = p.img && P.imageTex(p.img); return p; });
const place = { // where a planned painting sits; s is its height in pixels
  behind: (a) => L.phone ? { s: Math.max(L.ph * 1.02, L.W * 0.98), x: (s) => L.W * 0.52 - s * 1.33 } : { s: Math.max(L.ph * 1.005, Math.min(L.W / a, L.ph * 1.12)), x: (s) => L.W - s * a + 4 },
  talk: (a) => L.phone ? { s: Math.max(L.ph, L.W * 1.0), x: () => -10 } : { s: L.ph * 1.01, x: (s) => Math.min(L.px - 20, L.W - s * a + 20) },
  portrait: (a) => L.phone ? { s: Math.max(L.ph, L.W * 1.02), x: (s) => L.W * 0.5 - s * 0.62 } : { s: L.ph * 1.01, x: (s) => L.W - s * a + 20 },
};
async function picture(name) { const p = await fetchPic(name), q = place[name](p.aspect), s = q.s, x = q.x(s), y = L.rim + 8 - s; p.at = { x, y, s }; const d = p.data.slice(); for (let i = 0; i < d.length; i += F) { d[i + 12] = T0 + d[i + 12] * 0.95; d[i + 13] *= 0.95; } return { layers: [{ data: d, o: { x, y, s, sdf: p.sdf, sbox: [0, 0, p.aspect, 1] }, order: true }], pic: p }; }
const COATS = ['#1F4AA8', '#F6C232', '#1F5C3A', '#FFF6E0', '#5FA3A0', '#101B40'].map(hex); let top = 0;
let E, C, fanNow, sway = 0;
const make = {
  now: () => picture('behind'), talk: () => picture('talk'), contact: () => picture('portrait'),
  stealth() { E = easel(L, T0); const c = $('#easel').style; c.left = E.x + 'px'; c.top = E.y + 'px'; c.width = E.w + 'px'; c.height = E.h + 'px'; wiped.fill(0); done = 0; const mask = rectMask(E); return { layers: [{ data: E.strokes }, { data: easelCoat(E, COATS[(top + COATS.length - 1) % COATS.length], T0 + 0.3, 3, 0.1), o: mask }, { data: easelCoat(E, COATS[top], T0 + 0.42, 4), o: mask }], after: () => { if (!top && !L.hinted) { L.hinted = 1; const y = E.y + E.h * 0.34; wipe(E.x - E.w * 0.06, y + E.h * 0.1, E.x + E.w * 0.86, y - E.h * 0.02, 0.5); } } }; },
  antler() { C = crowd(L, T0); return { layers: [{ data: C.under }, { data: C.dabs }, { data: C.two }] }; },
  contest() { const r = race(L, T0); return { layers: [{ data: r.ground }], dyn: r }; },
  cape() { const r = fanNow = fan(L, T0 + 0.02); return { layers: [], dyn: r }; },
  recall: () => ({ layers: [{ data: laptop(L, L.S, T0 - 0.1) }] }), 'recall-find': () => ({ layers: [{ data: laptop(L, L.S, T0 - 0.1) }] }),
  work: () => ({ layers: [] }),
};
function rectMask(R) { if (R.o) return R.o; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(2px)'; g.fillStyle = '#fff'; g.fillRect(10, 10, 236, 236); const k = 256 / 236; return R.o = { sdf: P.imageTex(c), sbox: [R.x - R.w * (k - 1) / 2, R.y - R.h * (k - 1) / 2, R.w * k, R.h * k] }; }

// ---------- one paint-over: a few big strokes, then the next picture. It always finishes by itself.
const bound = (d, v) => { let a = 0, b = d.length / F; while (a < b) { const m = (a + b) >> 1; d[m * F + 12] < v ? a = m + 1 : b = m; } return a; };
function addLayer(line, l) { l.b = P.batch(l.data); l.max = 0; for (let i = 13; i < l.data.length; i += F) l.max = Math.max(l.max, l.data[i]); l.o ||= {}; line.layers.push(l); }
function paintOver({ ground, scene, out, inn, seed = 1, speed = 1, after }) {
  endLine(); const c = coat(L.W, L.rim + 30, ground, { at: 0, span: T0, seed, flecks: L.phone ? 26 : 80, n: L.phone ? 6 : 5, angle: seed % 2 ? 0.03 : -0.035 });
  const line = tl = { t: 0, last: -1, layers: [], bands: c.bands, out: out.map(box), inn: inn.map(box), speed, end: T0 + 0.25, after }; addLayer(line, { data: c.data, coat: true }); line.inn.forEach((b) => { b.el.style.clipPath = 'inset(0 100% 0 0)'; });
  Promise.resolve(scene?.()).then((s) => { if (tl !== line || !s) return; const late = Math.max(0, line.t - T0 + 0.02); for (const l of s.layers) { if (late) for (let i = 12; i < l.data.length; i += F) l.data[i] += late; addLayer(line, l); for (let i = 0; i < l.data.length; i += F) line.end = Math.max(line.end, l.data[i + 12] + l.data[i + 13]); }
    if (s.dyn) { line.dyn = s.dyn; line.late = late; line.end = Math.max(line.end, s.dyn.to + late); } line.sceneAfter = s.after; line.ready = true; if (still.matches) finish(line); });
  line.waiting = !!scene; if (still.matches) finish(line); wake();
}
function finish(line) { step(line, 1e3); P.present(0, ...light()); }
function endLine() { if (!tl) return; for (const b of tl.out) hide(b.el); for (const b of tl.inn) b.el.style.clipPath = ''; for (const l of tl.layers) P.free(l.b); if (tl.dynB) P.free(tl.dynB); const l = tl; tl = null; if (l.t >= l.end) { l.after?.(); l.sceneAfter?.(); } }
const hide = (el) => { el.style.clipPath = 'inset(0 100% 0 0)'; };
const box = (el) => { const r = el.getBoundingClientRect(), pad = 12; return { el, x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2, pad, n: Math.max(6, Math.min(40, Math.round(r.height / 20))) }; };
const noise = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); };
function clip(b, lo, hi) { let any = false, a = '', z = ''; for (let i = 0; i < b.n; i++) { const y0 = i / b.n * b.h - b.pad, y1 = (i + 1) / b.n * b.h - b.pad, l = Math.max(0, Math.min(b.w, lo[i] - b.x)) - b.pad, r = Math.max(0, Math.min(b.w, hi[i] - b.x)) - b.pad; if (r > l) any = true; a += `${l.toFixed(0)}px ${y0.toFixed(0)}px,${l.toFixed(0)}px ${y1.toFixed(0)}px,`; z = `,${Math.max(l, r).toFixed(0)}px ${y1.toFixed(0)}px,${Math.max(l, r).toFixed(0)}px ${y0.toFixed(0)}px` + z; } b.el.style.clipPath = any ? `polygon(${a.slice(0, -1)}${z})` : 'inset(0 100% 0 0)'; }
function wipeText(line) { // the old words go under the same strokes, the new ones come on with a sweep of their own
  const t = line.t; if (t < T0 + 0.05) for (const b of line.out) { const lo = [], hi = []; for (let i = 0; i < b.n; i++) { const y = b.y + (i + 0.5) / b.n * b.h; let l = -1e5, r = 1e5; for (const s of line.bands) { const g0 = Math.min(1, Math.max(0, (t - s.t) / s.dt)); if (!g0) continue; const g = 1 - (1 - g0) ** 2, [x0, ya, cx, yb, x2, yc] = s.a, u = Math.min(1, Math.max(0, (b.x + b.w / 2) / L.W)), v = x2 > x0 ? u : 1 - u, yy = (1 - v) ** 2 * ya + 2 * v * (1 - v) * yb + v * v * yc; if (Math.abs(y - yy) > s.w * 0.47) continue; const x = (1 - g) ** 2 * x0 + 2 * g * (1 - g) * cx + g * g * x2, n = noise(i + b.y) * 46; if (x2 > x0) l = Math.max(l, g0 >= 1 ? 1e5 : x - n * 0.3); else r = Math.min(r, g0 >= 1 ? -1e5 : x + n * 0.3); } lo.push(l); hi.push(r); } clip(b, lo, hi); }
  else if (line.out.length) { line.out.forEach((b) => hide(b.el)); line.out.length = 0; line.gone?.(); posters.forEach((p, i) => { if (i !== cur) p.classList.remove('leaving'); }); }
  const a = T0 - 0.08; if (t > a && !line.shown) { line.inn.forEach((b, k) => { const g = Math.min(1, Math.max(0, (t - a - Math.min(k, 2) * 0.05) / 0.3)), e = 1 - (1 - g) ** 2; if (g >= 1) { b.el.style.clipPath = ''; return; } const lo = [], hi = []; for (let i = 0; i < b.n; i++) { lo.push(-1e5); hi.push(b.x + e * (b.w + 90) - noise(i * 3 + b.y) * 80); } clip(b, lo, hi); }); if (t > a + 0.42) line.shown = true; }
}
function step(line, dt) {
  line.t = Math.min(line.t + dt * line.speed, line.ready || !line.waiting ? 1e6 : T0 + 0.5); const t = line.t;
  for (const l of line.layers) { const to = bound(l.data, t), from = bound(l.data, line.last - l.max - 1e-4); if (to > from) P.draw(0, l.b, { ...l.o, t, from, to }); }
  if (line.dyn && t >= line.dyn.from + line.late) { if (!line.cached) { line.cached = true; P.copy(0, 1); } else P.copy(1, 0); dynamic(line.dyn, Math.min(t - line.late, line.dyn.to)); }
  wipeText(line); line.last = t; dirty = true; if (t >= line.end) endLine();
}
let dynB; function dynamic(d, t) { const data = d.strokes(t); if (!dynB || dynB.data.length < data.length) { if (dynB) P.free(dynB); dynB = P.batch(new Float32Array(data.length + F * 60), true); } dynB.data.set(data); P.update(dynB, 0, data.length / F); P.draw(0, dynB, { to: data.length / F }); }

// ---------- which poster
const active = () => { const y = scrollY + L.H * 0.42; let k = 0; secs.forEach((s, i) => { if (y >= s.offsetTop) k = i; }); return k; };
const parts = (k) => $$('[data-t]', posters[k]);
function go(k, first) {
  if (k === cur) { queued = -1; return; } if (tl && tl.t < T0 + 0.12 && !first) { queued = k; return; } queued = -1;
  const prev = cur; cur = k; if (prev >= 0) { posters[prev].classList.add('leaving'); posters[prev].classList.remove('on'); } posters.forEach((p, i) => { p.classList.toggle('on', i === k); if (i !== prev) p.classList.remove('leaving'); p.inert = false; });
  const s = secs[k], id = s.id; if (id === 'stealth' && prev >= 0) top %= COATS.length;
  paintOver({ ground: s.dataset.ground, scene: make[id], out: prev >= 0 ? parts(prev) : [], inn: parts(k), seed: k + 2, speed: first ? 0.72 : 1 });
  dispatchEvent(new CustomEvent('poster', { detail: id })); $('meta[name=theme-color]').content = s.dataset.ground; mark(s.dataset.nav, s.dataset.ground);
}
function mark(id, ground) { for (const a of $$('a', nav)) { const on = a.hash === '#' + id; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on) { dab.style.setProperty('--dab', ground); dab.style.transform = `translateX(${a.offsetLeft + 6}px) scaleX(${(a.offsetWidth - 12) / 100})`; } } }

// ---------- the visitor's brush
const V = { n: 0, t: 0, last: -1 }, wiped = new Uint8Array(24 * 28); let done = 0, lastX = null, lastY = null, mx = 0.5, wave = null; const vr = rng(77);
const now = () => performance.now() / 1000;
function add(a, o = {}) { if (V.n >= 2000) return; V.b.data.set(a, V.n * F); if (o.sdf || !V.n) V.masks = o; V.n++; V.until = Math.max(V.until || 0, a[12] + a[13]); }
const mk = (x0, y0, x1, y1, x2, y2, w, c, dry, t, dt, clip = 0) => [x0, y0, x1, y1, x2, y2, w, vr(), c[0], c[1], c[2], dry, t, dt, 0, clip];
function wipe(x0, y0, x1, y1, dt = 0.14) {
  const w = L.phone ? 62 : Math.min(170, E.h * 0.15), t = now(), next = COATS[(top + 1) % COATS.length], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, j = (vr() - 0.5) * 0.03;
  add(mk(x0 - ux * w * 0.3, y0 - uy * w * 0.3, (x0 + x1) / 2, (y0 + y1) / 2, x1 + ux * w * 0.3, y1 + uy * w * 0.3, w, next.map((v) => v + j), 0.2, t, dt, 1), rectMask(E));
  for (let s = 0; s <= l; s += w * 0.3) for (let q = -1; q <= 1; q++) { const cx = Math.floor((x0 + ux * s - uy * q * w * 0.3 - E.x) / E.w * 24), cy = Math.floor((y0 + uy * s + ux * q * w * 0.3 - E.y) / E.h * 28); if (cx >= 0 && cy >= 0 && cx < 24 && cy < 28 && !wiped[cy * 24 + cx]) { wiped[cy * 24 + cx] = 1; done++; } }
  if (done > wiped.length * 0.66) { top = (top + 1) % COATS.length; wiped.fill(0); done = 0; const d = easelCoat(E, COATS[top], t + 0.08, 5 + top, 0.3); for (let i = 0; i < d.length; i += F) add(d.slice(i, i + F), rectMask(E)); }
  wake();
}
function repaint(p, x, y, x0, y0) { // his picture: a fresh smear, then the small strokes come back over it
  const { x: X, y: Y, s } = p.at; if (!p.grid) { p.grid = new Map(); for (let i = 0; i < p.n; i++) { if (p.layers[i] < 2) continue; const k = i * F, g = Math.floor((p.data[k] + p.data[k + 4]) / 2 / 0.03) + ',' + Math.floor((p.data[k + 1] + p.data[k + 5]) / 2 / 0.03); (p.grid.get(g) || p.grid.set(g, []).get(g)).push(i); } }
  const gx = Math.floor((x - X) / s / 0.03), gy = Math.floor((y - Y) / s / 0.03), ids = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ids.push(...(p.grid.get(gx + i + ',' + (gy + j)) || [])); if (ids.length < 5) return false;
  ids.sort((a, b) => a - b); const k0 = ids[0] * F, t = now(), c = [p.data[k0 + 8], p.data[k0 + 9], p.data[k0 + 10]].map((v) => Math.min(1, v * 1.12 + 0.03)), cl = p.data[ids[ids.length >> 1] * F + 15];
  add(mk(x0, y0, (x + x0) / 2, (y + y0) / 2, x, y, s * 0.045, c, 0.4, t, 0.12, cl), { sdf: p.sdf, sbox: [X, Y, p.aspect * s, s] });
  const skip = Math.max(1, ids.length / 110); let n = 0; for (let q = 0; q < ids.length; q += skip) { const k = ids[Math.floor(q)] * F, d = p.data, j = (vr() - 0.5) * 0.09, w = vr() < 0.12 ? 0.35 : 0; const col = [d[k + 8] + j + 0.02, d[k + 9] + j * 0.8, d[k + 10] + j * 0.7].map((v, i) => v + ([0.96, 0.62, 0.5][i] - v) * w * 0.4); add(mk(d[k] * s + X, d[k + 1] * s + Y, d[k + 2] * s + X, d[k + 3] * s + Y, d[k + 4] * s + X, d[k + 5] * s + Y, d[k + 6] * s * 1.06, col, d[k + 11], t + 0.1 + n++ * 0.004, 0.1, d[k + 15]), { sdf: p.sdf, sbox: [X, Y, p.aspect * s, s] }); }
  return true;
}
const SOLID = 'a,button,textarea,input,.screen,.folder,dialog,nav';
function move(e) {
  mx = e.clientX / L.W; const x = e.clientX, y = e.clientY; if (cur < 0 || still.matches && !e.buttons) { lastX = null; return; } wake(); dirty = true;
  if (lastX === null || e.target.closest?.(SOLID) || (tl && tl.t < T0 + 0.1)) { lastX = x; lastY = y; return; }
  const d = Math.hypot(x - lastX, y - lastY), id = secs[cur].id; if (d < (L.phone ? 14 : 26)) return; const x0 = lastX, y0 = lastY; lastX = x; lastY = y; if (d > L.W * 0.5) return;
  if (id === 'stealth' && x > E.x - 60 && x < E.x + E.w + 60 && y > E.y - 60 && y < E.y + E.h + 60) return wipe(x0, y0, x, y);
  if (id === 'antler' && x > L.px && y > L.py + L.ph * 0.12) { if (!tl && C) wave = { x, a: Math.min(1.5, (wave?.a || 0) + 0.5) }; return; }
  if (id === 'cape' && x > L.px) { sway = Math.max(-1, Math.min(1, sway + (x - x0) / L.W * 5)); return; }
  if (id === 'now' || id === 'talk' || id === 'contact') { const p = pics[{ now: 'behind', talk: 'talk', contact: 'portrait' }[id]]; Promise.resolve(p).then((q) => { if (q?.at && !repaint(q, x, y, x0, y0)) fresh(x0, y0, x, y); }); return; }
  if ((id === 'contest' || id.startsWith('recall')) && x > L.px && y > L.py) return; fresh(x0, y0, x, y);
}
function fresh(x0, y0, x, y) { if (y > L.rim) return; const c = hex(secs[cur].dataset.ground), j = (vr() - 0.45) * 0.09, w = L.phone ? 44 : 84; add(mk(x0 - (x - x0) * 0.3, y0 - (y - y0) * 0.3, (x + x0) / 2, (y + y0) / 2, x + (x - x0) * 0.2, y + (y - y0) * 0.2, w, c.map((v) => v + j), 0.22, now(), 0.14)); wake(); }
function visitor() { if (!V.n) return; const t = now(), from = V.from || 0; P.update(V.b, V.up || 0, V.n - (V.up || 0)); V.up = V.n; P.draw(0, V.b, { ...V.masks, t, from, to: V.n }); let f = from; while (f < V.n && V.b.data[f * F + 12] + V.b.data[f * F + 13] < t - 0.02) f++; V.from = f; dirty = true; if (f >= V.n) V.n = V.from = V.up = 0; }

// ---------- frame: sleeps when nothing moves
const light = () => { const s = secs[cur], f = s ? (scrollY + L.H * 0.42 - s.offsetTop) / s.offsetHeight - 0.5 : 0, a = 2.36 + f * 0.9 - (mx - 0.5) * 0.7; return [Math.cos(a), Math.sin(a)]; };
function wake() { if (!raf) { then = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(n) {
  raf = 0; const dt = Math.min(0.034, Math.max(0.001, (n - then) / 1000)); then = n;
  if (tl) step(tl, dt); if (queued >= 0) go(queued); if (!tl || tl.t > T0) visitor();
  if (wave && secs[cur].id === 'antler' && !tl) { wave.a *= Math.exp(-dt * 2.6); if (wave.a < 0.02) wave.a = 0; if (!C.b) { P.clear(1, hex(secs[cur].dataset.ground)); const c = coat(L.W, L.rim + 30, secs[cur].dataset.ground, { at: 0, span: 0.1, seed: cur + 2, flecks: L.phone ? 26 : 80, n: L.phone ? 6 : 5, angle: cur % 2 ? 0.03 : -0.035 }), q = P.batch(c.data), u = P.batch(C.under); P.clear(1, PAPER); P.draw(1, q); P.draw(1, u); P.free(q); P.free(u); C.b = [P.batch(C.dabs), P.batch(C.two)]; }
    P.copy(1, 0); for (const b of C.b) P.draw(0, b, { wave: [wave.x, wave.a * 1.1, L.pw * 0.07, 0] }); dirty = true; if (!wave.a) wave = null; }
  if (Math.abs(sway) > 0.004 && secs[cur].id === 'cape' && !tl && fanNow) { sway *= Math.exp(-dt * 3); if (Math.abs(sway) < 0.005) sway = 0; P.copy(1, 0); fanNow.sway = sway; dynamic(fanNow, fanNow.to); }
  if (dirty) { P.present(0, ...light()); dirty = false; }
  if (tl || V.n || wave || sway || queued >= 0) raf = requestAnimationFrame(frame);
}

// ---------- start
function redraw() { if (C?.b) C.b.forEach((b) => P.free(b)); C = null; wave = null; V.n = V.from = V.up = 0; tl = null; P.clear(0, PAPER); const k = cur; cur = -1; posters.forEach((p) => p.classList.remove('on', 'leaving')); parts(k).forEach((e) => { e.style.clipPath = ''; }); go(k, true); }
const stage = { paintOver, parts, posters, get cur() { return cur; }, ground: () => secs[cur].dataset.ground, L, still };
async function start() {
  layout(); const f = folders(stage), r = recall(stage); try { const d = sizeCanvas(); P = new Paint($('#paint'), d); } catch { return; }
  root.classList.add('gl'); layout(); const rim = () => { P.rim = [0, L.rim, L.phone ? 24 : 44, L.phone ? 4 : 9]; }; rim(); V.b = P.batch(new Float32Array(2100 * F), true); P.clear(0, PAPER); P.present(0, -0.7, 0.7);
  await Promise.race([document.fonts.load('500 40px Caslon', 'Lucas'), new Promise((q) => setTimeout(q, 900))]); go(active(), true);
  addEventListener('scroll', () => { dirty = true; if (!$('dialog').open) go(active()); wake(); }, { passive: true }); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', (e) => { lastX = e.clientX; lastY = e.clientY; }, { passive: true }); document.addEventListener('pointerleave', () => { lastX = null; });
  let w = innerWidth, h = innerHeight, tm; addEventListener('resize', () => { if (innerWidth === w && L.phone && Math.abs(innerHeight - h) < 140) return; clearTimeout(tm); tm = setTimeout(() => { w = innerWidth; h = innerHeight; layout(); P.dpr = sizeCanvas(); P.resize(); rim(); redraw(); }, 160); });
  $('#paint').addEventListener('webglcontextlost', () => location.reload());
  nav.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); history.replaceState(null, '', a.hash); scrollTo({ top: $(a.hash).offsetTop, behavior: 'instant' }); $(a.hash).querySelector('h1,h2').focus?.({ preventScroll: true }); });
  document.addEventListener('focusin', (e) => { const s = e.target.closest?.('main section'), k = secs.indexOf(s); if (k >= 0 && k !== active()) scrollTo({ top: s.offsetTop, behavior: 'instant' }); });
  const rest = () => ['talk', 'portrait', 'behind'].forEach(fetchPic); 'requestIdleCallback' in window ? requestIdleCallback(rest, { timeout: 1500 }) : setTimeout(rest, 800);
}
start();
