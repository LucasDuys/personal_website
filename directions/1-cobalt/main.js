import { createField } from './field.js';
import { initRecall } from './recall.js';
import { initFolders } from './folders.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const C = { cobalt: hex('#2340B0'), marigold: hex('#F5A623'), black: hex('#0A0A0A'), white: hex('#FFFFFF') };
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement, stage = $('#stage'), main = $('#main'), PH = '../_shared/photos/';

// ground, inks and guide-line colour of every scene; the timeline is in screens
const SC = {
  hero: { sec: 'now', ground: C.cobalt, ink: [C.white, C.marigold, C.white], line: hex('#7F95E4'), mode: 2, pic: 'back-cut', lens: 1, breath: 1 },
  antler: { sec: 'antler', ground: C.cobalt, ink: [C.white, C.marigold, C.white], line: hex('#7F95E4') },
  contest: { sec: 'contest', ground: C.marigold, ink: [C.black, C.white, C.black], line: hex('#8A5600') },
  cape0: { sec: 'cape', ground: C.black, ink: [C.marigold, C.marigold, C.white], line: hex('#5F5F5F') },
  cape1: { sec: 'cape', ground: C.black, ink: [C.white, C.marigold, C.white], line: hex('#5F5F5F') },
  talk: { sec: 'talk', ground: C.black, ink: [C.white, C.white, C.white], line: hex('#5F5F5F'), mode: 1, pic: 'talk', cover: [.5, .42], lens: 1 },
  back: { sec: 'back', ground: C.white, ink: [C.black, C.black, C.black], line: hex('#8C9BD0'), mode: 1, invert: 1, pic: 'back', cover: [.66, .5], lens: 1 },
  recallA: { sec: 'recall', ground: C.marigold, ink: [C.black, C.white, C.black], line: hex('#8A5600'), mode: 1, act: [0, 0] },
  recallB: { sec: 'recall-find', ground: C.marigold, ink: [C.black, C.white, C.black], line: hex('#8A5600'), mode: 1, act: [0, 0] },
  work: { sec: 'work', ground: C.white, ink: [C.cobalt, C.cobalt, C.cobalt], line: hex('#8C9BD0'), mode: 1, invert: 1 },
  contact: { sec: 'contact', ground: C.cobalt, ink: [C.white, C.marigold, C.white], line: hex('#7F95E4'), mode: 2, gain: 1, pic: 'portrait-cut', lens: 1, breath: 1 },
  open: { sec: null, ground: C.black, ink: [C.white, C.white, C.white], line: hex('#5F5F5F') },
};
const ORDER = ['hero', 'antler', 'contest', 'cape0', 'cape1', 'talk', 'back', 'recallA', 'recallB', 'work', 'contact'];
const HOLD = [.35, .45, .4, .22, .5, .4, .4, .6, .6, .6, .15], MOVE = [.85, .8, .8, .95, .8, .7, .75, .6, .8, .8];
const T = []; { let y = 0; ORDER.forEach((id, i) => { T.push([y, y += HOLD[i]]); y += MOVE[i] || 0; }); }
const LEN = T.at(-1)[1];
const secs = Object.fromEntries(ORDER.map((id) => [SC[id].sec, document.getElementById(SC[id].sec)]));

const F = createField($('#field'));
const S = { a: 'hero', b: 'antler', p: 0, intro: 0, time: 0, rings: new Float32Array(16), light: [0, 0, .4], lens: { x: 0, y: 0, r: 0 }, origin: null, lines: null };
let VW = innerWidth, VH = innerHeight, dpr = 1, dirty = true, over = null, scroll = 0, bias = 0, lastMove = 0;

// ---------- pictures
const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
async function pictures() {
  const rel = { hero: 'back-relief', talk: 'talk-tone', back: 'back-tone', contact: 'portrait-relief' };
  const one = async (id) => { const [t, p] = await Promise.all([load(`img/${rel[id]}.webp`), load(PH + SC[id].pic + '.webp')]); SC[id].tone = F.texture(t); SC[id].photo = F.texture(p); SC[id].ratio = p.width / p.height; };
  await one('hero'); return Promise.all(['talk', 'back', 'contact'].map(one));
}

