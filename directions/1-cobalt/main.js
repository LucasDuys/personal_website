import { createField } from './field.js';
import { initRecall } from './recall.js';
import { initFolders } from './folders.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const C = { cobalt: hex('#2340B0'), marigold: hex('#F5A623'), black: hex('#0A0A0A'), white: hex('#FFFFFF') };
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement, stage = $('#stage'), main = $('#main'), PH = '../_shared/photos/';

// cobalt for his story, white for Recall and Work, cobalt for Contact; marigold only on the dots that are him
const ON = { ground: C.cobalt, ink: [C.white, C.marigold, C.white], line: hex('#6F87DE') }, OFF = { ground: C.white, ink: [C.cobalt, C.marigold, C.cobalt], line: hex('#B9C5EE') };
const SC = {
  hero: { sec: 'now', ...ON, mode: 2, pic: 'img/back-room.webp', map: 'back-relief' },
  antler: { sec: 'antler', ...ON },
  contest: { sec: 'contest', ...ON },
  cape0: { sec: 'cape', ...ON, ink: [C.marigold, C.marigold, C.white] },
  cape1: { sec: 'cape', ...ON },
  talk: { sec: 'stage-room', ...ON, mode: 1, pic: PH + 'talk.webp', map: 'talk-tone', at: [.505, .40] },
  back: { sec: 'stage-room', ...ON, mode: 1, pic: PH + 'back.webp', map: 'back-tone', at: [.62, .5] },
  recallA: { sec: 'recall', ...OFF, mode: 1, act: [0, 0] },
  recallB: { sec: 'recall-find', ...OFF, mode: 1, act: [0, 0] },
  work: { sec: 'work', ...OFF, mode: 1, invert: 1 },
  contact: { sec: 'contact', ...ON, mode: 2, gain: 1, pic: 'img/portrait-room.webp', map: 'portrait-relief' },
  open: { sec: null, ...OFF },
};
const ORDER = ['hero', 'antler', 'contest', 'cape0', 'cape1', 'talk', 'back', 'recallA', 'recallB', 'work', 'contact'];
// in screens: how long a picture rests, how long the move to the next one takes
const HOLD = [.55, .65, .6, .16, .6, .5, .5, .75, .75, .75, .2], MOVE = [.3, .3, .3, .32, .3, .26, .33, .28, .3, .33];
const T = []; { let y = 0; ORDER.forEach((id, i) => { T.push([y, y += HOLD[i]]); y += MOVE[i] || 0; }); }
const LEN = T.at(-1)[1];
const secs = Object.fromEntries(ORDER.map((id) => [SC[id].sec, document.getElementById(SC[id].sec)]));

let F = null; try { F = createField($('#field')); } catch (e) { console.warn(e); } // without WebGL the page is plain sections
const S = { a: 'hero', b: 'antler', p: 0, intro: 0, time: 0, rings: new Float32Array(16), light: [0, 0, .4], lens: { x: 0, y: 0, r: 0 }, origin: null, lines: null };
let VW = innerWidth, VH = innerHeight, dpr = 1, dirty = true, over = null, scroll = 0, bias = 0, lastMove = 0;

// ---------- pictures
const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
async function pictures() {
  const one = async (id) => { const [t, p] = await Promise.all([load(`img/${SC[id].map}.webp`), load(SC[id].pic)]); SC[id].tone = F.texture(t); SC[id].photo = F.texture(p); SC[id].ratio = p.width / p.height; };
  await one('hero'); return Promise.all(['talk', 'back', 'contact'].map(one));
}

// ---------- layouts: where every dot lives in every scene
// both sets are cut into the same columns, then sorted top to bottom, so the sheet folds instead of breaking up
const byColumn = (n, at, K) => { const x = new Float64Array(n), y = new Float64Array(n), c = new Uint16Array(n), o = new Uint32Array(n); for (let i = 0; i < n; i++) { const p = at(i); x[i] = p[0]; y[i] = p[1]; o[i] = i; } o.sort((a, b) => x[a] - x[b]); for (let k = 0; k < n; k++) c[o[k]] = Math.floor(k * K / n); return o.sort((a, b) => c[a] - c[b] || y[a] - y[b]); };
function place(targets) { // [x, y, r, ink]; every target gets the dots that lie in the same part of the sheet
  const N = F.N, M = targets.length, K = Math.round(Math.sqrt(M * (F.W / F.VH))) , out = new Float32Array(N * 4), to = byColumn(M, (i) => targets[i], K), from = byColumn(N, (i) => [F.home[i * 2], F.home[i * 2 + 1]], K); let last = -1;
  for (let k = 0; k < N; k++) { const g = Math.floor(k * M / N), t = targets[to[g]], i = from[k] * 4, lead = g !== last; last = g; out[i] = t[0]; out[i + 1] = t[1]; out[i + 2] = !lead && t[2] > F.pitch ? F.pitch * .13 : t[2]; out[i + 3] = t[3]; }
  return out;
}
function atHome(mask, r = -1) { const N = F.N, out = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const x = F.home[i * 2], y = F.home[i * 2 + 1]; out[i * 4] = x; out[i * 4 + 1] = y; out[i * 4 + 2] = mask(x, y) ? 0 : r; } return out; }

