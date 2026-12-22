import { T, S, view, resize, camera, cam, placeCamera, onTable, render, renderer, scene, Decal, photo, drawn, wake, clamp, seg, ss, mix, rnd, hex, shadows } from './gl.js';
import { Folder, Band, Slips, Fan, Tower, Key, Slab, rowsTexture, GRAV } from './things.js';
import { recall } from './recall.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = 'Onest, sans-serif';
const root = document.documentElement;
resize();

// ---------- sections and scroll: st counts screens, the same on every device ----------
const secs = $$('section'), ids = secs.map((s) => s.id), pins = secs.map((s) => +s.style.getPropertyValue('--pin')), tops = [0]; pins.forEach((p, i) => { tops[i + 1] = tops[i] + 1 + p; });
const HOLD = [0, .7, .62, .95, .82, .1, .2, 0]; let offs = [];
const measure = () => { offs = secs.map((s) => s.offsetTop); offs.push(root.scrollHeight); };
const toSt = (y) => { let i = 0; while (i < secs.length - 1 && y >= offs[i + 1]) i++; return tops[i] + ((y - offs[i]) / (offs[i + 1] - offs[i])) * (tops[i + 1] - tops[i]); };
const toY = (i, h = HOLD[i]) => calm ? offs[i] : Math.min(offs[i] + ((offs[i + 1] - offs[i]) * h) / (1 + pins[i]), root.scrollHeight - innerHeight);
let st = 0, raw = 0, at = 0;
const t = (i) => st - tops[i]; // 0 when section i is pinned

await Promise.all([document.fonts.load('600 40px Onest'), document.fonts.ready]);

// ---------- cards painted here ----------
const lines = (tone, n = 7, head = true) => drawn(624, 404, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); if (head) { g.fillStyle = tone; g.fillRect(34, 32, 190, 20); } g.fillStyle = '#dcdcd8'; for (let i = 0; i < n; i++) g.fillRect(34, 84 + i * 40, (w - 68) * (.55 + .45 * rnd(i + n)), 13); });
const bars = drawn(624, 404, (g, w, h) => { g.fillStyle = '#f4efe9'; g.fillRect(0, 0, w, h); g.fillStyle = '#17100c'; for (let i = 0; i < 6; i++) { let x = 34; for (let k = 0; x < w - 90; k++) { const l = 50 + 150 * rnd(i * 7 + k); g.fillRect(x, 34 + i * 60, Math.min(l, w - 34 - x), 34); x += l + 16; } } });
const flat = (c) => drawn(8, 8, (g) => { g.fillStyle = c; g.fillRect(0, 0, 8, 8); });
const big = (bg, fg, text, size, sub) => drawn(1248, 808, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `560 ${size}px ${FONT}`; g.letterSpacing = -.045 * size + 'px'; g.textBaseline = 'alphabetic'; const L = text.split('\n'); L.forEach((s, i) => g.fillText(s, 62, h - 74 - (L.length - 1 - i) * size * .96)); });
const me = drawn(1560, 1010, (g, w, h) => { g.fillStyle = '#CFC0F0'; g.fillRect(0, 0, w, h); }); { const im = new Image(); im.src = '../_shared/photos/portrait-cut.webp'; im.decode().then(() => { const g = me.image.getContext('2d'), k = 1010 * 1.02 / 1499; g.drawImage(im, 780 - 1273 * k / 2, 1010 - 1499 * k + 14, 1273 * k, 1499 * k); me.needsUpdate = true; wake.on = true; }); }
const print = (name, o = {}) => ({ map: photo(name), border: .1, gloss: .5, r: .035, paperBack: '#efeeea', ...o });
const shot = (name, o = {}) => ({ map: photo(name), r: .09, gloss: .12, ...o });

const F = {
  antler: new Folder({ back: '#1F3D2B', pocket: '#F4C3C2', glow: .74, cards: [{ map: flat('#1F3D2B') }, { map: lines('#1F3D2B', 7) }, { map: flat('#e88f8d') }] }),
  tue: new Folder({ back: '#B3123A', pocket: '#FBE8B5', glow: .78, cards: [{ map: lines('#B3123A', 7) }, { map: big('#B3123A', '#FBE8B5', '2', 640) }, shot('award')] }),
  cape: new Folder({ back: '#2340B0', pocket: '#F5A623', glow: .6, cards: [{ map: lines('#2340B0', 8) }, { map: flat('#2340B0') }, { map: lines('#2340B0', 7) }] }),
  stage: new Folder({ back: '#4E5426', pocket: '#CFC0F0', glow: .8, cards: [print('award', { zoom: 1.12, focus: [.5, .6] }), print('ai-house', { zoom: 1.25, focus: [.42, .42] }), print('talk'), print('back', { back: me, paperBack: '#fff' })] }),
  now: new Folder({ back: '#3A241C', pocket: '#3A241C', shut: true, cards: [{ map: bars, paper: '#f4efe9' }] }),
};
const R = {
  cape: new Folder({ back: '#2340B0', pocket: '#F5A623', glow: .62, cards: [{ map: big('#2340B0', '#F5A623', '500x', 420) }, shot('cape')] }),
  stack: new Folder({ back: '#B3123A', pocket: '#FBE8B5', glow: .8, cards: [shot('stacklink-3', { zoom: 1.32, focus: [.52, .46] }), shot('stacklink-2', { zoom: 1.32, focus: [.52, .46] }), shot('award'), shot('stacklink-4', { zoom: 1.32, focus: [.52, .46] }), shot('stacklink-1')] }),
  hack: new Folder({ back: '#4E5426', pocket: '#CFC0F0', glow: .8, cards: [shot('ai-house', { focus: [.4, .4], zoom: 1.1 }), shot('pitchr')] }),
  uni: new Folder({ back: '#1F3D2B', pocket: '#F4C3C2', glow: .78, cards: [{ map: big('#1F3D2B', '#F4C3C2', '2024', 400) }, { map: big('#e79c9b', '#1F3D2B', 'Computer Science\nand Engineering', 128) }] }),
};
const story = Object.values(F), record = Object.values(R), RK = Object.keys(R);
const band = new Band(F.now, '#BFD9EE'), slips = new Slips(10000, '#1F3D2B'), fan = new Fan(70, '#B3123A', '#FBE8B5'); fan.paint(FONT);
const tower = new Tower(500); tower.u.uT.value = rowsTexture(FONT);
const { Card } = await import('./things.js'); const world = new T.Group(); scene.add(world);
const one = new Card({ w: 2.5, h: 3.2, r: .03, map: tower.u.uT.value }, world); one.mesh.layers.disable(1);
const kOpt = new Key(2.7, 2.2, '#F5A623', '#3A241C'), kTab = new Key(3.2, 2.2, '#2340B0', '#1a2350'), slab = new Slab(8.7, 5.1, '#3A241C', '#17171a', '#17171a');
const prints = F.stage.cards; prints.forEach((c) => { c.hit = new T.Object3D(); F.stage.g.add(c.hit); });
const dougAt = new T.Object3D(); scene.add(dougAt);