// ---------- layouts: where every dot lives in every scene
const hil = (x, y) => { let d = 0; for (let s = 512; s > 0; s >>= 1) { const rx = (x & s) > 0 ? 1 : 0, ry = (y & s) > 0 ? 1 : 0; d += s * s * ((3 * rx) ^ ry); if (!ry) { if (rx) { x = 1023 - x; y = 1023 - y; } [x, y] = [y, x]; } } return d; };
const byHil = (n, at) => { const k = new Float64Array(n), o = new Uint32Array(n), m = Math.max(F.W, F.H); for (let i = 0; i < n; i++) { const [x, y] = at(i); k[i] = hil(clamp(x / m) * 1023 | 0, clamp(y / m) * 1023 | 0); o[i] = i; } return o.sort((a, b) => k[a] - k[b]); };
let homeOrder;
function place(targets) { // [x, y, r, ink], every target gets the dots nearest to it along the same curve
  const N = F.N, M = targets.length, out = new Float32Array(N * 4), to = byHil(M, (i) => targets[i]); let last = -1;
  for (let k = 0; k < N; k++) { const g = Math.floor(k * M / N), t = targets[to[g]], i = homeOrder[k] * 4, lead = g !== last; last = g; out[i] = t[0]; out[i + 1] = t[1]; out[i + 2] = !lead && t[2] > F.pitch ? F.pitch * .13 : t[2]; out[i + 3] = t[3]; }
  return out;
}
function atHome(mask, r = -1) { const N = F.N, out = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const x = F.home[i * 2], y = F.home[i * 2 + 1]; out[i * 4] = x; out[i * 4 + 1] = y; out[i * 4 + 2] = mask(x, y) ? 0 : r; } return out; }

const mc = document.createElement('canvas'), mx = mc.getContext('2d', { willReadFrequently: true });
function maskOf(sec, pad) { // type keeps its exact outline free, blocks keep their box free
  const q = .5; mc.width = Math.ceil(F.W * q); mc.height = Math.ceil(F.H * q); mx.setTransform(dpr * q, 0, 0, dpr * q, 0, 0); mx.lineJoin = 'round';
  for (const el of $$('[data-keep]', sec)) {
    if (el.dataset.keep !== 'type') { const b = el.getBoundingClientRect(); mx.fillRect(b.left - pad, b.top - pad, b.width + pad * 2, b.height + pad * 2); continue; }
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange();
    for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const cs = getComputedStyle(n.parentElement); rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); mx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; mx.letterSpacing = cs.letterSpacing; const m = mx.measureText(n.data), base = b.top + (b.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; mx.lineWidth = pad * 1.7; const s = n.data.replace(/^\s+/, ''); mx.strokeText(s, b.left, base); mx.fillText(s, b.left, base); }
  }
  const d = mx.getImageData(0, 0, mc.width, mc.height).data, w = mc.width, h = mc.height;
  return (x, y) => { const X = x * q | 0, Y = y * q | 0; return X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] > 100; };
}
function field10k(mask, near) { // exactly 10,000 cells, as large as the free plane allows
  const cells = (g) => { const o = [], c = Math.floor(F.W / g), r = Math.floor(F.H / g), ox = (F.W - (c - 1) * g) / 2, oy = (F.H - (r - 1) * g) / 2; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) { const X = ox + x * g, Y = oy + y * g; if (!mask(X, Y)) o.push([X, Y]); } return o; };
  let lo = 2, hi = 60; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (cells(m).length >= 10000) lo = m; else hi = m; }
  const o = cells(lo); o.length = 10000; const r = lo * .27; o.g = lo;
  const pick = o.map((c, i) => [Math.hypot(c[0] - near[0], c[1] - near[1]), i]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  return { list: o.map((c) => [c[0], c[1], r, 0]), pick, g: lo, r };
}
const box = (el) => { const b = el.getBoundingClientRect(); return [b.left * dpr, b.top * dpr, b.width * dpr, b.height * dpr]; };
const fit = (id) => { const [cx, cy] = SC[id].cover, r = SC[id].ratio, w = Math.max(F.W, F.H * r) * 1.03, h = w / r; return [clamp(F.W / 2 - cx * w, F.W - w, 0), clamp(F.H / 2 - cy * h, F.H - h, 0), w, h]; };