const mc = document.createElement('canvas'), mx = mc.getContext('2d', { willReadFrequently: true });
function maskOf(sec, pad, points) { // type keeps its exact outline free, blocks keep their box free
  const q = .5; mc.width = Math.ceil(F.W * q); mc.height = Math.ceil(F.H * q); mx.setTransform(dpr * q, 0, 0, dpr * q, 0, 0); mx.lineJoin = 'round';
  for (const el of [...$$('[data-keep]', sec), $('#nav')]) {
    if (el.dataset.keep !== 'type') { const b = el.getBoundingClientRect(); mx.fillRect(b.left - pad, b.top - pad, b.width + pad * 2, b.height + pad * 2); continue; }
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange();
    for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const cs = getComputedStyle(n.parentElement); rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); mx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; mx.letterSpacing = cs.letterSpacing; const m = mx.measureText(n.data), base = b.top + (b.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; mx.lineWidth = pad * 1.7; const s = n.data.replace(/^\s+/, ''); mx.strokeText(s, b.left, base); mx.fillText(s, b.left, base); }
  }
  for (const [x, y] of points) mx.fillRect(x / dpr - pad * 1.2, y / dpr - pad * 1.2, pad * 2.4, pad * 2.4);
  const d = mx.getImageData(0, 0, mc.width, mc.height).data, w = mc.width, h = mc.height;
  return (x, y) => { const X = x * q | 0, Y = y * q | 0; return X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] > 100; };
}
function field10k(mask, near, cut) { // exactly 10,000: the special dots get cut[0] x cut[1] cells to themselves
  const n = cut[2], cells = (g) => { const o = [], c = Math.floor(F.W / g), r = Math.floor(F.VH / g), ox = (F.W - (c - 1) * g) / 2, oy = (F.VH - (r - 1) * g) / 2, bx = Math.round((near[0] - ox) / g), by = Math.round((near[1] - oy) / g); o.at = [ox + (bx + (cut[0] - 1) / 2) * g, oy + (by + (cut[1] - 1) / 2) * g]; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) { if (x >= bx && x < bx + cut[0] && y >= by && y < by + cut[1]) continue; const X = ox + x * g, Y = oy + y * g; if (!mask(X, Y)) o.push([X, Y, g * .25, 0]); } return o; };
  let lo = 2, hi = 60; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (cells(m).length >= 10000 - n) lo = m; else hi = m; }
  const o = cells(lo), at = o.at, d = (c) => n > 2 ? Math.max(Math.abs(c[0] - at[0]), Math.abs(c[1] - at[1])) : Math.hypot(c[0] - at[0], c[1] - at[1]); o.sort((a, b) => d(b) - d(a)); o.length = 10000 - n; // what is left over makes room round the special dots
  return { list: o, at, g: lo };
}
const box = (el) => { const b = el.getBoundingClientRect(); return [b.left * dpr, b.top * dpr, b.width * dpr, b.height * dpr]; };
const cover = (id, x0, y0) => { const [cx, cy] = SC[id].at, r = SC[id].ratio, W = F.W - x0, H = F.VH - y0, h = Math.max(H * 1.02, W / r), w = h * r; return [clamp(x0 + W / 2 - cx * w, F.W - w, x0), clamp(y0 + H / 2 - cy * h, F.VH - h, y0), w, h]; };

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
  VW = root.clientWidth; VH = (STILL ? secs.now : stage).clientHeight || innerHeight; const backTo = scrollY; const full = Math.max(innerHeight, VH);
  main.style.height = STILL ? '' : `calc(${LEN} * ${VH}px + 100svh)`;
  const want = Math.min(devicePixelRatio || 1, 2); dpr = Math.min(want, Math.sqrt(6.4e6 / (VW * full))); dpr = dpr > .97 && dpr < 1.03 ? 1 : dpr;
  // never fewer dots than the 10,000 they have to show
  let grid = Math.max(4.4, VW / 320); do F.resize(VW, full, dpr, grid); while (F.N < 10400 && (grid *= .9));
  root.classList.add('measure'); const W = F.W, H = F.VH = VH * dpr, phone = VW <= 800, pad = Math.max(8, VW * .0055), M = parseFloat(getComputedStyle($('#now .name')).left) * dpr;
  guides = {};
  if (phone) for (const id of ['recall', 'recall-find', 'work']) { const s = secs[id], b = $('.say', s).getBoundingClientRect(); s.style.setProperty('--below', b.bottom - s.getBoundingClientRect().top + 22 + 'px'); }
  for (const id of ORDER) {
    const s = SC[id], sec = secs[s.sec]; if (STILL) scrollTo(0, scrollY + sec.getBoundingClientRect().top);
    const lines = $$('[data-line]', sec).flatMap((e) => { const b = e.getBoundingClientRect(); return [b.top * dpr, b.bottom * dpr]; }), say = $('.say', sec)?.getBoundingClientRect(), below = say ? (say.bottom + VW * .022) * dpr : 0;
    const g = guides[id] = { y: id === 'hero' ? lines : [lines[0], lines[1], H - M, H - M], x: [M, W - M], c: null }, mask = maskOf(sec, pad, g.x.flatMap((x) => g.y.map((y) => [x, y]))), text = say && [say.left - pad * 3, say.top - pad * 2, Math.max(...$$('.say>*', sec).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right; })) + pad * 2, say.bottom + pad * 2].map((v) => v * dpr); s.keep = text || null;
    if (id === 'antler') {
      const f = field10k(mask, [W * (phone ? .5 : .6), H * (phone ? .66 : .6)], [5, 3, 2]), r = f.g * 1.12; f.list.push([f.at[0] - f.g * 1.2, f.at[1], r, 1], [f.at[0] + f.g * 1.2, f.at[1], r, 1]);
      s.pair = f.at; s.count = f.list.length; F.setScene(id, s, place(f.list));
    } else if (id === 'contest') {
      const cols = phone ? 7 : 14, rows = 70 / cols, top = Math.max(below, phone ? H * .36 : H * .43), gx = (W - M * 2) / cols, gy = (H - M - top) / rows, big = Math.min(gx, gy) * .5, list = [];
      for (let k = 0; k < 70; k++) list.push([M + gx * (k % cols + .5), top + gy * (Math.floor(k / cols) + .5), big * Math.pow(1 - k / 69 * .9, .8), k === 1 ? 1 : 0]);
      g.c = s.pair = [list[1][0], list[1][1]]; F.setScene(id, s, place(list));
    } else if (id === 'cape0') {
      const f = field10k(mask, [M + 2, below + H * .03], [5, 4, 20]), few = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) few.push([f.at[0] + (x - 2) * f.g, f.at[1] + (y - 1.5) * f.g, f.g * .46, 0]);
      SC.cape1.pair = s.pair = f.at; SC.cape1.keep = s.keep; g.c = null; guides.cape1 = g; SC.cape1.count = f.list.length + 20; F.setScene('cape0', s, place(few)); F.setScene('cape1', SC.cape1, place([...f.list, ...few.map((c) => [c[0], c[1], c[2], 1])]));
    } else if (id !== 'cape1') {
      let r = null; s.fade = null;
      if (id === 'hero' && s.ratio) { const k = (phone ? Math.min(H * .66, W * 1.5) : H * .925) / 505; r = [W * (phone ? .5 : .536) - 761 * k, H - 692 * k, 1102 * k, 713 * k]; }
      else if (id === 'contact' && s.ratio) { const k = (phone ? Math.min(H - below, W * 1.12) : H * .93) / 752; r = [W * (phone ? .5 : .755) - 366 * k, H - 798 * k, 800 * k, 800 * k]; }
      else if (s.at && s.ratio) { const x0 = phone ? 0 : W * .48, y0 = phone ? below : 0; r = cover(id, x0, y0); s.fade = phone ? [-2, -1, y0, y0 + H * .05] : [x0, x0 + W * .1, -2, -1]; }
      else if (id === 'recallA' || id === 'recallB') { const k = keyTone($$('.key', sec).map(box), id === 'recallA' ? 'opt' : 'tab'); if (s.tone) F.gl.deleteTexture(s.tone); s.tone = k.tex; r = k.rect; }
      else if (id === 'work') { const c = folders.composite(W, H, dpr); if (s.tone) F.gl.deleteTexture(s.tone); s.tone = F.texture(c); r = [0, 0, W, H]; }
      s.rect = r; F.setScene(id, s, atHome(mask, id === 'hero' || id === 'contact' ? -1 : -2));
    }
  }
  F.setScene('open', SC.open, atHome(() => true)); guides.open = guides.work;
  root.classList.remove('measure'); dirty = true; nav(true);
  if (STILL) { scrollTo(0, backTo); stills(); }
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
function floodAt(b) { const k = SC[b].keep || [0, 0, 0, 0], o = S.origin || [0, 0], reach = Math.max(...[[0, 0], [F.W, 0], [0, F.H], [F.W, F.H]].map((c) => Math.hypot(c[0] - o[0], c[1] - o[1]))), d = Math.max(...[[k[0], k[1]], [k[2], k[1]], [k[0], k[3]], [k[2], k[3]]].map((c) => Math.hypot(c[0] - o[0], c[1] - o[1]))) / reach; return Math.min(.9, (d + .22) / 1.42); }
function text(a, b, p) { // the old block is gone before the new one comes, and the new one never waits half way
  const sa = secOf(a), sb = secOf(b), flood = SC[a].ground !== SC[b].ground, on = sa === sb ? sa : p < (flood ? .05 : .4) ? sa : p > (flood ? floodAt(b) : .52) ? sb : null;
  if (on !== shown) { shown = on; for (const id in secs) secs[id].classList.toggle('on', id === on); }
  const now = (p < .5 ? sa : sb) ?? 'work', sc = p < .5 ? a : b; if (sc !== hereScene) { hereScene = sc; for (const f of onScene) f(sc); } if (now !== here) { here = now; nav(); }
}
let shown = null, hereScene = null;
const onScene = [];
const NAVS = { now: 0, antler: 0, contest: 0, cape: 0, 'stage-room': 0, recall: 1, 'recall-find': 1, work: 2, contact: 3 };
const links = $$('#nav a'), mark = document.createElement('span'); mark.className = 'mark'; $('#nav').prepend(mark);
function nav() { const i = NAVS[here] ?? 0, a = links[i]; links.forEach((l, k) => k === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); mark.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth - 6})`; }
const topOf = (id) => { const i = ORDER.indexOf(id); return (T[i][0] + (i ? HOLD[i] * .35 : 0)) * VH; };
export function go(id, from) { // one click: the screen floods from where you pressed and the same dots re-sort into the target
  if (STILL) return secs[secOf(id)].scrollIntoView(); const cur = over ? over.b : S.p < .5 ? S.a : S.b; scrollTo({ top: topOf(id), behavior: 'instant' }); scroll = scrollY / VH; bias = 0; if (cur === id) { over = null; dirty = true; return; }
  over = { a: cur, b: id, t: 0, d: .95, origin: from, then: () => { over = null; } }; dirty = true;
}
const SEC2 = { now: 'hero', recall: 'recallA', work: 'work', contact: 'contact', antler: 'antler', contest: 'contest', cape: 'cape1', 'stage-room': 'talk', 'recall-find': 'recallB' };
links.forEach((l) => l.addEventListener('click', (e) => { e.preventDefault(); const b = l.getBoundingClientRect(); history.replaceState(null, '', l.hash); go(SEC2[l.hash.slice(1)], [(b.left + b.width / 2) * dpr, (b.top + b.height / 2) * dpr]); }));
document.addEventListener('focusin', (e) => { const s = e.target.closest?.('section'); if (!s || STILL || s.id === here || !e.target.matches(':focus-visible')) return; go(SEC2[s.id]); });

export const app = { S, SC, F, STILL, ring, go, onScene, dpr: () => dpr, scene: () => over ? over.b : S.p < .5 ? S.a : S.b, wake: () => { dirty = true; }, redraw: (id) => STILL && still(id),
  overlay(origin) { over = { a: 'work', b: 'open', t: 0, d: .5, origin, hold: true }; dirty = true; },
  close(origin) { over = { a: 'open', b: 'work', t: 0, d: .5, origin, then: () => { over = null; } }; dirty = true; } };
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
    const mid = p > 0 && p < 1, rest = mid && n - lastMove > 140 ? 1 : 0; if (bias !== rest) { bias = rest ? Math.min(1, bias + dt * 2.6) : Math.max(0, bias - dt * 7); dirty = true; }
    if (mid && bias) p = mix(p, p < .5 && a !== 'cape0' ? 0 : 1, smooth(0, 1, bias)); S.flight = a === 'cape0' ? .03 : .07;
    S.origin = a === 'hero' ? SC.hero.rect && [F.W * .54, F.VH * .5] : SC[a].pair && SC[b].ground === SC[a].ground ? SC[a].pair : [0, 0];
  }
  S.a = a; S.b = b; S.p = p; text(a, b, p);
  const cur = SC[p < .5 ? a : b], still0 = p < .02 || p > .98;
  // pointer; before anyone moves it a hand of light passes over him once
  let tx = null; const t = S.time; const auto = !ptr.seen && a === 'hero' && S.p < .1 && t > 1.1 && t < 6.2;
  if (auto) { const u = (t - 1.1) / 5.1, r = SC.hero.rect; if (r) tx = [r[0] + r[2] * (.53 + .27 * smooth(0, .55, u) - .13 * smooth(.55, 1, u)), r[1] + r[3] * (.33 + .1 * Math.sin(u * 4) + .22 * u * u)]; }
  else if (raw && !(ptr.touch && n - ptr.t > 1500)) tx = raw;
  if (tx) { const f = 1 - Math.exp(-dt * (auto ? 9 : 26)), ox = ptr.x, oy = ptr.y; if (auto && !ptr.on) { ptr.x = tx[0]; ptr.y = tx[1]; } ptr.x += (tx[0] - ptr.x) * f; ptr.y += (tx[1] - ptr.y) * f; ptr.vx = mix(ptr.vx, (ptr.x - ox) / Math.max(dt, .001), .4); ptr.vy = mix(ptr.vy, (ptr.y - oy) / Math.max(dt, .001), .4); ptr.on = Math.min(1, ptr.on + dt * 5); if (Math.abs(tx[0] - ptr.x) + Math.abs(tx[1] - ptr.y) > .3) dirty = true; }
  else { ptr.on = Math.max(0, ptr.on - dt * 3); ptr.vx *= .8; ptr.vy *= .8; if (ptr.on) dirty = true; }
  const L = S.lens, want = cur.photo && still0 && ptr.on > .1 && tx && !overUI ? Math.max(0, Math.min(F.pitch * (VW <= 800 ? 22 : 32), cur.keep ? Math.max(tx[0] - cur.keep[2], tx[1] - cur.keep[3]) : 1e9)) : 0; if (Math.abs(want - L.r) > .2) { L.r += (want - L.r) * (1 - Math.exp(-dt * (want ? 9 : 14))); dirty = true; } else L.r = want; L.x = ptr.x; L.y = ptr.y;
  if (cur.rect && cur.mode === 2) { const r = cur.rect, k = 1 - Math.exp(-dt * 7), w = ptr.on > .1 && ptr.seen ? [ptr.x, ptr.y, .42] : [r[0] + r[2] * (.5 + .95 * Math.cos(t * .55 - .6)), r[1] + r[3] * (.18 - .22 * Math.sin(t * .4)), .4]; for (let j = 0; j < 3; j++) S.light[j] += (w[j] - S.light[j]) * (S.intro ? k : 1); }
  for (const g of rings) { g.r += dt * F.pitch * 205; g.a *= Math.exp(-dt * 1.55); } while (rings.length && rings[0].a < .02) rings.shift(); S.rings.fill(0); rings.forEach((g, j) => S.rings.set([g.x, g.y, g.r, g.a], j * 4)); if (rings.length) dirty = true;
  if (ready && S.intro < 1) { S.intro = Math.min(1, S.intro + dt / 1.25); dirty = true; }
  if (recall.tick(dt, n)) dirty = true;
  if ((cur.mode === 2 && !ptr.seen) || !F.calm()) dirty = true; S.time += dt;
  if (!ready || !dirty) return; dirty = false;
  F.push(dt, ptr); S.lines = lines(a, b, p); F.render(S);
}
let overUI = false; document.addEventListener('pointerover', (e) => { overUI = !!e.target.closest?.('a,button,.plate,#nav,textarea,dialog,.name'); }, { passive: true });

// ---------- reduced motion: each section keeps its own printed picture
function still(id) {
  const sec = secs[secOf(id)]; let c = $(`canvas[data-s=${id}]`, sec); if (!c) { c = document.createElement('canvas'); c.className = 'print'; c.dataset.s = id; c.setAttribute('aria-hidden', 'true'); const p = $$('canvas.print', sec).at(-1); p ? p.after(c) : sec.prepend(c); }
  const s = SC[id]; S.a = S.b = id; S.p = 0; S.intro = 1; S.lens.r = 0; const r = s.rect || [0, 0, F.W, F.H]; S.light = [r[0] + r[2] * .95, r[1] + r[3] * .02, .4]; S.lines = lines(id, id, 0); F.render(S);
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