// ---------- HTML on the objects ----------
const D = {};
for (const el of $$('.lab')) { const k = el.dataset.f; D[k] = new Decal(el, F[k].pocket, { z: .072, w: 3.6, h: Folder.PH, k: 1.3 }); }
for (const el of $$('.fold')) { const k = el.dataset.r; D['r' + k] = new Decal(el, R[k].pocket, { z: .072, w: 3.6, h: Folder.PH, k: 1 }); }
const pd = $$('#stage .print').map((el, i) => new Decal(el, prints[i].hit, { z: .02, w: 3.12, h: 2.02, k: 2 })), dMe = new Decal($('[data-p=me]'), prints[3].hit, { z: .02, w: 3.12, h: 2.02, k: 2 });
const dA = new Decal($('#side-a'), slab.g, { z: .22, w: 8.4, h: 4.8 }), dB = new Decal($('#side-b'), slab.g, { z: -.22, w: 8.4, h: 4.8, flip: true });
const dO = new Decal($('#key-option'), kOpt.cap, { z: .86, w: 2.3, h: 1.8 }), dT = new Decal($('#key-tab'), kTab.cap, { z: .86, w: 2.8, h: 1.8 }), dDoug = new Decal($('.doug'), dougAt, { w: 1.7, h: 1.7 }), dBig = new Decal($('.big'), world, { w: 3.12, h: 2.02, k: 2.7 });

// ---------- pointer ----------
const ptr = { x: innerWidth * .5, y: innerHeight * .3, on: false, moved: 0, v: 0 };
addEventListener('pointermove', (e) => { const n = performance.now(), d = Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y); ptr.v = d / Math.max(1, n - ptr.moved); ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = e.pointerType !== 'touch' || e.pressure > 0; ptr.moved = n; }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.on = false; ptr.moved = performance.now(); });

// ---------- the shut folder: pull it, it fights back ----------
const tug = { on: false, x0: 0, y0: 0, dx: 0, dy: 0, force: 0 };
{ const el = $('.shut'), f = F.now;
  const start = (x, y) => { const p = onTable(x, y, 1); tug.on = true; tug.x0 = p.x; tug.y0 = p.y; tug.dx = tug.dy = 0; el.classList.add('pull'); const s = f.s.x, ly = clamp((p.y - f.y.x) / s / Folder.H + .5, .12, .88); band.grab = Math.round(ly * (band.N - 1)); band.gx = band.dx[band.grab]; band.gy = band.dy[band.grab]; f.open.k = 170; f.open.c = 16; };
  const move = (x, y) => { if (!tug.on) return; const p = onTable(x, y, 1); tug.dx = p.x - tug.x0; tug.dy = p.y - tug.y0; };
  const end = () => { if (!tug.on) return; tug.on = false; el.classList.remove('pull'); band.grab = -1; const f0 = tug.force; f.open.k = 900; f.open.c = 12; f.x.v -= tug.dx * 5 * f0; f.y.v -= tug.dy * 5 * f0; f.rz.v -= tug.dx * f0 * .9; tug.force = 0; tug.hit = f0; };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); start(e.clientX, e.clientY); });
  el.addEventListener('pointermove', (e) => move(e.clientX, e.clientY)); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  el.addEventListener('pointerenter', () => { if (!tug.on) { f.open.v += .8; band.vx[9] += 40; band.live = 1; } });
  el.addEventListener('click', (e) => { if (e.detail === 0) { const r = el.getBoundingClientRect(), x = r.right - 40, y = r.top + 40; start(x, y); let k = 0; const go = () => { k += .06; move(x + 320 * k, y - 130 * k); k < 1 ? requestAnimationFrame(go) : end(); }; go(); } });
  f.onSlam = (v) => { const p = tug.hit || 0; if (!p) return; tug.hit = 0; f.hop(2 + 11 * p); f.rx.v += p * 3; cam.y.v += p * 2.4; story.forEach((o) => { if (o === f || !o.on) return; const d = Math.hypot(o.x.x - f.x.x, o.y.x - f.y.x); setTimeout(() => { o.hop((15 * p) / (1 + d * .12)); o.rz.v += (o.x.x > f.x.x ? -1 : 1) * p * 1.6; o.ry.v += p * 2; }, d * 13); }); };
}
function tugStep() { const f = F.now; if (!tug.on) return; const d = Math.hypot(tug.dx, tug.dy), n = tug.force = 1 - Math.exp(-d / 2.6), ux = tug.dx / (d || 1), uy = tug.dy / (d || 1), reach = 2.1 * n; const shake = n > .6 ? Math.sin(performance.now() * .09) * .012 * (n - .6) * 5 : 0;
  band.gx = ux * reach; band.gy = uy * reach; f.open.t = .03 + .5 * n * n + shake; f.x.t += ux * n * .5; f.y.t += uy * n * .42; f.rz.t += (ux * .1 - uy * .02) * n + shake; f.peek.t = n * n * 1.6; f.rx.t = -uy * .05 * n; f.ry.t = ux * .07 * n; }