function keyTone(boxes, glyph) { // drawn once: red is the key at rest, green is the key pressed
  const x0 = Math.min(...boxes.map((b) => b[0])), y0 = Math.min(...boxes.map((b) => b[1])), x1 = Math.max(...boxes.map((b) => b[0] + b[2])), y1 = Math.max(...boxes.map((b) => b[1] + b[3]));
  const q = 640 / (x1 - x0), w = 640, h = Math.round((y1 - y0) * q), out = new ImageData(w, h);
  [0, 1].forEach((ch) => {
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (const b of boxes) {
      const X = (b[0] - x0) * q, Y = (b[1] - y0) * q, W = b[2] * q, H = b[3] * q, i = ch ? W * .045 : 0, line = W * .035;
      x.fillStyle = ch ? '#fff' : '#eee'; x.beginPath(); x.roundRect(X + i, Y + i, W - i * 2, H - i * 2, W * .13); x.fill();
      if (!ch) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(X, Y, W, H, W * .13); x.roundRect(X + line, Y + line, W - line * 2, H - line * 2, W * .1); x.fill('evenodd'); x.fillStyle = '#c9c9c9'; x.beginPath(); x.roundRect(X + line, Y + line, W - line * 2, H - line * 2, W * .1); x.fill(); }
      x.strokeStyle = '#000'; x.lineWidth = W * (ch ? .1 : .085); x.lineJoin = 'miter'; x.beginPath(); const P = (a, b2) => [X + W * a, Y + H * b2];
      if (glyph === 'opt') { x.moveTo(...P(.2, .28)); x.lineTo(...P(.38, .28)); x.lineTo(...P(.6, .62)); x.lineTo(...P(.8, .62)); x.moveTo(...P(.56, .28)); x.lineTo(...P(.8, .28)); }
      else { x.moveTo(...P(.18, .44)); x.lineTo(...P(.68, .44)); x.moveTo(...P(.5, .25)); x.lineTo(...P(.69, .44)); x.lineTo(...P(.5, .63)); x.moveTo(...P(.8, .24)); x.lineTo(...P(.8, .64)); }
      x.stroke();
    }
    const d = x.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) { out.data[i * 4 + ch] = d[i * 4]; out.data[i * 4 + 3] = 255; }
  });
  return { tex: F.texture(out), rect: [x0, y0, x1 - x0, y1 - y0] };
}

