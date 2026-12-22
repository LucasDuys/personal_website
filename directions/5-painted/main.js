import { Paint, coat, load, hex, rng, STRIDE as F } from './paint.js';
import { crowd, race, fan, patch, stage, laptop } from './scenes.js';
import { recall } from './recall.js';
import { folders } from './folders.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)'), now = () => performance.now() / 1000;
const RED = '#CE3E43', GREEN = '#1F5C3A', BLUE = '#1F4AA8'; let P, phone, vw, raf = 0, then = 0; const busy = new Set();

// ---------- one picture in the page: its own canvas, painted once when you reach it, then just a picture
const bound = (d, v) => { let a = 0, b = d.length / F; while (a < b) { const m = (a + b) >> 1; d[m * F + 12] < v ? a = m + 1 : b = m; } return a; };
class Pic {
  constructor(id, o) { this.c = $('#c-' + id); this.ctx = this.c.getContext('2d'); this.o = o; this.id = id; this.played = 0; }
  size() { this.w = this.c.clientWidth; this.h = this.c.clientHeight; if (!this.w || !this.h) return false; const W = Math.round(this.w * P.dpr), H = Math.round(this.h * P.dpr); if (this.c.width !== W || this.c.height !== H || !this.sheet) { this.free(); this.c.width = W; this.c.height = H; } this.sheet ||= P.sheet(this.w, this.h); return true; }
  free() { for (const k of ['sheet', 'under']) if (this[k]) { P.drop(this[k]); this[k] = null; } if (this.v) { P.free(this.v.b); this.v = null; } this.tl = null; busy.delete(this); }
  async play(fast) { // steps run after each other; "fast" shows the finished picture at once
    if (!this.size()) return; this.played = 1; const s = await this.o.paint(this); if (!s || !this.sheet) return; if (s.picture) s.layers.push(await s.picture); const tl = this.tl = { t: 0, last: -1, layers: s.layers, dyn: s.dyn, end: 0, after: s.after };
    for (const l of tl.layers) { l.b = P.batch(l.data); l.max = 0; for (let i = 12; i < l.data.length; i += F) { l.max = Math.max(l.max, l.data[i + 1]); tl.end = Math.max(tl.end, l.data[i] + l.data[i + 1]); } } if (s.dyn) tl.end = Math.max(tl.end, s.dyn.to);
    busy.add(this); fast || still.matches ? this.tick(1e3) : wake();
  }
  tick(dt) {
    const tl = this.tl; let r = null;
    if (tl) { tl.t += dt; const t = tl.t; r = 'all';
      for (const l of tl.layers) { const to = bound(l.data, t), from = bound(l.data, tl.last - l.max - 1e-4); if (to > from) P.draw(this.sheet, l.b, { ...l.o, t, from, to }); }
      if (tl.dyn && t >= tl.dyn.from) { if (!this.under) { this.under = P.sheet(this.w, this.h); P.copy(this.sheet, this.under); } else P.copy(this.under, this.sheet); this.dynamic(tl.dyn, Math.min(t, tl.dyn.to)); }
      tl.last = t; if (t >= tl.end) { for (const l of tl.layers) P.free(l.b); this.tl = null; tl.after?.(); } }
    else if (this.o.live) { const l = this.o.live(this, dt); if (l) r = l; }
    const q = this.brush(); if (q && r !== 'all') r = q; if (r) P.present(this.sheet, this.ctx, r === 'all' ? null : r);
    if (!this.tl && !this.v?.n && !this.moving) { busy.delete(this); if (!this.o.keep) this.free(); }
  }
  dynamic(d, t) { const a = d.strokes(t); if (!dynB || dynB.data.length < a.length) { if (dynB) P.free(dynB); dynB = P.batch(new Float32Array(a.length + F * 60), true); } dynB.data.set(a); P.update(dynB, 0, a.length / F); P.draw(this.sheet, dynB, { ...this.o.dynO?.(this), to: a.length / F }); }
  // strokes the visitor adds
  add(a, o) { const v = this.v ||= { b: P.batch(new Float32Array(1600 * F), true), n: 0, from: 0, up: 0 }; if (v.n >= 1600) return; v.b.data.set(a, v.n++ * F); if (o || !v.o) v.o = o; busy.add(this); wake(); }
  brush() { const v = this.v; if (!v?.n) return null; const t = now(), d = v.b.data; P.update(v.b, v.up, v.n - v.up); v.up = v.n; P.draw(this.sheet, v.b, { ...v.o, t: still.matches ? 1e9 : t, from: v.from, to: v.n }); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = v.from * F; i < v.n * F; i += F) { const w = d[i + 6]; for (const k of [0, 2, 4]) { x0 = Math.min(x0, d[i + k] - w); x1 = Math.max(x1, d[i + k] + w); y0 = Math.min(y0, d[i + k + 1] - w); y1 = Math.max(y1, d[i + k + 1] + w); } }
    while (v.from < v.n && d[v.from * F + 12] + d[v.from * F + 13] < t - 0.03) v.from++; if (v.from >= v.n) v.n = v.from = v.up = 0; return [x0, y0, x1, y1]; }
}
let dynB = null;