// ---------- prints: pick up, turn, flick ----------
const stageState = { from: [-.12, .1, .3, .5], home: [] }; const V = new T.Vector3(), IM = new T.Matrix4();
function localAt(f, x, y, z) { IM.copy(f.g.matrixWorld).invert(); return V.set(x, y, z).applyMatrix4(IM); }
$$('.print').forEach((el) => { const c = prints[el.dataset.p === 'me' ? 3 : +el.dataset.p], f = F.stage; let g = null;
  const turn = (x = 0) => c.toss(17, 1, 1, x < 0 ? -1 : 1);
  el.addEventListener('pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); const p = onTable(e.clientX, e.clientY, .1), l = localAt(f, p.x, p.y, .1); g = { ox: l.x - c.x.x, oy: l.y - c.y.x, x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; });
  el.addEventListener('pointermove', (e) => { if (!g) return; g.far = Math.max(g.far, Math.hypot(e.clientX - g.x, e.clientY - g.y)); if (g.far < 7) return; if (!c.held) { c.held = c.free = true; c.fall = false; el.classList.add('held'); top3(c); for (const k of ['x', 'y']) { c[k].k = 420; c[k].c = 30; } }
    const p = onTable(e.clientX, e.clientY, 1.3), l = localAt(f, p.x, p.y, 1.3); c.x.t = l.x - g.ox; c.y.t = l.y - g.oy; });
  const up = (e) => { if (!g) return; const q = g; g = null; if (!c.held) { if (e.type === 'pointerup' && performance.now() - q.t < 450) { top3(c); const r = el.getBoundingClientRect(); turn(e.clientX - r.left - r.width / 2); } return; }
    c.held = false; el.classList.remove('held'); for (const k of ['x', 'y']) { c[k].k = 130; c[k].c = 17; } const v = Math.hypot(c.x.v, c.y.v); c.z.t = c.rest; c.fall = true; c.rz.v += (q.ox * c.y.v - q.oy * c.x.v) * .16; if (v > 9) { const side = Math.abs(c.x.v) > Math.abs(c.y.v); c.toss(Math.min(24, 9 + v * .35), v > 34 ? 2 : 1, side ? 1 : 0, side ? Math.sign(c.x.v) : -Math.sign(c.y.v)); } };
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, up); el.addEventListener('click', (e) => { if (e.detail === 0) { top3(c); turn(1); } }); });
let topZ = 4; function top3(c) { const s = F.stage.s.x; c.recvW = (++topZ) * .035; c.rest = (c.recvW + .02 - F.stage.z.x) / s; c.z.t = c.rest; c.mesh.renderOrder = topZ; }

// ---------- work folders ----------
let open = null, card = 0, hot = null;
const folds = $$('.fold'), arts = Object.fromEntries($$('#work article').map((a) => [a.dataset.r, a]));
function show(k, i) { if (open && open !== k) shut(); open = k; card = i ?? R[k].cards.length - 1; folds.forEach((b) => b.setAttribute('aria-expanded', b.dataset.r === k)); for (const n in arts) { arts[n].classList.toggle('on', n === k); arts[n].inert = n !== k; } turnTo(card); openY = scrollY; }
function turnTo(i) { const n = R[open].cards.length; card = (i + n) % n; $$('div', arts[open]).forEach((d) => d.classList.toggle('cur', +d.dataset.c === card)); R[open].cards.forEach((c, j) => { c.out = j === card; if (c.out) { c.z.v += 9; c.rz.v += (rnd(j + performance.now()) - .5) * 2; } }); wake.on = true; }
function shut() { if (!open) return; R[open].cards.forEach((c) => { c.out = false; }); arts[open].classList.remove('on'); arts[open].inert = true; folds.forEach((b) => b.setAttribute('aria-expanded', false)); open = null; wake.on = true; }
let openY = 0;
folds.forEach((b) => { const k = b.dataset.r, f = R[k]; const which = (e) => { const n = f.cards.length, w = onTable(e.clientX, e.clientY, .3), q = (w.x - f.x.x) / (f.s.x * 2.4) + .5; f.hover = clamp(Math.floor(q * n), 0, n - 1); };
  b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hot = k; which(e); } }); b.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') which(e); }); b.addEventListener('pointerleave', () => { if (hot === k) hot = null; f.hover = -1; });
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { hot = k; f.hover = f.cards.length - 1; } }); b.addEventListener('blur', () => { if (hot === k) hot = null; f.hover = -1; });
  b.addEventListener('click', (e) => { if (open === k) { const over = f.hover >= 0 && e.detail && !e.target.closest('s') && e.target !== b.querySelector('b') && f.cards.length > 1 && onTable(e.clientX, e.clientY, .3).y > f.y.x + .4 * f.s.x; over ? turnTo(f.hover === card ? card + 1 : f.hover) : shut(); } else show(k, f.hover >= 0 && e.detail ? f.hover : undefined); }); });
$('.big').addEventListener('click', () => { if (open) R[open].cards.length > 1 ? turnTo(card + 1) : shut(); });
addEventListener('keydown', (e) => { if (!open) return; if (e.key === 'Escape') { const b = folds.find((x) => x.dataset.r === open); shut(); b.focus({ preventScroll: true }); } if (e.key === 'ArrowRight') turnTo(card + 1); if (e.key === 'ArrowLeft') turnTo(card - 1); });

// ---------- recall ----------
const rc = recall({ tapOption: () => { kOpt.tap(); slab.rx.v += .5; slab.ry.v += .35; }, tapTab: () => { kTab.tap(); slab.rx.v += .4; slab.ry.v += .3; }, reduced: calm });
for (const [id, k] of [['#key-option', kOpt], ['#key-tab', kTab]]) { const el = $(id); el.addEventListener('pointerdown', () => k.press(1)); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(n, () => k.press(0)); }
$$('.how button').forEach((b) => b.addEventListener('click', () => scrollTo({ top: toY(5, b.dataset.side === 'a' ? .1 : .85), behavior: calm ? 'auto' : 'smooth' })));

