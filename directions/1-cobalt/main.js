import { createPress } from './press.js';
import { initRecall } from './recall.js';
import { initFolders } from './folders.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const WHITE = hex('#FFFFFF'), COBALT = hex('#2340B0'), MARIGOLD = hex('#F5A623'), PH = '../_shared/photos/';
export const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;

let press = null; try { press = createPress(); } catch (e) { console.warn(e); }
const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

// ---------- every print of the page: its ink, its picture, how its dots are set
const on = [WHITE, MARIGOLD], off = [COBALT, MARIGOLD];
const P = press && {
  him: press.print($('#p-him'), { ink: on, mode: 2, src: ['img/back-relief.webp', 'img/back-room.webp'], ms: 1300, eager: true }),
  ten: press.print($('#p-ten'), { ink: on, ms: 1250, flight: .02 }),
  seventy: press.print($('#p-seventy'), { ink: on, ms: 1000, flight: .04 }),
  five: press.print($('#p-five'), { ink: on, ms: 1700, flight: .03 }),
  edge: press.print($('#p-edge'), { ink: on, ms: 900 }),
  talk: press.print($('#p-talk'), { ink: off, mode: 1, invert: true, src: ['img/talk-tone.webp', PH + 'talk.webp'], ms: 1200 }),
  opt: press.print($('#p-opt'), { ink: off, mode: 1, ms: 700 }),
  tab: press.print($('#p-tab'), { ink: off, mode: 1, ms: 700 }),
  me: press.print($('#p-me'), { ink: on, mode: 2, gain: 1, src: ['img/portrait-relief.webp', 'img/portrait-room.webp'], ms: 1200 }),
};
const LIST = P ? Object.values(P) : [];
let VW = 0, dpr = 1;

const mc = document.createElement('canvas'), mx = mc.getContext('2d', { willReadFrequently: true });
function typeMask(canvas, els, pad) { // the dots keep the exact outline of the letters free
  const o = canvas.getBoundingClientRect(); mc.width = Math.ceil(o.width / 2); mc.height = Math.ceil(o.height / 2); mx.setTransform(.5, 0, 0, .5, -o.left / 2, -o.top / 2); mx.lineJoin = 'round'; mx.lineWidth = pad * 1.7;
  for (const el of els) { const n = el.firstChild, cs = getComputedStyle(el), rg = document.createRange(); rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); mx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; mx.letterSpacing = cs.letterSpacing; const m = mx.measureText(n.data), y = b.top + (b.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; mx.strokeText(n.data, b.left, y); mx.fillText(n.data, b.left, y); }
  const d = mx.getImageData(0, 0, mc.width, mc.height).data, w = mc.width, h = mc.height, k = .5 / dpr; return (x, y) => { const X = x * k | 0, Y = y * k | 0; return X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] > 100; };
}
function sheet10k(W, H, cut, at, n) { // exactly 10,000 dots, as large as the sheet allows; the special ones get cells of their own
  const cells = (g) => { const o = [], c = Math.floor((W - g * .5) / g) + 1, r = Math.floor((H - g * .5) / g) + 1, gx = (W - g * .5) / (c - 1), gy = (H - g * .5) / (r - 1), bx = Math.round(at[0] * (c - cut[0])), by = Math.round(at[1] * (r - cut[1])); o.at = [g * .25 + (bx + (cut[0] - 1) / 2) * gx, g * .25 + (by + (cut[1] - 1) / 2) * gy]; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) if (!(x >= bx && x < bx + cut[0] && y >= by && y < by + cut[1])) o.push([g * .25 + x * gx, g * .25 + y * gy, g * .25, 0]); return o; };
  let lo = 2, hi = 80; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (cells(m).length >= 10000 - n) lo = m; else hi = m; }
  const o = cells(lo), a = o.at; o.sort((p, q) => Math.hypot(q[0] - a[0], q[1] - a[1]) - Math.hypot(p[0] - a[0], p[1] - a[1])); o.length = 10000 - n; return { list: o, at: a, g: lo };
}
function keyTone(boxes, glyph) { // red is the key at rest, green the key pressed
  const x1 = Math.max(...boxes.map((b) => b[0] + b[2])), y1 = Math.max(...boxes.map((b) => b[1] + b[3])), q = 640 / x1, w = 640, h = Math.round(y1 * q), out = new ImageData(w, h);
  [0, 1].forEach((ch) => {
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (const b of boxes) {
      const [X, Y, W, H] = b.map((v) => v * q), i = ch ? W * .05 : 0, line = W * .035; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(X + i, Y + i, W - i * 2, H - i * 2, W * .13); x.fill();
      if (!ch) { x.fillStyle = '#c9c9c9'; x.beginPath(); x.roundRect(X + line, Y + line, W - line * 2, H - line * 2, W * .1); x.fill(); }
      x.strokeStyle = '#000'; x.lineWidth = W * (ch ? .1 : .085); x.beginPath(); const L = (...p) => p.forEach((v, k) => x[k ? 'lineTo' : 'moveTo'](X + W * v[0], Y + H * v[1]));
      if (glyph === 'opt') { L([.2, .28], [.38, .28], [.6, .62], [.8, .62]); L([.56, .28], [.8, .28]); } else { L([.18, .44], [.68, .44]); L([.5, .25], [.69, .44], [.5, .63]); L([.8, .24], [.8, .64]); } x.stroke();
    }
    const d = x.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) { out.data[i * 4 + ch] = d[i * 4]; out.data[i * 4 + 3] = 255; }
  });
  return { tone: press.texture(out), rect: [0, 0, x1, y1] };
}