// ---------- the planned paintings of him
const plans = {}, plan = (n) => plans[n] ||= load(n, 0, 1, 0.07).then((p) => { p.sdf = P.imageTex(p.img); return p; });
async function painting(pic, name, at, { t = 0, dur = 1.2, rim, tear } = {}) { const p = await plan(name), q = at(p.aspect); pic.at = q; pic.plan = p; const d = p.data.slice(); for (let i = 0; i < d.length; i += F) { d[i + 12] = t + d[i + 12] * dur; d[i + 13] *= dur; } return { data: d, o: { x: q.x, y: q.y, s: q.s, sdf: p.sdf, sbox: [0, 0, p.aspect, 1], rim, tear } }; }
const flat = (w, h, c, o, rim, tear) => ({ data: coat(w, h, c, o).data, o: { rim, tear } });
const box = (p, o) => ({ px: 0, pw: p.w, py: 0, ph: p.h, W: p.w, H: p.h, phone, ...o }), INF = 1e6;

// where he stands, and where the easel stands behind the crowd he looks over
const heroAt = (p) => { const a = 3206 / 1500, s = phone ? p.w * 1.06 : Math.min(p.h * 0.925, p.w / a * 1.02); return { s, y: p.h - s - 4, x: phone ? p.w * 0.62 - s * 1.574 : Math.max(p.w - s * a, p.w * 0.735 - s * 1.574) }; };
function easel(p) { const q = heroAt(p), c = pics.patch.c.style; p.stageY = q.y + q.s * 0.675; const w = phone ? p.w * 0.29 : q.s * 0.31, h = w * 0.56, b = { x: Math.round(phone ? p.w * 0.13 : q.x + q.s * 0.79 - w / 2), y: Math.round(p.stageY - h * 1.3), w: Math.round(w), h: Math.round(h) }; c.left = b.x + 'px'; c.top = b.y + 'px'; c.width = b.w + 'px'; c.height = b.h + 'px'; return b; }