// ---------- where everything lies ----------
let P = {}, texts = [];
function layout() {
  measure(); for (const d of Decal.all) d.size(); const ph = view.phone, k = view.W / 17.78, W = view.W, sf = ph ? .92 : clamp(k * 1.05, .8, 1.02);
  P = ph ? {
    now: { antler: [-.75, .35, .12, .86, 0], tue: [.75, -.55, -.1, .86, .3], cape: [-.7, -1.75, .07, .86, .6], stage: [.8, -2.6, -.08, .86, .3], now: [0, -3.45, -.03, 1.1, .95] },
    mouth: [0, -5.1, 1], tue: [-.9, -1.9, .46], fan: { x: -.95, y: -1.55, r: 1.95, s: .56, a0: 100, a1: -88 }, cape: [-1.05, -3.2, .62], tower: [1.3, .4, .52], one: [-.95, -.3], stage: [-1.2, -3.6, .7],
    prints: [[-.55, 3.3, .1, 1.02], [.6, 1.5, -.09, 1.02], [-.3, -.6, .06, 1.1], [.02, 1.1, -.04, 1.36]], slab: [0, .15, .5], opt: [1.15, -3.0, .62], tab: [1.0, -3.0, .62], doug: [1.75, 4.1, .55],
    work: [[-1.1, 1.6], [1.1, 1.6], [-1.1, -1.9], [1.1, -1.9]], ws: .57, open: [-.7, -3.35, .7], big: [0, -.15, 1.38], pile: [0, -2.1, 1.0], me: [.05, -1.5, 1.3],
  } : {
    now: { antler: [-6.35 * k, -1.5, .13, 1.26 * sf, 0], tue: [-3.5 * k, -2.55, -.07, 1.26 * sf, .34], cape: [2.75 * k, -2.5, .07, 1.26 * sf, .34], stage: [5.0 * k, -1.55, -.11, 1.26 * sf, 0], now: [-.45 * k, -1.75, -.03, 1.6 * sf, .72] },
    mouth: [-.6 * k, -4.95, 1.5], tue: [1.35 * k, -.75, .84], fan: { x: 1.35 * k, y: -.8, r: 3.3, s: .98, a0: 97, a1: -97 }, cape: [-4.6 * k, -2.5, .96], tower: [-4.6 * k, 1.35, 1], one: [-1.55 * k, -.2], stage: [-6.1 * k, -2.9, 1.0],
    prints: [[-3.9 * k, 2.35, .11, 1.42], [3.5 * k, 2.45, -.09, 1.42], [4.15 * k, -2.0, .07, 1.62], [-.35 * k, -.35, -.05, 2.24]], slab: [-3.35 * k, -1.25, 1], opt: [4.1 * k, -2.6, 1], tab: [4.1 * k, -2.6, 1], doug: [1.55 * k, 2.55, 1],
    work: [[-6.25 * k, -1.35], [-2.5 * k, -1.35], [1.25 * k, -1.35], [5.0 * k, -1.35]], ws: 1.0 * sf, open: [-6.2 * k, -3.0, .98], big: [1.55 * k, .1, 2.86 * Math.min(1, k)], pile: [-4.8 * k, -1.5, 1.22], me: [-4.55 * k, -.55, 1.72],
  };
  tower.u.uO.value.set(P.tower[0], P.tower[1], 0); tower.u.uS.value.set(2.5 * P.tower[2], 3.2 * P.tower[2], .03 * (ph ? .8 : 1));
  // the slips keep clear of the words: measure them where they will be pinned
  const th = cam.th.x, py = cam.y.x, px = cam.x.x, pz = cam.z.x, pan = cam.pan; cam.th.x = .42; cam.y.x = cam.x.x = cam.z.x = cam.pan = 0; placeCamera();
  const base = $('#antler .ink').getBoundingClientRect(), cut = ph ? 14 : 38; texts = $$('#antler h2, #antler p').map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return [b.left - cut, b.top - base.top - (e.tagName === 'H2' ? 0 : cut * .5), b.right + cut, b.bottom - base.top + cut * .4]; });
  const nb = $('#nav').getBoundingClientRect(); texts.push(ph ? [0, view.h - 60, view.w, view.h + 200] : [nb.left - 20, view.h * .24, view.w + 50, view.h * .76]);
  const a = slips.rest.array, n = slips.n; let i = 0, tries = 0; while (i < n) { const s = tries++, sx = (-.04 + 1.08 * rnd(s * 1.37)) * view.w, sy = (-.05 + 1.12 * rnd(s * 2.11 + 5)) * view.h, e = (rnd(s + .5) - .5) * cut * .9; if (texts.some((q) => sx > q[0] + e && sx < q[2] + e && sy > q[1] + e && sy < q[3] + e)) continue; const p = onTable(sx, sy); a.set([p.x, p.y, rnd(s * 3.3) * 6.283, s], i * 4); i++; }
  const h = texts[0], b2 = texts[1], spot = ph ? [[view.w * .36, h[3] + 150], [view.w * .56, h[3] + 172]] : [[b2[2] + view.w * .035, b2[1] + 74], [b2[2] + view.w * .067, b2[1] + 98]]; spot.forEach((q, j) => { const p = onTable(q[0], q[1]); a.set([p.x, p.y, j ? .5 : -.25, 0], (n - 2 + j) * 4); });
  slips.rest.needsUpdate = true; const u = Math.sqrt((view.W * 10) / 177.8); slips.u.uSz.value.set(.105 * u, .064 * u); cam.th.x = th; cam.y.x = py; cam.x.x = px; cam.z.x = pz; cam.pan = pan; wake.on = true;
}