function layout() {
  VW = innerWidth; dpr = Math.min(devicePixelRatio || 1, 2); if (VW * dpr > 3300) dpr = 3300 / VW; const phone = VW <= 800, pitch = Math.max(4.4, VW / 320);
  for (const k in P) { const p = P[k], c = p.canvas; p.size(c.clientWidth, c.clientHeight, dpr, k === 'edge' ? Math.max(8, VW / 118) : pitch); }
  { const p = P.him, k = (phone ? Math.min(p.H * .62, p.W * 1.5) : p.H * .86) / 505; p.rect = [p.W * (phone ? .5 : .595) - 761 * k, p.H - 690 * k, 1102 * k, 713 * k]; const mask = typeMask(p.canvas, $$('#now [data-type]'), Math.max(8, VW * .0055)), to = p.cells(mask); p.dots(to, to.map((t) => [t[0], t[1], p.pitch * .34, 0])); p.origin = [p.W * .6, p.H * .4]; p.home = [p.rect[0] + p.rect[2] * .69, p.rect[1] + p.rect[3] * .5]; }
  { const p = P.ten, s = sheet10k(p.W, p.H, [5, 3], phone ? [.5, .5] : [.655, .5], 2); s.list.push([s.at[0] - s.g * 1.2, s.at[1], s.g * 1.12, 1], [s.at[0] + s.g * 1.2, s.at[1], s.g * 1.12, 1]); p.dots(s.list, s.list.map((t) => [t[0], 1, s.g * .12, t[3]])); p.origin = [p.W * .5, 0]; p.count = s.list.length; }
  { const p = P.seventy, cols = phone ? 10 : 14, rows = 70 / cols, gx = p.W / cols, gy = p.H / rows, big = Math.min(gx, gy) * .49, to = []; for (let i = 0; i < 70; i++) to.push([big + (p.W - big * 2) * (i % cols) / (cols - 1), big + (p.H - big * 2) * Math.floor(i / cols) / (rows - 1), big * Math.pow(1 - i / 69 * .88, .8), i === 1 ? 1 : 0]); p.dots(to, to.map((t) => [t[0], 2, 2, t[3]])); p.origin = [0, 0]; }
  { const p = P.five, s = sheet10k(p.W, p.H, [5, 4], [0, 0], 20), few = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) few.push([s.at[0] + (x - 2) * s.g, s.at[1] + (y - 1.5) * s.g, s.g * .46, 1]); p.dots([...s.list, ...few], [...s.list.map((t) => { const f = few[Math.min(3, Math.floor(t[1] / p.H * 4)) * 5 + Math.min(4, Math.floor(t[0] / p.W * 5))]; return [f[0], f[1], f[2], 1]; }), ...few]); p.origin = s.at; p.count = s.list.length + 20; }
  { const p = P.edge, g = p.pitch, rows = Math.ceil(p.H / g), cols = Math.ceil(p.W / g) + 2, to = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) to.push([(c - .5 + (r % 2) * .5) * g, p.H - (rows - 1 - r) * g - g * .15, g * .74 * Math.pow(r / (rows - 1), .8), 0]); p.dots(to, to.map((t) => [t[0], t[1], 0, 0])); p.origin = [p.W * .5, p.H]; }
  { const p = P.talk; if (p.ratio) { const h = Math.max(p.H, p.W / p.ratio) * 1.02, w = h * p.ratio; p.rect = [(p.W - w) * .5, (p.H - h) * .3, w, h]; } const to = p.cells(null, -2); p.dots(to, to.map((t) => [t[0], t[1], 0, 0])); p.origin = [p.W * .5, p.H * .5]; }
  for (const [k, sel, g] of [['opt', '#opt', 'opt'], ['tab', '.keys .key', 'tab']]) { const p = P[k], o = p.canvas.getBoundingClientRect(), t = keyTone($$(sel).map((e) => { const b = e.getBoundingClientRect(); return [(b.left - o.left) * dpr, (b.top - o.top) * dpr, b.width * dpr, b.height * dpr]; }), g); if (p.tone) press.gl.deleteTexture(p.tone); Object.assign(p, t); const to = p.cells(null, -2); p.dots(to, to.map((c) => [c[0], c[1], 0, 0])); p.origin = [0, p.H]; }
  { const p = P.me, k = p.H * (phone ? .95 : .94) / 752; p.rect = [p.W * (phone ? .5 : .77) - 366 * k, p.H - 797 * k, 800 * k, 800 * k]; const to = p.cells(typeMask(p.canvas, $$('#contact [data-type]'), Math.max(8, VW * .0055))); p.dots(to, to.map((t) => [t[0], t[1], 0, 0])); p.origin = [p.W * .76, p.H * .4]; p.home = [p.rect[0] + p.rect[2] * .46, p.rect[1] + p.rect[3] * .4]; }
  for (const p of LIST) p.dirty = true;
}