const pics = {
  red: new Pic('red', { early: 1, paint: (p) => ({ layers: [flat(p.w, p.h, RED, { span: 0.7, seed: 4, angle: -0.03, flecks: 160 }, [-INF, -INF, INF, p.h - vw * (phone ? 9 : 4.6)], [40, phone ? 46 : 120, 0])] }) }),
  hero: new Pic('hero', { early: 1, keep: 1, paint: (p) => ({ layers: [{ data: stage(easel(p), p.stageY, 0.42) }], picture: painting(p, 'behind', () => heroAt(p), { t: 0.62, dur: 1.3, rim: [-INF, -INF, INF, p.h - (phone ? 14 : 26)], tear: [40, phone ? 26 : 58, 0] }) }) }),
  patch: new Pic('patch', { early: 1, keep: 1, paint(p) { easel(pics.hero.size() && pics.hero); p.size(); const s = patch(p.w, p.h, COATS[top], 0.98); p.done = 0; p.seen = new Uint8Array(120); return { layers: [{ data: s }], after: () => { if (!p.shown) { p.shown = 1; setTimeout(() => wipe(p, p.w * 0.12, p.h * 0.7, p.w * 0.66, p.h * 0.36, 0.45), 500); } } }; } }),
  crowd: new Pic('crowd', { keep: 1, paint(p) { const C = p.C = crowd(box(p, { x0: -14, x1: p.w + 14, two: phone ? 0.5 : 0.66 }), 0), o = { rim: [-INF, -INF, INF, p.h - (phone ? 16 : 30)], tear: [40, phone ? 22 : 46, 0] }; p.rimO = o; return { layers: [{ data: C.under, o }, { data: C.dabs, o }, { data: C.two, o }] }; },
    live(p, dt) { if (!p.wave) return null; const w = p.wave; w.a *= Math.exp(-dt * 2.4); if (!p.under) { p.under = P.sheet(p.w, p.h); const u = P.batch(p.C.under); P.draw(p.under, u, p.rimO); P.free(u); p.crowdB = [P.batch(p.C.dabs), P.batch(p.C.two)]; } P.copy(p.under, p.sheet); for (const b of p.crowdB) P.draw(p.sheet, b, { ...p.rimO, wave: [w.x, w.a < 0.03 ? 0 : w.a, p.w * (phone ? 0.09 : 0.045), 0] }); if (w.a < 0.03) p.wave = p.moving = null; return 'all'; } }),
  race: new Pic('race', { paint(p) { const r = race(box(p, phone ? {} : { px: -p.w * 0.1, pw: p.w * 1.06 }), 0); p.rimO = { rim: [-INF, -INF, INF, p.h - (phone ? 12 : 22)], tear: [30, phone ? 20 : 40, 0] }; return { layers: [{ data: r.ground, o: p.rimO }], dyn: r }; }, dynO: (p) => p.rimO }),
  fan: new Pic('fan', { keep: 1, paint(p) { const f = p.f = fan(box(p), 0.02); return { layers: [], dyn: f }; }, live(p, dt) { if (!p.sway) return null; p.sway *= Math.exp(-dt * 3); if (Math.abs(p.sway) < 0.01) p.sway = p.moving = 0; p.f.sway = p.sway; P.clear(p.sheet, [0, 0, 0], 0); p.dynamic(p.f, p.f.to); return 'all'; } }),
  talk: new Pic('talk', { keep: 1, paint(p) { const rim = [-INF, vw * 1.4, p.w - vw * (phone ? 3 : 2), p.h - vw * (phone ? 3 : 1.6)], tear = phone ? [18, 18, 0] : [58, 46, 0]; return { layers: [flat(p.w, p.h, RED, { span: 0.34, seed: 5, flecks: 40 }, rim, tear)], picture: painting(p, 'talk', (a) => { const s = Math.max(p.h * 0.985, p.w / a * 1.0); return { s, x: 0, y: p.h - s }; }, { t: 0.37, dur: 1.0, rim, tear }) }; } }),
  green: new Pic('green', { early: 1, paint: (p) => ({ layers: [flat(p.w, p.h, GREEN, { span: 0.6, seed: 6, flecks: 90 }, [-INF, vw * (phone ? 9 : 4.4), INF, p.h - vw * (phone ? 8 : 4)], [40, phone ? 46 : 110, 0])] }) }),
  mac: new Pic('mac', { paint(p) { const s = $('.screen').getBoundingClientRect(), c = p.c.getBoundingClientRect(); return { layers: [{ data: laptop(box(p), { x: s.left - c.left, y: s.top - c.top, w: s.width, h: s.height - (phone ? 60 : 0) }, 0) }] }; } }),
  blue: new Pic('blue', { early: 1, keep: 1, paint(p) { const top = vw * (phone ? 26 : 6.2), rim = [-INF, top, INF, INF], tear = [40, phone ? 46 : 110, 1]; return { layers: [flat(p.w, p.h, BLUE, { span: 0.5, seed: 8, flecks: 70 }, rim, [40, tear[1], 0])], picture: painting(p, 'portrait', (a) => { const s = phone ? p.w * 1.2 : p.h * 1.02; return { s, x: phone ? p.w * 0.5 - s * 0.6 : p.w - s * a + 24, y: phone ? vw * 6 : p.h - s + 6 }; }, { t: 0.52, dur: 1.2, rim: phone ? [-INF, top, INF, vw * 138] : rim, tear }) }; } }),
  open: new Pic('open', { hand: 1, paint: (p) => ({ layers: [flat(p.w, p.h, p.color || RED, { span: 0.45, seed: 3, flecks: 40 }, [-INF, vw * (phone ? 5 : 1.9), INF, p.h - vw * (phone ? 5 : 2)], [40, phone ? 30 : 70, 0])] }) }),
};