let guides = {};
function layout() {
  VW = root.clientWidth; VH = stage.clientHeight || innerHeight; const full = Math.max(innerHeight, VH);
  main.style.height = STILL ? '' : `calc(${LEN} * ${VH}px + 100svh)`;
  const want = Math.min(devicePixelRatio || 1, 2); dpr = Math.min(want, Math.sqrt(6.4e6 / (VW * full))); dpr = dpr > .97 && dpr < 1.03 ? 1 : dpr;
  F.resize(VW, full, dpr, Math.max(4.4, VW / 320)); homeOrder = byHil(F.N, (i) => [F.home[i * 2], F.home[i * 2 + 1]]);
  root.classList.add('measure'); const W = F.W, H = VH * dpr, phone = VW <= 800, pad = Math.max(6, VW * .0042), M = parseFloat(getComputedStyle($('#now .tl')).left) * dpr;
  const base = { hero: 'now', talk: 'talk', back: 'back', recallA: 'recall', recallB: 'recall-find', work: 'work', contact: 'contact' };
  const scrollOff = STILL ? (sec) => sec.getBoundingClientRect().top : () => 0;
  guides = {};
  for (const id of ORDER) {
    const s = SC[id], sec = secs[s.sec]; if (STILL) { window.scrollTo(0, scrollY + scrollOff(sec)); }
    const lines = $$('[data-line]', sec).filter((e) => e.offsetParent !== null).flatMap((e) => { const b = e.getBoundingClientRect(); return [b.top * dpr, b.bottom * dpr]; }).slice(0, 4);
    const g = guides[id] = { y: lines.length ? lines : [M, H - M], x: [M, W - M], c: null }; while (g.y.length < 4) g.y.push(g.y[g.y.length - 2]);
    const mask = maskOf(sec, pad);
    if (base[id]) {
      let r;
      if (id === 'hero' || id === 'contact') { const h = phone ? Math.min(H * .74, W * 1.36 / s.ratio) : H * (id === 'hero' ? .945 : .93), w = h * s.ratio; r = [W * .5 - w * (id === 'hero' ? (phone ? .5 : .5) : .5) + (id === 'hero' && !phone ? W * .042 : 0), H - h, w, h]; if (phone) { r[1] = id === 'hero' ? H - h : H - h; } }
      else if (s.cover) r = fit(id);
      else if (id === 'recallA' || id === 'recallB') { const k = keyTone($$('.key', sec).map(box), id === 'recallA' ? 'opt' : 'tab'); if (s.tone) F.gl.deleteTexture(s.tone); s.tone = k.tex; r = k.rect; }
      else if (id === 'work') { const c = folders?.composite(W, H, dpr); if (c) { if (s.tone) F.gl.deleteTexture(s.tone); s.tone = F.texture(c); r = [0, 0, W, H]; } }
      s.rect0 = r; s.rect = r && [...r]; F.setScene(id, s, atHome(mask));
    } else if (id === 'antler') {
      const at = [W * (phone ? .62 : .655), H * (phone ? .44 : .36)], f = field10k(mask, at); const [i, j] = [f.pick[0], f.pick.slice(1).find((k) => Math.abs(f.list[k][1] - f.list[f.pick[0]][1]) < 1)];
      for (const k of [i, j]) { f.list[k][3] = 1; f.list[k][2] = f.g * .47; } s.pair = [(f.list[i][0] + f.list[j][0]) / 2, f.list[i][1]]; g.c = s.pair; s.count = f.list.length; F.setScene(id, s, place(f.list));
    } else if (id === 'contest') {
      const cols = phone ? 7 : 14, rows = 70 / cols, top = phone ? $('#nav').offsetHeight * dpr + M * 2 : M + $('#nav').offsetHeight * dpr + M * .9, bot = phone ? $('#contest .note').getBoundingClientRect().top * dpr - M : g.y[0] - M * 1.5;
      const gx = (W - M * 2) / cols, gy = (bot - top) / rows, big = Math.min(gx, gy) * .5, list = [];
      for (let k = 0; k < 70; k++) list.push([M + gx * (k % cols + .5), top + gy * (Math.floor(k / cols) + .5), big * Math.pow(1 - k / 69 * .86, .8), k === 1 ? 1 : 0]);
      g.c = [list[1][0], list[1][1]]; s.pair = g.c; F.setScene(id, s, place(list));
    } else if (id === 'cape0') {
      const at = [W * (phone ? .7 : .62), H * (phone ? .33 : .42)], f = field10k(mask, at), k0 = f.pick[0], c0 = f.list[k0];
      const patch = f.list.map((c, i) => [Math.round((c[0] - c0[0]) / f.g), Math.round((c[1] - c0[1]) / f.g), i]).filter(([a, b]) => a > -3 && a < 3 && b > -2 && b < 3).map((v) => v[2]).slice(0, 20);
      s.pair = [c0[0], c0[1] + f.g / 2]; g.c = s.pair; F.setScene('cape0', s, place(patch.map((i) => [f.list[i][0], f.list[i][1], f.r * 1.25, 0])));
      for (const i of patch) { f.list[i][3] = 1; f.list[i][2] = f.r * 1.5; } SC.cape1.pair = s.pair; SC.cape1.count = f.list.length; guides.cape1 = g; F.setScene('cape1', SC.cape1, place(f.list));
    } else if (id === 'cape1') guides.cape1 = guides.cape0;
  }
  F.setScene('open', SC.open, atHome(() => 0, F.pitch * .1)); guides.open = { y: [M, M, H - M, H - M], x: [M, W - M], c: null };
  root.classList.remove('measure'); dirty = true; nav(true);
  if (STILL) stills();
}