// ---------- the one timeline ----------
let deal = 0, wasStage = [0, 0, 0, 0], landed = false, piled = false, dropped = false, meOut = false, lastSide = 0;
const near = (i, a = 1.15) => t(i) > -a && t(i) < pins[i] + a;
function direct(dt) {
  const L = -(view.W / 2 + 4.5), Rr = view.W / 2 + 4.5, ph = view.phone; for (const f of story) f.on = false; for (const f of record) f.on = near(6, .98);
  let th = .42, cz = 0;
  const lean = (f, amt = 1) => { if (!ptr.on || calm) { f.rx.t = f.ry.t = 0; return; } const p = onTable(ptr.x, ptr.y, .3), dx = p.x - f.x.x, dy = p.y - f.y.x, fall = 1 / (1 + (dx * dx + dy * dy) * .012); f.ry.t = clamp(dx * .034, -.15, .15) * fall * amt; f.rx.t = clamp(-dy * .04, -.14, .14) * fall * amt; };
  const inn = (i, a = -.62, b = -.08) => ss(a, b, t(i)), gone = (i, a = .42, b = .92) => ss(a, b, t(i) - pins[i]);
  const slide = (f, i, x, y, s, rz) => { const e = inn(i), g = gone(i); f.on = e > 0 && g < 1; const was = f.lastOn; f.lastOn = f.on; const tx = mix(mix(Rr, x, e), L, g * g); if (f.on && !was) { f.x.set(tx); f.y.set(y); f.rz.set(rz); f.s.set(s); f.floor = 0; f.z.set(0); f.air = false; } f.pose({ x: tx, y, s, rz: rz - (1 - e) * .5 + g * .45, floor: 0 }); };

  // opening pile, swept to the right by the next folder
  if (t(0) < 1.02) { const a = t(0); for (const k in P.now) { const f = F[k], [x, y, rz, s, fl] = P.now[k]; if (k === 'antler') continue; const j = { stage: 0, cape: .05, now: .12, tue: .2 }[k], e = ss(.06 + j, .62 + j, a); f.on = e < 1; if (!f.on) continue; f.lastOn = false; f.pose({ x: x + e * (view.W + 6), y: y + e * 1.2, rz: rz - e * .7, s, floor: fl, open: k === 'now' ? 0 : .09, peek: 0, fan: 0 }); lean(f, k === 'now' ? .8 : 1.1); if (hotLab === k && k !== 'now') { f.peek.t = 1; f.open.t = .2; } } tugStep(); }
  // Antler: from its place in the pile to the front edge, then it bursts
  { const f = F.antler, a = t(0), b = t(1), [x, y, rz, s] = P.now.antler, m = P.mouth; if (b < pins[1] + .95) { const e = ss(.08, .85, a), g = gone(1, .5, .95); f.on = true; f.pose({ x: mix(mix(x, m[0], e), L, g * g), y: mix(y, m[1], e), rz: mix(rz, 0, e) + g * .4, s: mix(s, m[2], e), floor: 0, open: mix(.09, .62, ss(-.5, -.25, b) * (1 - ss(pins[1] + .4, pins[1] + .52, b))), peek: 0 }); lean(f, 1.1 * (1 - e)); if (hotLab === 'antler' && e < .1) { f.peek.t = 1; f.open.t = .2; } if (e > .9) f.cards.forEach((c) => { c.mesh.visible = b < -.1 || b > pins[1] + .35; }); else f.cards.forEach((c) => { c.mesh.visible = true; }); } }
  { const b = t(1), go = Math.min(seg(-.34, .46, b), 1 - seg(pins[1] - .02, pins[1] + .42, b)), r = calm ? 9 : 1.15 * dt; slips.b += clamp(go - slips.b, -r * 1.5, r); slips.mesh.visible = slips.b > .001; slips.u.uB.value = slips.b * 1.0; const f = F.antler; slips.u.uM.value.set(f.x.x, f.y.x + .55 * f.s.x, .55 * f.s.x); slips.mesh.material.uniforms.uTwo.value = 1.75; }
  // 70 cards
  { const i = 2, q = t(i), f = F.tue; if (near(i, 1.1) && t(0) > .9) { slide(f, i, P.tue[0], P.tue[1], P.tue[2], -.04); f.pose({ open: .09 + .38 * ss(-.2, -.05, q) * (1 - ss(pins[i] + .3, pins[i] + .45, q)), peek: 0 }); }
    const want = calm ? (near(i, .5) ? 70 : 0) : Math.round(70 * Math.min(seg(-.1, .46, q), 1 - seg(pins[i] - .02, pins[i] + .34, q))); deal = calm ? want : clamp(want, deal - 230 * dt, deal + 110 * dt); const on = near(i, .95) && (f.on || deal > 0); fan.mesh.visible = on && deal > 0;
    if (on) { const A = P.fan, c = Math.cos(f.rz.x), sn = Math.sin(f.rz.x), hx = f.x.x - sn * .25 * f.s.x, hy = f.y.x + c * .25 * f.s.x; const w = ptr.on && !calm ? onTable(ptr.x, ptr.y, .4) : null, wr = w ? Math.hypot(w.x - A.x, w.y - A.y) / A.r : 9, wa = w && wr > .6 && wr < 1.75 ? Math.atan2(w.y - A.y, w.x - A.x) : null;
      for (const o of fan.b) { const n = o.i, order = n === 1 ? 69 : n === 0 ? 68 : 69 - n, out = deal > order, a = (A.a0 + (A.a1 - A.a0) * n / 69) * Math.PI / 180;
        if (out) { let r = A.r, lift = 0; if (wa !== null) { const d = (a - wa) / .16; lift = Math.exp(-d * d); r += lift * .5 * A.s; } const his = n === 1 ? 1 : 0; if (his) { r += .92 * A.s; lift = 0; } o.x.t = A.x + r * Math.cos(a) + his * .1; o.y.t = A.y + r * Math.sin(a); o.rz.t = a - Math.PI / 2 - his * .06; o.z.t = .05 + (69 - n) * .0125 * A.s + lift * .2 + his * .7; o.s.t = A.s * (1 + his * .28); o.rx.t = lift * -.12; o.ry.t = his && w ? clamp((w.x - o.x.x) * .05, -.3, .3) : 0; if (his && w) o.rx.t = clamp((o.y.x - w.y) * .05, -.3, .3); o.sh = his ? 1 : .5; o.recv = his ? .85 * A.s : o.z.x - .022; if (!o.was) { o.z.v = 6 + 5 * rnd(n); } }
        else { o.x.t = hx; o.y.t = hy; o.rz.t = f.rz.x; o.z.t = .1 + n * .001; o.s.t = A.s * .92; o.rx.t = o.ry.t = 0; o.sh = 0; o.recv = 0; if (Math.abs(o.x.x - hx) > 3 && !o.was) { o.x.set(hx); o.y.set(hy); } }
        o.was = out; } } }
  // 500 sheets
  { const i = 3, q = t(i), f = F.cape, e = near(i, 1.1); if (e && t(0) > .9) slide(f, i, P.cape[0], P.cape[1], P.cape[2], .04); const side = ss(-.12, .26, q) * (1 - ss(pins[i] + .16, pins[i] + .5, q)); if (e) { th = mix(.42, ph ? 1.22 : 1.29, side); cz = side * (ph ? 3.9 : 3.95); f.pose({ open: .09 + .3 * ss(-.2, -.08, q) * (1 - ss(pins[i] + .35, pins[i] + .5, q)), peek: 0 }); }
    const go = Math.min(seg(.02, pins[i] - .08, q), 1 - seg(pins[i], pins[i] + .3, q)); tower.G += clamp(go - tower.G, calm ? -9 : -2.4 * dt, calm ? 9 : 1.1 * dt); tower.mesh.visible = e && tower.G > .0005;
    if (e && ptr.on && !calm) { const k = clamp((ptr.x / view.w) * 2 - 1, -1, 1); tower.lx.t = k * .5; tower.k.t = Math.abs(ptr.x - scrX(P.tower[0])) < view.ppu * 2.2 * P.tower[2] ? 1 : 0; tower.py = clamp((view.h - ptr.y) / view.ppu - 1.05 * (1 - side), 0, 15) * 1.0 - .55; }
    const out = q > -.14 && q < pins[i] + .36; if (one.world !== out) { one.world = out; if (out) { one.z.v = 9; } } one.mesh.visible = e && f.on && (out || Math.abs(one.x.x - f.x.x) > .2 || f.open.x > .12); const s = P.tower[2], c = P.cape; if (out) { const l = ss(-.02, .14, q); one.x.t = mix(P.tower[0], P.one[0], l); one.y.t = mix(P.tower[1], P.one[1], l); one.rz.t = l * -.05; one.z.t = .02; one.s.t = s; } else { one.x.t = f.x.x; one.y.t = f.y.x + .2 * c[2]; one.z.t = .1; one.rz.t = f.rz.x + Math.PI / 2; one.s.t = s * .8; if (!f.on || f.open.x < .12) for (const k of ['x', 'y', 'rz', 's']) one[k].set(one[k].t); } }
  // prints on the table
  { const i = 4, q = t(i), f = F.stage; if (near(i, 1.1) && t(0) > .9) { slide(f, i, P.stage[0], P.stage[1], P.stage[2], .1); let any = false; prints.forEach((c, j) => { const out = calm ? near(i, .5) : q > stageState.from[j] && q < pins[i] + .05 + (3 - j) * .06; if (out !== c.out) { c.out = out; if (out) { const [x, y, rz, s] = P.prints[j]; c.free = false; c.home = { x, y, rz, s }; c.recvW = (j + 1) * .035; c.fall = true; c.z.v = 15; c.rz.x -= 1.1; c.rz.v = 5; c.ry.v = 6; } else { c.free = c.held = false; c.fall = false; if (c.shown) { c.toss(12, 1); } } }
        if (c.out && !c.free) { f.send(c, { ...c.home, z: c.recvW + .02 }); c.rest = c.z.t; } if (c.out) { any = true; c.recv = c.recvW - .02; if (c.held) { c.z.t = c.rest + 1.1 / c.s.x; c.rz.v += clamp(-c.x.v * .0016, -.2, .2); c.rx.t = clamp(-c.y.v * .02, -.5, .5); c.ry.t = clamp(c.x.v * .02, -.5, .5); } else if (c.free) { const p = c.mesh.matrixWorld.elements, bx = view.W / 2 - .6, rb = ph ? bx : bx - 1.6; if ((p[12] > rb && c.x.v > 0) || (p[12] < -bx && c.x.v < 0)) c.x.v *= -.5; if ((p[13] > 4.4 && c.y.v > 0) || (p[13] < (ph ? -3.6 : -4.4) && c.y.v < 0)) c.y.v *= -.5; } } }); f.pose({ open: any || (q > -.25 && q < pins[i] + .35) ? .42 : .09, peek: 0 }); f.rx.t = f.ry.t = 0; }
    const live = q > -.2 && q < pins[i] + .3; pd.forEach((d, j) => { d.show = live && prints[j].out; }); }
  // Recall
  { const i = 5, q = t(i), e = near(i, 1.0), g = gone(i, .28, .8); const on = e && q > -.62; if (on !== dropped) { dropped = on; if (on && !calm) { slab.drop(9); kOpt.drop(15); kTab.drop(13); slab.x.set(P.slab[0]); slab.y.set(P.slab[1]); } } slab.on = on && g < 1; const b = ss(.42, .72, q), second = b > .5; kOpt.on = on && (b < .98) && g < 1; kTab.on = on && b > .02 && g < 1; const out = L * 2.1 * g * g;
    slab.x.t = P.slab[0] + out; slab.y.t = P.slab[1]; slab.s.t = P.slab[2]; slab.rz.t = .018 + g * .2; slab.turn.t = -Math.PI * b; kOpt.x.t = P.opt[0] + b * (view.W * .8); kOpt.y.t = P.opt[1]; kOpt.s.t = P.opt[2]; kOpt.rz.t = -.05 - b * .8; kTab.x.t = P.tab[0] + (1 - b) * (view.W * .8) + out; kTab.y.t = P.tab[1]; kTab.s.t = P.tab[2]; kTab.rz.t = .04 + (1 - b) * .8; if (on && ptr.on && !calm) { const p = onTable(ptr.x, ptr.y), r = clamp((p.x - slab.x.x) * .006, -.05, .05); slab.ry.t = r; slab.rx.t = clamp(-(p.y - slab.y.x) * .008, -.04, .04) * (1 - Math.sin(Math.PI * b)); for (const k of [kOpt, kTab]) { k.ry.t = clamp((p.x - k.x.x) * .02, -.1, .1); k.rx.t = clamp(-(p.y - k.y.x) * .02, -.1, .1); } } else { slab.ry.t = slab.rx.t = 0; }
    dDoug.show = on && g < 1; dougAt.position.set(P.doug[0] + (slab.x.x - P.slab[0]), P.doug[1], .02 + slab.z.x * .6); dougAt.scale.setScalar(P.doug[2]); dougAt.rotation.z = -.06 + slab.rx.v * .05; dougAt.updateMatrixWorld(); if (dDoug.show) { rc.look(clamp((ptr.x - scrX(dougAt.position.x)) / (view.w * .5), -1, 1)); const s = P.doug[2]; shadows.add(dougAt.position.x - .02, dougAt.position.y + .02, .6 * s, .54 * s, -.06, .3 * s, 0, .1 + slab.z.x * .6, 0, 0, .9, [.12, .2, .28]); }
    const live = q > -.32 && q < pins[i] + .32; const sd = live ? (second ? 'b' : 'a') : ''; rc.side(sd); $how.classList.toggle('on', live); if (sd) $$how.forEach((x) => x.classList.toggle('cur', x.dataset.side === sd)); }
  // work
  if (near(6, .98)) { const q = t(6); if (open && Math.abs(scrollY - openY) > innerHeight * .16) shut(); RK.forEach((k, j) => { const f = R[k], e = ss(-.72 + j * .07, -.2 + j * .06, q), g = ss(pins[6] + .12 + j * .05, pins[6] + .6 + j * .05, q), [x, y] = P.work[j], me = open === k, away = open && !me; const T0 = me ? P.open : [x, away ? y - 7.5 : y, P.ws]; if (!f.lastOn && f.on) { f.x.set(Rr + j * 4); f.y.set(y); f.z.set(0); } f.lastOn = f.on;
      f.pose({ x: mix(mix(Rr + j * 3, T0[0], e), L - (3 - j) * 3, g * g), y: T0[1], s: T0[2], rz: (rnd(j + 4) - .5) * .05 - (1 - e) * .3 + g * .3, floor: 0, fan: hot === k && !open ? 1 : me ? .55 : 0, peek: 0, open: hot === k || me ? .26 : .1 }); if (!open) lean(f, .8); else f.rx.t = f.ry.t = 0;
      if (me) { const c = f.cards[card]; f.send(c, { x: P.big[0], y: P.big[1], z: .5, s: P.big[2], rz: -.012, rx: ptr.on && !calm ? clamp((P.big[1] - onTable(ptr.x, ptr.y).y) * .012, -.07, .07) : 0, ry: ptr.on && !calm ? clamp((onTable(ptr.x, ptr.y).x - P.big[0]) * .012, -.08, .08) : 0 }); c.recv = -.1; } D['r' + k].show = !away; }); dBig.show = !!open; if (open) { const m = R[open].cards[card].mesh; dBig.obj = m; dBig.z = .02; } } else { if (open) shut(); dBig.show = false; }
  // contact: the folders come back, squared up, his face on top
  { const q = t(7), names = ['cape', 'tue', 'stage', 'antler', 'now'], [x, y, s] = P.pile, on = q > -.62; if (on !== piled) { piled = on; } names.forEach((k, j) => { const f = F[k], here = q > -.62 + j * .07; if (here) { if (!f.pile) { f.pile = true; f.x.set(x + (rnd(j) - .5) * 1.2); f.y.set(y + (rnd(j + 9) - .5) * .6); f.rz.set((rnd(j * 2 + 1) - .5) * .7); f.s.set(s); f.floor = j * .2 * s; f.open.set(.02); f.fan.set(0); f.peek.set(0); if (!calm) f.drop(10); } f.on = true; const sq = ss(-.3, -.08, q); f.pose({ x: x + (1 - sq) * (rnd(j) - .5) * 1.2, y: y + (1 - sq) * (rnd(j + 9) - .5) * .6, rz: .03 + (1 - sq) * (rnd(j * 2 + 1) - .5) * .7, s, floor: j * .2 * s, open: .02, peek: 0, fan: 0 }); f.rx.t = f.ry.t = 0; f.cards.forEach((c) => { c.mesh.visible = j > 2 || k === 'stage'; }); } else f.pile = false; });
    const c = prints[3], out = calm ? q > -.5 : q > -.12; if (q > -.6) { if (out !== meOut) { meOut = out; c.out = out; c.free = false; if (out) { c.recvW = 5 * .2 * s + .16; c.home = { x: P.me[0], y: P.me[1], rz: -.07, s: P.me[2] }; if (calm) { c.shown = true; c.base = Math.PI; } else { c.fall = true; c.z.v = 16; c.toss(20, 1); } } else if (c.shown) { c.shown = false; c.base = 0; } } if (out && !c.free) { F.stage.send(c, { ...c.home, z: c.recvW + .02 }); c.rest = c.z.t; } if (out) { c.recv = c.recvW - .03; if (c.held) { c.z.t = c.rest + 1.1 / c.s.x; c.rx.t = clamp(-c.y.v * .02, -.5, .5); c.ry.t = clamp(c.x.v * .02, -.5, .5); } } } else if (meOut) { meOut = false; }
    dMe.show = out && q > -.6; F.stage.shadowOn = undefined; }
  cam.th.t = th; cam.z.t = cz; cam.x.t = ptr.on && !calm && !ph ? ((ptr.x / view.w) - .5) * .22 : 0; cam.y.t = 0;
}
const $how = $('.how'), $$how = $$('.how button'); let hotLab = null;
$$('.lab').forEach((el) => { el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') hotLab = el.dataset.f; }); el.addEventListener('pointerleave', () => { hotLab = null; }); el.addEventListener('focus', () => { hotLab = el.dataset.f; }); el.addEventListener('blur', () => { hotLab = null; }); });
const scrX = (x) => view.w / 2 + (x - cam.x.x - cam.pan) * view.ppu;

// ---------- menu ----------
const items = $$('#nav li'), wheel = new S(0, 120, 17); let turned = -1;
function menu() { if (Math.abs(wheel.x - turned) < .0008) return; turned = wheel.x; if (!view.phone) items.forEach((li, i) => { const d = i - wheel.x; li.style.transform = `rotate(${(d * 3.5).toFixed(3)}deg)`; li.firstElementChild.style.opacity = clamp(1 - Math.abs(d) * .3, .64, 1).toFixed(3); li.firstElementChild.style.fontWeight = Math.abs(d) < .5 ? 640 : 520; }); }
function mark() { const i = Math.max(0, tops.findIndex((x, k) => st < tops[k + 1] - .5)); if (i !== at || items[i].firstElementChild.getAttribute('aria-current') !== 'true') { at = i; items.forEach((li, k) => { k === i ? li.firstElementChild.setAttribute('aria-current', 'true') : li.firstElementChild.removeAttribute('aria-current'); li.classList.toggle('big', view.phone && (k === i || (k === 0 && i < 5 && i > 0))); }); } wheel.t = i; }

// one click: the whole table is pulled aside and the next thing slides in
const pan = new S(0, 95, 14); let jump = null;
function go(i, focus) { if (calm) { scrollTo(0, toY(i)); return; } if (jump) return; if (Math.abs(toY(i) - scrollY) < 30) return; const dir = toY(i) > scrollY ? 1 : -1; jump = { i, dir, t: 0 }; wake.on = true; }
function jumpStep(dt) { if (!jump) { if (Math.abs(pan.x) + Math.abs(pan.v) > .0005) { pan.step(dt / 2); pan.step(dt / 2); } else pan.set(0); return; } jump.t += dt / .24; const far = view.W + 5; pan.x = jump.dir * far * jump.t * jump.t; if (jump.t < 1) return;
  const { i, dir } = jump; jump = null; scrollTo({ top: toY(i), behavior: 'instant' }); raw = st = toSt(toY(i)); slips.b = 0; tower.G = 0; deal = 0; prints.forEach((c) => { c.out = false; c.shown = false; }); for (const f of story) { f.lastOn = false; f.pile = false; } meOut = false; dropped = i !== 5 ? false : false; direct(.001); settle(); if (i === 0) intro(6); prints.forEach((c) => { c.out = false; }); if (i === 7) { for (const f of story) f.pile = false; } if (i === 2) { deal = 0; } pan.set(0); pan.x = -dir * far * .8; pan.v = dir * 30; }
function settle() { for (const f of [...story, ...record]) f.snap(); one.snap(); fan.snap(); for (const o of [slab, kOpt, kTab]) { for (const k of ['x', 'y', 'z', 'rz', 'rx', 'ry', 's']) o[k].set(o[k].t); o.air = false; } slab.turn.set(slab.turn.t); for (const k of ['th', 'x', 'y', 'z']) cam[k].set(cam[k].t); }
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = ids.indexOf(a.hash.slice(1)); if (i < 0) return; e.preventDefault(); go(i); history.replaceState(null, '', a.hash); });
document.addEventListener('focusin', (e) => { const s = e.target.closest('section'); if (!s || !e.target.matches(':focus-visible')) return; const i = ids.indexOf(s.id); if (i !== at && !jump) go(i); });