// ---------- the visitor's brush
const COATS = ['#13203F', '#F6C232', '#1F4AA8', '#FFF6E0', '#1F5C3A', '#F2A08C'].map(hex); let top = 0, lx = null, ly = null; const vr = rng(77);
const mk = (x0, y0, x1, y1, x2, y2, w, c, dry, t, dt, clip = 0) => [x0, y0, x1, y1, x2, y2, w, vr(), c[0], c[1], c[2], dry, t, dt, 0, clip];
function wipe(p, x0, y0, x1, y1, dt = 0.12) { // what is he building? there is only ever another coat of paint
  const w = p.h * 0.36, next = COATS[(top + 1) % COATS.length], j = (vr() - 0.5) * 0.03, cl = (v, a, b) => Math.min(b, Math.max(a, v)); x0 = cl(x0, 0, p.w); x1 = cl(x1, 0, p.w); y0 = cl(y0, 0, p.h); y1 = cl(y1, 0, p.h);
  p.add(mk(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, w, next.map((v) => v + j), 0.16, now(), dt)); const l = Math.hypot(x1 - x0, y1 - y0);
  for (let s = 0; s <= l + 1; s += w * 0.3) { const x = x0 + (x1 - x0) * s / (l + 1), y = y0 + (y1 - y0) * s / (l + 1); for (const q of [-0.3, 0, 0.3]) { const i = Math.floor((x / p.w) * 20) + 20 * Math.min(5, Math.max(0, Math.floor((y + q * w) / p.h * 6))); if (!p.seen[i]) { p.seen[i] = 1; p.done++; } } }
  if (p.done > 66) { top = (top + 1) % COATS.length; p.seen.fill(0); p.done = 0; const d = patch(p.w, p.h, COATS[top], now() + 0.05); for (let i = 0; i < d.length; i += F) p.add(d.slice(i, i + F)); }
}
function repaint(p, x, y, x0, y0) { // on him: a fresh smear, then the small strokes come back over it
  const L = p.plan, { x: X, y: Y, s } = p.at; if (!L.grid) { L.grid = new Map(); for (let i = 0; i < L.n; i++) { if (L.layers[i] < 3) continue; const k = i * F, g = Math.floor((L.data[k] + L.data[k + 4]) / 2 / 0.03) + ',' + Math.floor((L.data[k + 1] + L.data[k + 5]) / 2 / 0.03); (L.grid.get(g) || L.grid.set(g, []).get(g)).push(i); } }
  const gx = Math.floor((x - X) / s / 0.03), gy = Math.floor((y - Y) / s / 0.03), ids = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ids.push(...(L.grid.get(gx + i + ',' + (gy + j)) || [])); if (ids.length < 5) return false;
  ids.sort((a, b) => a - b); const D = L.data, k0 = ids[0] * F, t = now(), o = { sdf: L.sdf, sbox: [X, Y, L.aspect * s, s] }; p.add(mk(x0, y0, (x + x0) / 2, (y + y0) / 2, x, y, s * 0.045, [D[k0 + 8], D[k0 + 9], D[k0 + 10]].map((v) => Math.min(1, v * 1.12 + 0.03)), 0.4, t, 0.12, D[ids[ids.length >> 1] * F + 15]), o);
  const skip = Math.max(1, ids.length / 110); let n = 0; for (let q = 0; q < ids.length; q += skip) { const k = ids[Math.floor(q)] * F, j = (vr() - 0.5) * 0.09; p.add(mk(D[k] * s + X, D[k + 1] * s + Y, D[k + 2] * s + X, D[k + 3] * s + Y, D[k + 4] * s + X, D[k + 5] * s + Y, D[k + 6] * s * 1.06, [D[k + 8] + j + 0.02, D[k + 9] + j * 0.8, D[k + 10] + j * 0.7], D[k + 11], t + 0.1 + n++ * 0.004, 0.1, D[k + 15]), o); }
  return true;
}
function fresh(p, x0, y0, x, y, c) { const w = phone ? 40 : 82, j = (vr() - 0.45) * 0.1; p.add(mk(x0 - (x - x0) * 0.3, y0 - (y - y0) * 0.3, (x + x0) / 2, (y + y0) / 2, x + (x - x0) * 0.2, y + (y - y0) * 0.2, w, hex(c).map((v) => v + j), 0.24, now(), 0.14)); }
function move(e) {
  const x = e.clientX, y = e.clientY; if (lx === null || e.target.closest?.('a,button,textarea,.screen,.folder,header')) { lx = x; ly = y; return; } const d = Math.hypot(x - lx, y - ly); if (d < (phone ? 12 : 24)) return; const x0 = lx, y0 = ly; lx = x; ly = y; if (d > 700) return;
  for (const id of ['patch', 'crowd', 'fan', 'hero', 'talk', 'blue']) { const p = pics[id]; if (!p.sheet || p.tl) continue; const r = p.c.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue; const a = x - r.left, b = y - r.top, a0 = x0 - r.left, b0 = y0 - r.top;
    if (id === 'patch') return wipe(p, a0, b0, a, b); if (id === 'crowd') { if (b < p.h * 0.1) return; p.wave = { x: a, a: Math.min(1.5, (p.wave?.a || 0) + 0.45) }; p.moving = 1; } else if (id === 'fan') { p.sway = Math.max(-1, Math.min(1, (p.sway || 0) + (a - a0) / p.w * 1.6)); p.moving = 1; }
    else { if (!repaint(p, a, b, a0, b0) && (id === 'hero' && b < p.h - 90)) fresh(p, a0, b0, a, b, RED); return; } busy.add(p); wake(); return; }
}