// ---------- the hand: every print on screen feels the pointer
let hand = null, seen = false; const ptrs = new Map(LIST.map((p) => [p, { x: 0, y: 0, vx: 0, vy: 0, on: 0 }]));
const local = (p, x, y) => { const b = p.canvas.getBoundingClientRect(); return [(x - b.left) * dpr, (y - b.top) * dpr]; }, inside = (p, q, m = 0) => q[0] > -m && q[1] > -m && q[0] < p.W + m && q[1] < p.H + m;
export function ring(p, x, y, a = 1) { if (STILL || !p) return; p.rings.push({ x, y, r: 0, a }); if (p.rings.length > 4) p.rings.shift(); p.dirty = true; }
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; hand = { x: e.clientX, y: e.clientY, ui: !!e.target.closest?.('a,button,.plate,#top') }; seen = true; }, { passive: true });
document.addEventListener('pointerleave', () => { hand = null; });
addEventListener('pointerdown', (e) => {
  for (const p of LIST) { if (!p.shown) continue; const q = local(p, e.clientX, e.clientY); if (!inside(p, q)) continue; ring(p, ...q); if (e.pointerType === 'touch') { hand = { x: e.clientX, y: e.clientY, until: performance.now() + 1600 }; seen = true; } if (p === P.five && p.p >= 1) { p.p = 0; p.go = true; } }
}, { passive: true });