// ---------- opening: they fall ----------
function intro(h0 = 11) { if (calm) return; ['antler', 'stage', 'tue', 'cape', 'now'].forEach((k, j) => { const f = F[k]; f.on = true; f.lastOn = false; f.x.set(P.now[k][0] + (rnd(j) - .5) * .5); f.y.set(P.now[k][1]); f.rz.set(P.now[k][2]); f.s.set(P.now[k][3]); f.floor = P.now[k][4]; f.drop(h0 + j * 6.5 + (k === 'now' ? 6 : 0), (rnd(j + 2) - .5) * 4); f.onHit = (v) => { if (k === 'now' && v > 16) { cam.y.v += .9; for (const o of story) if (o !== f && o.on && !o.air) { o.hop(v * .2); o.ry.v += (rnd(v + j) - .5) * 2; } } }; }); }

// ---------- loop ----------
let last = 0, quiet = 0; const SUB = 1 / 240;
function busy() { let e = pan.e + wheel.e + cam.th.e + cam.x.e + cam.z.e + cam.y.e + Math.abs(raw - st) * 50; for (const f of story) if (f.on) e = Math.max(e, f.e); for (const f of record) if (f.on) e = Math.max(e, f.e); if (slab.on) e = Math.max(e, slab.e, kOpt.e, kTab.e); if (fan.mesh.visible) e = Math.max(e, fan.e); if (one.mesh.visible) e = Math.max(e, one.e); if (tower.mesh.visible) e = Math.max(e, tower.lx.e, tower.k.e); if (band.live > .002) e = 1; return e; }
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.034, (now - last) / 1000); last = now; if (document.hidden) return;
  raw = toSt(clamp(scrollY, 0, root.scrollHeight - innerHeight)); if (calm) { const i = Math.round(offs.findIndex((o, k) => scrollY < o + view.h / 2)); const k = i < 0 ? 7 : i; const ns = tops[k] + HOLD[k]; const fade = clamp(1.6 - Math.abs(scrollY - offs[k]) / (view.h * .28)); renderer.domElement.style.opacity = fade; if (ns !== st) { st = raw = ns; direct(1); settle(); direct(1); settle(); wake.on = true; } raw = st; }
  else st += (raw - st) * (1 - Math.exp(-dt * 15));
  const e = busy() + (slips.step(dt) > 0 && slips.mesh.visible ? 1 : 0); if (e < .012 && !wake.on && now - ptr.moved > 400 && !jump && !tug.on) { if (quiet++ > 4) return; } else quiet = 0; wake.on = false;
  if (slips.mesh.visible && now - ptr.moved < 60 && ptr.on && !calm) { const p = onTable(ptr.x, ptr.y); slips.wind(p.x, p.y, ptr.v * 6); }
  jumpStep(dt); cam.pan = pan.x; root.style.setProperty('--pan', (-pan.x * view.ppu).toFixed(1) + 'px');
  mark(); placeCamera(); direct(dt);
  if (calm) settle(); else { const n = Math.max(1, Math.round(dt / SUB)), d = dt / n; for (let k = 0; k < n; k++) { for (const f of story) if (f.on) f.step(d); for (const f of record) if (f.on) f.step(d); if (slab.on) { slab.step(d); kOpt.step(d); kTab.step(d); } if (fan.mesh.visible) fan.step(d); one.step(d); tower.lx.step(d); tower.k.step(d); band.step(d); for (const c of ['th', 'x', 'y', 'z']) cam[c].step(d); wheel.step(d); } }
  if (calm) wheel.set(wheel.t); placeCamera(); for (const f of story) f.apply(); for (const f of record) f.apply(); if (F.now.g.visible) band.apply(); slab.apply(); kOpt.apply(); kTab.apply(); if (fan.mesh.visible) fan.apply(); if (tower.mesh.visible) tower.apply(); one.apply(); if (one.mesh.visible) shadows.of(one.mesh.matrixWorld, 1.25, 1.6, .03, 0, 1); world.updateMatrixWorld();
  menu(); Decal.updateAll(); render();
}
layout(); st = raw = toSt(scrollY); if (location.hash && ids.includes(location.hash.slice(1))) { scrollTo(0, toY(ids.indexOf(location.hash.slice(1)))); st = raw = toSt(scrollY); }
placeCamera(); direct(.001); settle(); if (st < .3) intro(); $('#nav').classList.add('on');
let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { const w = view.w, h = view.h; resize(); if (w === view.w && h === view.h) return; layout(); turned = -1; wake.on = true; }, 120); });
requestAnimationFrame((n) => { last = n; frame(n); });
window.__t = { F, R, prints, cam, view, get st() { return st; } };