// ---------- guide lines: dotted, a square on every crossing, they slide to the next type
const LB = new Float32Array(5 * 40);
function lines(a, b, t) {
  const A = guides[a], B = guides[b]; if (!A || !B) return null; const e = smooth(0, 1, t), y = A.y.map((v, i) => mix(v, B.y[i], e)), x = A.x.map((v, i) => mix(v, B.x[i], e)), park = [F.W + 40, -40], c0 = A.c || (B.c && park), c1 = B.c || (A.c && park);
  const sq = Math.max(4, Math.round(F.W / 2560 * 11 * (VW <= 800 ? 2.4 : 1))), w = Math.max(1, Math.round(dpr * Math.max(1, VW / 1900))); let n = 0; const put = (...v) => { LB.set(v, n * 5); n++; };
  const xs = [...x], ys = [...y]; if (c0 && c1) { xs.push(mix(c0[0], c1[0], e)); ys.push(mix(c0[1], c1[1], e)); }
  for (const v of ys) put(0, Math.round(v - w / 2), F.W, w, 1); for (const v of xs) put(Math.round(v - w / 2), 0, w, F.H, 2);
  for (const X of x) for (const Y of ys) put(Math.round(X - sq / 2), Math.round(Y - sq / 2), sq, sq, 0);
  if (xs[2]) for (const Y of y) put(Math.round(xs[2] - sq / 2), Math.round(Y - sq / 2), sq, sq, 0);
  return LB.subarray(0, n * 5);
}

// ---------- pointer, rings, light
const ptr = { x: 0, y: 0, vx: 0, vy: 0, on: 0, seen: false, touch: false, t: 0 }; let raw = null;
const rings = [];
export function ring(x, y, amp = 1) { rings.push({ x, y, r: 0, a: amp }); if (rings.length > 4) rings.shift(); dirty = true; }
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; raw = [e.clientX * dpr, e.clientY * dpr]; if (!ptr.seen) { ptr.x = raw[0]; ptr.y = raw[1]; } ptr.seen = true; ptr.t = performance.now(); dirty = true; }, { passive: true });
addEventListener('pointerdown', (e) => { const x = e.clientX * dpr, y = e.clientY * dpr; ring(x, y); if (e.pointerType === 'touch') { raw = [x, y]; ptr.x = x; ptr.y = y; ptr.seen = true; ptr.touch = true; ptr.t = performance.now(); } }, { passive: true });
document.addEventListener('pointerleave', () => { raw = null; dirty = true; });