// ---------- masthead
const top = $('#top'), links = $$('#top nav a'), mark = document.createElement('span'); mark.className = 'mark'; $('#top nav').prepend(mark);
const SECT = $$('main > section'), NAV = { now: 0, proof: 0, about: 0, recall: 1, work: 2, contact: 3 }; let where = -1, inkTop = null;
function masthead() {
  const h = top.offsetHeight; let cur = SECT[0], under = SECT[0]; for (const s of SECT) { const t = s.getBoundingClientRect().top; if (t < h * (s.classList.contains('paper') ? 1.4 : .5)) under = s; if (t < innerHeight * .45) cur = s; }
  if (scrollY + innerHeight > document.documentElement.scrollHeight - 4) cur = SECT.at(-1); const ink = under.classList.contains('paper'); if (ink !== inkTop) top.classList.toggle('ink', inkTop = ink);
  const i = NAV[cur.id]; if (i === where) return; where = i; links.forEach((l, k) => k === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); const a = links[i]; mark.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth})`;
}
addEventListener('scroll', masthead, { passive: true });
links.forEach((l) => l.addEventListener('click', () => { const id = l.hash.slice(1), p = P && { now: P.him, recall: P.opt, contact: P.me }[id]; if (p) setTimeout(() => ring(p, p.W / 2, p.H / 2, .9), 620); }));

// ---------- the clock: only prints on screen whose dots move are pressed again
export const app = { STILL, prints: P, ring, wake: (p) => { p.dirty = true; }, local: (p, x, y) => local(p, x, y) };
const recall = initRecall(app); initFolders(app);
let last = performance.now(), T = 0;
function frame(n) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000); last = n; if (document.hidden) return; T += dt; if (hand?.until && n > hand.until) hand = null; recall.tick(dt, n);
  for (const p of LIST) {
    if (!p.shown || !p.ready) continue; const t = ptrs.get(p); let q = hand && local(p, hand.x, hand.y); if (q && !inside(p, q, p.pitch * 10)) q = null;
    const ghost = p === P.him && !seen && p.p > .8 && T < 7.5; if (ghost) { const u = clamp((T - 1.4) / 5.6); q = [p.home[0] + p.H * (-.16 + .42 * smooth(0, .5, u) - .2 * smooth(.5, 1, u)), p.home[1] + p.H * (-.26 + .3 * u + .06 * Math.sin(u * 7))]; }
    if (p.go && p.p < 1) { p.p = Math.min(1, p.p + dt * 1000 / p.ms); p.dirty = true; }
    if (q) { const k = 1 - Math.exp(-dt * (ghost ? 8 : 26)); if (!t.on) { t.x = q[0]; t.y = q[1]; } const ox = t.x, oy = t.y; t.x += (q[0] - t.x) * k; t.y += (q[1] - t.y) * k; t.vx = mix(t.vx, (t.x - ox) / Math.max(dt, .001), .4); t.vy = mix(t.vy, (t.y - oy) / Math.max(dt, .001), .4); if (t.on < 1 || Math.abs(q[0] - t.x) + Math.abs(q[1] - t.y) > .2) p.dirty = true; t.on = Math.min(1, t.on + dt * 5); }
    else if (t.on) { t.on = Math.max(0, t.on - dt * 3); t.vx *= .8; t.vy *= .8; p.dirty = true; }
    const L = p.lens, want = p.photo && q && inside(p, q) && p.p >= 1 && !hand?.ui ? p.pitch * (VW <= 800 ? 20 : 30) : 0; if (Math.abs(want - L.r) > .2) { L.r += (want - L.r) * (1 - Math.exp(-dt * (want ? 9 : 14))); p.dirty = true; } else L.r = want; L.x = t.x; L.y = t.y;
    if (p.mode === 2 && p.rect) { const w = q && !ghost ? [t.x, t.y, .42] : ghost ? [t.x + p.H * .5, t.y - p.H * .1, .42] : [p.home[0] + p.rect[3] * .62, p.home[1] - p.rect[3] * .3, .42], k = p.lit ? 1 - Math.exp(-dt * 6) : 1; p.lit = true; for (let j = 0; j < 3; j++) { const d = w[j] - p.light[j]; if (Math.abs(d) > (j < 2 ? .5 : .002)) p.dirty = true; p.light[j] += d * k; } }
    for (const g of p.rings) { g.r += dt * p.pitch * 205; g.a *= Math.exp(-dt * 1.55); p.dirty = true; } while (p.rings.length && p.rings[0].a < .02) p.rings.shift(); if (p.energy > 1e-3) p.dirty = true;
    if (!p.dirty) continue; p.dirty = false; p.push(dt, t); p.press();
  }
}

async function start() {
  await document.fonts.ready; await Promise.all(['850 40px Grot', '700 40px Grot'].map((f) => document.fonts.load(f))); masthead(); mark.style.transition = 'none'; requestAnimationFrame(() => { mark.style.transition = ''; });
  if (!P) return;
  const pic = async (p) => { if (!p.src) return; const [t, f] = await Promise.all(p.src.map(load)); p.tone = press.texture(t); p.photo = press.texture(f); p.ratio = f.width / f.height; };
  await pic(P.him); layout(); for (const p of LIST) { p.p = STILL ? 1 : 0; p.ready = !p.src || p === P.him; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { const p = LIST.find((v) => v.canvas === e.target); p.shown = e.isIntersecting; if (p.shown) p.dirty = true; }), { rootMargin: '15% 0px' }), go = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { LIST.find((v) => v.canvas === e.target).go = true; go.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px', threshold: .12 });
  for (const p of LIST) { io.observe(p.canvas); go.observe(p.canvas); }
  if (STILL) { for (const p of [P.talk, P.me]) await pic(p); layout(); for (const p of LIST) { p.ready = true; if (p.mode === 2) p.light = [p.home[0] + p.rect[3] * .6, p.home[1] - p.rect[3] * .3, .42]; p.press(); } hand = null; addEventListener('pointermove', () => recall.tick(0, performance.now()), { passive: true }); return; }
  requestAnimationFrame(frame); for (const p of [P.talk, P.me]) pic(p).then(() => { layout(); p.ready = true; });
}
let rt, rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(() => { if (P) { layout(); if (STILL) LIST.forEach((p) => p.press()); } where = -1; masthead(); }, 120); });
start();