// ---------- frame: sleeps when nothing is being painted
function wake() { if (!raf) { then = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(n) { raf = 0; const dt = Math.min(0.034, Math.max(0.001, (n - then) / 1000)); then = n; for (const p of [...busy]) p.tick(dt); if (busy.size) raf = requestAnimationFrame(frame); }

// ---------- header: where you are, and a glide to where you want to be
const links = $$('nav a'), dab = $('nav i'), spots = links.map((a) => $(a.hash)), tint = [RED, GREEN, '#F6C232', BLUE]; let at = -1;
function mark() { const y = scrollY + innerHeight * 0.45; let k = 0; spots.forEach((s, i) => { if (y >= s.getBoundingClientRect().top + scrollY) k = i; }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 40) k = spots.length - 1; if (k === at) return; at = k; links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); const a = links[k]; dab.style.setProperty('--dab', tint[k]); dab.style.transform = `translateX(${a.offsetLeft + 9}px) scaleX(${(a.offsetWidth - 18) / 100})`; }
let glide = 0; function to(y) { cancelAnimationFrame(glide); y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)); if (still.matches) return scrollTo(0, y); const a = scrollY, t0 = performance.now(), T = Math.min(1100, 420 + Math.abs(y - a) * 0.12); (function f(n) { const g = Math.min(1, Math.max(0, (n - t0) / T)), e = g < 0.5 ? 4 * g ** 3 : 1 - (2 - 2 * g) ** 3 / 2; scrollTo(0, a + (y - a) * e); if (g < 1) glide = requestAnimationFrame(f); })(t0); }
for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => cancelAnimationFrame(glide), { passive: true });
document.addEventListener('click', (e) => { const a = e.target.closest('.bar a'); if (!a) return; e.preventDefault(); history.replaceState(null, '', a.hash); const s = $(a.hash); to(a.hash === '#now' ? 0 : s.getBoundingClientRect().top + scrollY - (a.hash === '#work' ? 0 : -vw * 2)); s.tabIndex = -1; s.focus({ preventScroll: true }); s.style.outline = 'none'; });
addEventListener('scroll', mark, { passive: true });

// ---------- start
const page = { still, pics, to, hex };
function measure() { vw = innerWidth / 100; phone = innerWidth <= 800; }
async function start() {
  measure(); recall(page); folders(page); mark(); try { P = new Paint(document.createElement('canvas'), Math.min(devicePixelRatio || 1, phone ? 2 : innerWidth > 1900 ? 1 : 1.6)); } catch { return; }
  root.classList.add('gl', 'brush'); mark(); await Promise.race([document.fonts.ready, new Promise((q) => setTimeout(q, 700))]);
  const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const p = Object.values(pics).find((q) => q.c === e.target); seen.unobserve(e.target); if (!p.played) p.play(); } }, { threshold: 0.22 }), soon = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const p = Object.values(pics).find((q) => q.c === e.target); soon.unobserve(e.target); if (!p.played) p.play(); } }, { rootMargin: '70% 0px' });
  for (const p of Object.values(pics)) if (!p.o.hand) (p.o.early ? soon : seen).observe(p.c);
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', (e) => { lx = e.clientX; ly = e.clientY; }, { passive: true });
  let w = innerWidth, tm; addEventListener('resize', () => { if (innerWidth === w) return; clearTimeout(tm); tm = setTimeout(() => { w = innerWidth; measure(); at = -1; mark(); for (const p of Object.values(pics)) if (p.played) { p.free(); p.play(true); } }, 180); });
  P.canvas.addEventListener('webglcontextlost', () => location.reload()); setTimeout(() => { plan('talk'); plan('portrait'); }, 1800);
}
start();