// ---------- the timeline
const secOf = (id) => SC[id].sec; let here = null;
function text(a, b, p) {
  const sa = secOf(a), sb = secOf(b);
  for (const id in secs) { const el = secs[id]; let k = -1; if (id === sa && id === sb) k = 1; else if (id === sa) k = 1 + smooth(0, .3, p); else if (id === sb) k = smooth(.66, 1, p); const on = k > 0 && k < 2; if (el._k !== k) { el._k = k; if (k >= 0) el.style.setProperty('--k', k.toFixed(4)); el.classList.toggle('live', on); } }
  const now = p < .5 ? sa : sb; if (now !== here) { here = now; for (const id in secs) secs[id].classList.toggle('here', id === now); nav(); for (const f of onScene) f(p < .5 ? a : b); }
}
const onScene = [];
const NAVS = { now: 0, antler: 0, contest: 0, cape: 0, talk: 0, back: 0, recall: 1, 'recall-find': 1, work: 2, contact: 3 };
const links = $$('#nav a'), mark = document.createElement('span'); mark.className = 'mark'; $('#nav').prepend(mark);
function nav() { const i = NAVS[here] ?? 0, a = links[i]; links.forEach((l, k) => k === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); mark.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth})`; }
const topOf = (id) => { const i = ORDER.indexOf(id); return (T[i][0] + (i ? .06 : 0)) * VH; };
export function go(id, from) { // one click: the screen floods from where you pressed and the same dots re-sort into the target
  if (STILL) return secs[secOf(id)].scrollIntoView(); const cur = over ? over.b : S.p < .5 ? S.a : S.b; scrollTo({ top: topOf(id), behavior: 'instant' }); scroll = scrollY / VH; bias = 0; if (cur === id) { over = null; dirty = true; return; }
  over = { a: cur, b: id, t: 0, d: 1.15, origin: from, then: () => { over = null; } }; dirty = true;
}
const SEC2 = { now: 'hero', recall: 'recallA', work: 'work', contact: 'contact', antler: 'antler', contest: 'contest', cape: 'cape0', talk: 'talk', back: 'back', 'recall-find': 'recallB' };
links.forEach((l) => l.addEventListener('click', (e) => { e.preventDefault(); const b = l.getBoundingClientRect(); history.replaceState(null, '', l.hash); go(SEC2[l.hash.slice(1)], [(b.left + b.width / 2) * dpr, (b.top + b.height / 2) * dpr]); }));
document.addEventListener('focusin', (e) => { const s = e.target.closest?.('section'); if (!s || STILL || s.id === here || !e.target.matches(':focus-visible')) return; go(SEC2[s.id]); });

export const app = { S, SC, F, STILL, ring, go, onScene, dpr: () => dpr, scene: () => over ? over.b : S.p < .5 ? S.a : S.b, wake: () => { dirty = true; }, redraw: (id) => STILL && still(id),
  overlay(ground, ink, origin) { SC.open.ground = ground; SC.open.ink = [ink, ink, ink]; SC.open.line = ground.map((v, i) => mix(v, ink[i], .4)); over = { a: 'work', b: 'open', t: 0, d: .95, origin, hold: true }; dirty = true; },
  close(origin) { over = { a: 'open', b: 'work', t: 0, d: .85, origin, then: () => { over = null; } }; dirty = true; } };
const folders = initFolders(app), recall = initRecall(app);

let last = performance.now(), slept = false;
function frame(n) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (n - last) / 1000); last = n; if (document.hidden) return;
  const y = scrollY / VH, d = y - scroll; if (Math.abs(d) > 1e-4) { scroll = Math.abs(d) < 4e-4 ? y : scroll + d * (1 - Math.exp(-dt * 15)); lastMove = n; dirty = true; }
  // where we are
  let a, b, p, i = 0; while (i < ORDER.length - 1 && scroll > T[i + 1][0]) i++;
  if (over) { over.t = Math.min(1, over.t + dt / over.d); a = over.a; b = over.b; p = over.t; S.origin = over.origin; S.flight = .1; if (over.t >= 1 && over.then) over.then(); if (!(over?.hold && over.t >= 1)) dirty = true; }
  else {
    a = ORDER[i]; b = ORDER[Math.min(i + 1, ORDER.length - 1)]; p = b === a ? 0 : clamp((scroll - T[i][1]) / (T[i + 1][0] - T[i][1]));
    // stop halfway and the page settles into the nearest finished picture; one more bit of scroll and it follows the hand again
    const mid = p > 0 && p < 1 && a !== 'cape0', rest = mid && n - lastMove > 260 ? 1 : 0; if (bias !== rest) { bias = rest ? Math.min(1, bias + dt * 1.7) : Math.max(0, bias - dt * 5); dirty = true; }
    if (mid && bias) p = mix(p, p < .5 ? 0 : 1, smooth(0, 1, bias)); S.flight = a === 'cape0' ? .05 : .16; const o = SC[a].pair; S.origin = a === 'antler' || a === 'contest' || a === 'cape0' ? o : a === 'talk' ? [F.W * .52, F.H * .36] : a === 'back' ? [F.W * .64, F.H * .7] : a === 'work' ? [F.W * .14, F.H * .9] : a === 'recallB' ? [F.W * .25, F.H * .75] : [F.W * .5, F.H * .5];
  }
  S.a = a; S.b = b; S.p = p; text(a, b, p);
  const cur = SC[p < .5 ? a : b], still0 = p < .02 || p > .98;
  // slow zoom of the picture under the fixed screen while a scene is held
  if (!over) for (const id of ['hero', 'talk', 'back', 'contact']) { const s = SC[id], k = ORDER.indexOf(id); if (!s.rect0 || (a !== id && b !== id)) continue; const v = clamp((scroll - (k ? T[k - 1][1] : 0)) / ((T[k + 1]?.[0] ?? LEN) - (k ? T[k - 1][1] : 0))), z = id === 'hero' ? 1 + v * .16 : id === 'contact' ? 1.1 - v * .1 : 1.12 - v * .1, r = s.rect0, cx = r[0] + r[2] * .5, cy = s.cover ? r[1] + r[3] * .5 : r[1] + r[3]; s.rect = [cx - r[2] * z / 2, cy - (cy - r[1]) * z, r[2] * z, r[3] * z]; }
  // pointer; before anyone moves it a hand of light passes over him once
  let tx = null; const t = S.time; const auto = !ptr.seen && a === 'hero' && S.p < .1 && t > 1.1 && t < 6.2;
  if (auto) { const u = (t - 1.1) / 5.1, r = SC.hero.rect; if (r) tx = [r[0] + r[2] * (.2 + .62 * smooth(0, .5, u) - .3 * smooth(.5, 1, u)), r[1] + r[3] * (.1 + .16 * Math.sin(u * 5) + .4 * u * u)]; }
  else if (raw && !(ptr.touch && n - ptr.t > 1500)) tx = raw;
  if (tx) { const f = 1 - Math.exp(-dt * (auto ? 9 : 26)), ox = ptr.x, oy = ptr.y; if (auto && !ptr.on) { ptr.x = tx[0]; ptr.y = tx[1]; } ptr.x += (tx[0] - ptr.x) * f; ptr.y += (tx[1] - ptr.y) * f; ptr.vx = mix(ptr.vx, (ptr.x - ox) / Math.max(dt, .001), .4); ptr.vy = mix(ptr.vy, (ptr.y - oy) / Math.max(dt, .001), .4); ptr.on = Math.min(1, ptr.on + dt * 5); if (Math.abs(tx[0] - ptr.x) + Math.abs(tx[1] - ptr.y) > .3) dirty = true; }
  else { ptr.on = Math.max(0, ptr.on - dt * 3); ptr.vx *= .8; ptr.vy *= .8; if (ptr.on) dirty = true; }
  const L = S.lens, want = cur.photo && still0 && ptr.on > .1 && tx && !overUI ? F.pitch * (VW <= 800 ? 22 : 30) : 0; if (Math.abs(want - L.r) > .2) { L.r += (want - L.r) * (1 - Math.exp(-dt * (want ? 9 : 14))); dirty = true; } else L.r = want; L.x = ptr.x; L.y = ptr.y;
  if (cur.rect && cur.mode === 2) { const r = cur.rect, k = 1 - Math.exp(-dt * 7), w = ptr.on > .1 && ptr.seen ? [ptr.x, ptr.y, .42] : [r[0] + r[2] * (.5 + .95 * Math.cos(t * .55 - .6)), r[1] + r[3] * (.18 - .22 * Math.sin(t * .4)), .4]; for (let j = 0; j < 3; j++) S.light[j] += (w[j] - S.light[j]) * (S.intro ? k : 1); }
  for (const g of rings) { g.r += dt * F.pitch * 205; g.a *= Math.exp(-dt * 1.55); } while (rings.length && rings[0].a < .02) rings.shift(); S.rings.fill(0); rings.forEach((g, j) => S.rings.set([g.x, g.y, g.r, g.a], j * 4)); if (rings.length) dirty = true;
  if (ready && S.intro < 1) { S.intro = Math.min(1, S.intro + dt / 1.25); dirty = true; }
  if (recall.tick(dt, n)) dirty = true;
  S.breath = cur.breath && still0 ? 1 : 0; if (cur.breath || !F.calm()) dirty = true; S.time += dt;
  if (!ready || !dirty) return; dirty = false;
  F.push(dt, ptr); S.lines = lines(a, b, p); F.render(S);
}
let overUI = false; document.addEventListener('pointerover', (e) => { overUI = !!e.target.closest?.('a,button,.plate,#nav,textarea,dialog'); }, { passive: true });

// ---------- reduced motion: each section keeps its own printed picture
function still(id) {
  const sec = secs[secOf(id)]; let c = $('canvas.print', sec); if (!c) { c = document.createElement('canvas'); c.className = 'print'; c.setAttribute('aria-hidden', 'true'); sec.prepend(c); }
  const s = SC[id]; s.rect = s.rect0; S.a = S.b = id; S.p = 0; S.intro = 1; S.lens.r = 0; const r = s.rect || [0, 0, F.W, F.H]; S.light = [r[0] + r[2] * .95, r[1] + r[3] * .02, .4]; S.lines = lines(id, id, 0); F.render(S);
  c.width = F.W; c.height = Math.round(VH * dpr); c.getContext('2d').drawImage(F.gl.canvas, 0, 0); sec.style.setProperty('--bg', `rgb(${s.ground.map((v) => v * 255)})`);
}
function stills() { for (const id of ORDER) if (id !== 'cape0') still(id); }

let ready = false;
async function start() {
  if (STILL) root.classList.add('still');
  await document.fonts.ready; await Promise.all(['850 40px Grot', '700 40px Grot', '16px Mono'].map((f) => document.fonts.load(f)));
  if (!F) { root.classList.add('still', 'nogl'); return; }
  const first = STILL ? null : pictures(); if (STILL) await pictures(); else { await load(`img/back-relief.webp`); while (!SC.hero.photo) await new Promise((r) => setTimeout(r, 15)); }
  await folders.ready; layout(); ready = true; if (first) first.then(() => { for (const id of ['talk', 'back', 'contact']) relayout(id); });
  if (location.hash && SEC2[location.hash.slice(1)]) { const id = SEC2[location.hash.slice(1)]; if (!STILL) scrollTo(0, topOf(id)); else secs[secOf(id)].scrollIntoView(); scroll = scrollY / VH; }
  if (!STILL) requestAnimationFrame(frame);
  else { addEventListener('scroll', () => { let best = null, d = 1e9; for (const id in secs) { const v = Math.abs(secs[id].getBoundingClientRect().top); if (v < d) { d = v; best = id; } } if (best !== here) { here = best; nav(); for (const f of onScene) f(SEC2[best]); } }, { passive: true }); here = 'now'; nav(); }
}
function relayout() { layout(); }
let rt, rw = innerWidth, rh = innerHeight; addEventListener('resize', () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 120 && innerWidth <= 800) return; rw = innerWidth; rh = innerHeight; clearTimeout(rt); rt = setTimeout(() => ready && layout(), 120); });
start();
