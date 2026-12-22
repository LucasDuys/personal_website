import { T, S, view, resize, camera, cam, placeCamera, onTable, render, renderer, scene, Decal, photo, drawn, wake, clamp, ss, mix, rnd, shadows } from './gl.js';
import { Folder, Card, Band, Slips, Fan, Tower, Key, Slab, rowsTexture } from './things.js';
import { recall } from './recall.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = 'Onest, sans-serif', root = document.documentElement;
resize();
await Promise.all([document.fonts.load('600 40px Onest'), document.fonts.ready]);

// ---------- cards painted here ----------
const lines = (tone, n = 7, head = true) => drawn(624, 404, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); if (head) { g.fillStyle = tone; g.fillRect(34, 32, 190, 20); } g.fillStyle = '#dcdcd8'; for (let i = 0; i < n; i++) g.fillRect(34, 84 + i * 40, (w - 68) * (.55 + .45 * rnd(i + n)), 13); });
const bars = drawn(624, 404, (g, w, h) => { g.fillStyle = '#f4efe9'; g.fillRect(0, 0, w, h); g.fillStyle = '#17100c'; for (let i = 0; i < 6; i++) { let x = 34; for (let k = 0; x < w - 90; k++) { const l = 50 + 150 * rnd(i * 7 + k); g.fillRect(x, 34 + i * 60, Math.min(l, w - 34 - x), 34); x += l + 16; } } });
const flat = (c) => drawn(8, 8, (g) => { g.fillStyle = c; g.fillRect(0, 0, 8, 8); });
const big = (bg, fg, text, size, sub) => drawn(1248, 808, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `560 ${size}px ${FONT}`; g.letterSpacing = -.045 * size + 'px'; g.textBaseline = 'alphabetic'; const L = text.split('\n'); L.forEach((s, i) => g.fillText(s, 56, 40 + size * (.8 + i * .98))); });
const print = (name, o = {}) => ({ map: photo(name), border: .1, gloss: .5, r: .035, paperBack: '#efeeea', ...o });
const shot = (name, o = {}) => ({ map: photo(name), r: .09, gloss: .12, ...o });


const F = {
  antler: new Folder({ back: '#1F3D2B', pocket: '#F4C3C2', glow: .74, cards: [{ map: flat('#2f5a40') }, { map: lines('#1F3D2B', 7) }, { map: lines('#1F3D2B', 6) }] }),
  tue: new Folder({ back: '#B3123A', pocket: '#FBE8B5', glow: .78, cards: [{ map: lines('#B3123A', 7) }, { map: big('#B3123A', '#FBE8B5', '2', 640) }, shot('award')] }),
  cape: new Folder({ back: '#2340B0', pocket: '#F5A623', glow: .6, cards: [{ map: lines('#2340B0', 8) }, { map: flat('#5f7be0') }, { map: lines('#2340B0', 7) }] }),
  stage: new Folder({ back: '#4E5426', pocket: '#CFC0F0', glow: .8, cards: [print('talk'), print('back', { back: photo('portrait'), paperBack: '#ffffff', focus: [.5, .42] })] }),
  now: new Folder({ back: '#3A241C', pocket: '#3A241C', shut: true, cards: [{ map: bars, paper: '#f4efe9' }] }),
};
const R = {
  cape: new Folder({ back: '#2340B0', pocket: '#F5A623', glow: .62, cards: [{ map: big('#2340B0', '#F5A623', '500x', 420) }, shot('cape')] }),
  stack: new Folder({ back: '#B3123A', pocket: '#FBE8B5', glow: .8, cards: [shot('stacklink-3', { zoom: 1.13, focus: [.585, .47] }), shot('stacklink-2', { zoom: 1.13, focus: [.585, .47] }), shot('award'), shot('stacklink-4', { zoom: 1.13, focus: [.585, .47] }), shot('stacklink-1')] }),
  hack: new Folder({ back: '#4E5426', pocket: '#CFC0F0', glow: .8, cards: [shot('ai-house', { focus: [.4, .4], zoom: 1.1 }), shot('pitchr')] }),
  uni: new Folder({ back: '#1F3D2B', pocket: '#F4C3C2', glow: .78, cards: [{ map: big('#1F3D2B', '#F4C3C2', '2024', 400) }, { map: big('#e79c9b', '#1F3D2B', 'Computer Science\nand Engineering', 128) }] }),
};
const story = Object.values(F), record = Object.values(R), RK = Object.keys(R), prints = F.stage.cards;
const band = new Band(F.now, '#BFD9EE'), slips = new Slips(10000, '#1F3D2B'), fan = new Fan(70, '#B3123A', '#FBE8B5'); fan.paint(FONT);
const tower = new Tower(500); tower.u.uT.value = rowsTexture(FONT);
const world = new T.Group(); scene.add(world); const one = new Card({ w: 2.5, h: 3.2, r: .03, map: tower.u.uT.value }, world); one.mesh.layers.disable(1);
const SW = view.phone ? 5.7 : 8.1, SH = view.phone ? 4.7 : 5.0; // the little screen is taller on a phone
const kOpt = new Key(2.7, 2.2, '#F5A623', '#3A241C'), kTab = new Key(3.2, 2.2, '#2340B0', '#1a2350'), slab = new Slab(SW, SH, '#3A241C', '#17171a', '#17171a');
prints.forEach((c) => { c.hit = new T.Object3D(); F.stage.g.add(c.hit); }); const dougAt = new T.Object3D(); scene.add(dougAt);

// ---------- HTML that lies on the objects ----------
const dShut = new Decal($('.shut'), F.now.g, { z: .3, w: 3.7, h: 2.9, y: .15, k: 1.7 }), dFold = Object.fromEntries($$('.fold').map((el) => [el.dataset.r, new Decal(el, R[el.dataset.r].pocket, { z: .072, w: 3.6, h: Folder.PH, k: 1.04 })]));
const dPrint = $$('#stage .print').map((el, i) => new Decal(el, prints[i].hit, { z: .02, w: 3.12, h: 2.02, k: 2 })), dMe = new Decal($('[data-p=me]'), prints[1].hit, { z: .02, w: 3.12, h: 2.02, k: 2 });
new Decal($('#side-a'), slab.g, { z: .22, w: SW - .3, h: SH - .3 }); new Decal($('#side-b'), slab.g, { z: -.22, w: SW - .3, h: SH - .3, flip: true });
new Decal($('#key-option'), kOpt.cap, { z: .86, w: 2.3, h: 1.8 }); new Decal($('#key-tab'), kTab.cap, { z: .86, w: 2.8, h: 1.8 }); const dDoug = new Decal($('.doug'), dougAt, { w: 1.9, h: 1.9 }), dBig = new Decal($('.big'), world, { w: 3.12, h: 2.02, k: 2.7 });

// ---------- nine steps: each rests; crossing a border hands over to the next ----------
const secs = $$('section'), ids = secs.map((s) => s.id), ink = secs.map((s) => $('.ink', s)), [NOW, ANT, TUE, CAPE, STAGE, REC, TAB, WORK, END] = secs.keys(), MENU = [0, 0, 0, 0, 0, 1, 1, 2, 3], menu = $$('#nav li');
let offs = [], cur = -1, dir = 1, clock = 0, pull = 0; const tin = secs.map(() => -1e9), tout = secs.map(() => -1e9);
const measure = () => { offs = secs.map((s) => s.offsetTop); }, home = (i) => Math.min(offs[i], root.scrollHeight - innerHeight);
const since = (i) => clock - tin[i], gone = (i) => clock - tout[i], act = (i, d = 0) => cur === i && since(i) > d, live = (i, d = .9) => cur === i || gone(i) < d;
function where() {
  const y = clamp(scrollY, 0, root.scrollHeight - innerHeight), v = offs[1]; let i = 0; while (i < secs.length - 1 && y > home(i + 1) - v * .5) i++;
  const p = (y - home(i)) / v; pull = calm ? 0 : Math.sign(p) * Math.max(0, Math.abs(p) - .28) ** 2 * 7; // close to a border the thing on stage starts to give
  if (i === cur) return; if (cur >= 0) { tout[cur] = clock; dir = i > cur ? 1 : -1; } const was = cur; cur = i; tin[i] = clock; shut(true);
  ink.forEach((e, k) => { e.classList.toggle('still', (k === REC || k === TAB) && (was === REC || was === TAB) && (i === REC || i === TAB)); e.classList.toggle('cur', k === i); e.classList.toggle('past', k < i); });
  menu.forEach((li, k) => { const a = li.firstElementChild; k === MENU[i] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); wheel.t = MENU[i]; onStep(i, was);
}
const wheel = new S(0, 120, 17); let turned = -9; function turnMenu() { if (Math.abs(wheel.x - turned) < .0008) return; turned = wheel.x; menu.forEach((li, k) => { li.style.transform = `rotate(${((k - turned) * 6).toFixed(3)}deg)`; }); }
const goTo = (i) => scrollTo({ top: home(i), behavior: 'instant' });
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = ids.indexOf(a.hash.slice(1)); if (i < 0) return; e.preventDefault(); shut(); goTo(i); history.replaceState(null, '', a.hash); });
document.addEventListener('focusin', (e) => { const s = e.target.closest('section'); if (!s || !e.target.matches(':focus-visible')) return; const i = ids.indexOf(s.id); if (i !== cur && !(i === REC && cur === TAB)) goTo(i); });

// ---------- pointer ----------
const ptr = { x: innerWidth * .7, y: innerHeight * .4, on: false, moved: 0, v: 0 };
addEventListener('pointermove', (e) => { const n = performance.now(), d = Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y); ptr.v = d / Math.max(1, n - ptr.moved); ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = e.pointerType !== 'touch' || e.pressure > 0; ptr.moved = n; }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.on = false; ptr.moved = performance.now(); });

// ---------- the shut folder: pull it, it fights back ----------
const tug = { on: false, x0: 0, y0: 0, dx: 0, dy: 0, force: 0, hit: 0 };
{ const el = $('.shut'), f = F.now;
  const start = (x, y) => { const p = onTable(x, y, 1); tug.on = true; tug.x0 = p.x; tug.y0 = p.y; tug.dx = tug.dy = 0; el.classList.add('pull'); const ly = clamp((p.y - f.y.x) / f.s.x / Folder.H + .5, .15, .85); band.grab = Math.round(ly * (band.N - 1)); f.open.k = 170; f.open.c = 16; };
  const move = (x, y) => { if (!tug.on) return; const p = onTable(x, y, 1); tug.dx = p.x - tug.x0; tug.dy = p.y - tug.y0; };
  const end = () => { if (!tug.on) return; tug.on = false; el.classList.remove('pull'); band.grab = -1; const n = tug.hit = tug.force; tug.force = 0; f.open.k = 900; f.open.c = 12; f.x.v -= tug.dx * 5 * n; f.y.v -= tug.dy * 5 * n; f.rz.v -= tug.dx * n * .9; };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); start(e.clientX, e.clientY); });
  el.addEventListener('pointermove', (e) => move(e.clientX, e.clientY)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, end);
  el.addEventListener('pointerenter', () => { if (!tug.on) { band.vx[9] += 260; band.live = 1; } });
  el.addEventListener('click', (e) => { if (e.detail) return; const r = el.getBoundingClientRect(), x = r.right - r.width * .2, y = r.top + r.height * .3; start(x, y); let k = 0; const go = () => { k += .05; move(x + r.width * .4 * k, y - r.height * .2 * k); k < 1 ? requestAnimationFrame(go) : end(); }; go(); });
  f.onSlam = () => { const p = tug.hit; if (!p) return; tug.hit = 0; f.hop(3 + 12 * p); f.rx.v += p * 3; cam.y.v += p * 2; story.forEach((o) => { if (o === f || !o.on) return; const d = Math.hypot(o.x.x - f.x.x, o.y.x - f.y.x); setTimeout(() => { o.hop((16 * p) / (1 + d * .12)); o.rz.v += (o.x.x > f.x.x ? -1 : 1) * p * 1.6; o.ry.v += p * 2; }, d * 14); }); };
}
function tugStep() { const f = F.now; if (!tug.on) return; const d = Math.hypot(tug.dx, tug.dy), n = tug.force = 1 - Math.exp(-d / 2.4), ux = tug.dx / (d || 1), uy = tug.dy / (d || 1), shake = n > .55 ? Math.sin(performance.now() * .09) * .05 * (n - .55) : 0;
  band.gx = ux * 1.5 * n; band.gy = uy * 1.5 * n; f.open.t = .02 + .5 * n * n + shake; f.x.t += ux * n * .5; f.y.t += uy * n * .42; f.rz.t += (ux * .1 - uy * .02) * n + shake; f.peek.t = n * n * 2.4; f.rx.t = -uy * .05 * n; f.ry.t = ux * .07 * n; }

// ---------- prints: pick up, turn, flick ----------
const V = new T.Vector3(), IM = new T.Matrix4(), local = (f, x, y, z) => V.set(x, y, z).applyMatrix4(IM.copy(f.g.matrixWorld).invert());
let topZ = 4; function lift(c) { c.recvW = .4 + (++topZ % 8) * .035; c.rest = (c.recvW + .02 - F.stage.z.x) / F.stage.s.x; c.z.t = c.rest; }
$$('.print').forEach((el) => { const c = prints[el.dataset.p === 'me' ? 1 : +el.dataset.p], f = F.stage; let g = null;
  el.addEventListener('pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); const p = onTable(e.clientX, e.clientY, .1), l = local(f, p.x, p.y, .1); g = { ox: l.x - c.x.x, oy: l.y - c.y.x, x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; });
  el.addEventListener('pointermove', (e) => { if (!g) return; g.far = Math.max(g.far, Math.hypot(e.clientX - g.x, e.clientY - g.y)); if (g.far < 7) return; if (!c.held) { c.held = c.free = true; c.fall = false; el.classList.add('held'); lift(c); for (const k of ['x', 'y']) { c[k].k = 420; c[k].c = 30; } }
    const p = onTable(e.clientX, e.clientY, 1.3), l = local(f, p.x, p.y, 1.3); c.x.t = l.x - g.ox; c.y.t = l.y - g.oy; });
  const up = (e) => { if (!g) return; const q = g; g = null; if (!c.held) { if (e.type === 'pointerup' && performance.now() - q.t < 450) { lift(c); const r = el.getBoundingClientRect(); c.toss(17, 1, 1, e.clientX < r.left + r.width / 2 ? -1 : 1); } return; }
    c.held = false; el.classList.remove('held'); for (const k of ['x', 'y']) { c[k].k = 130; c[k].c = 17; } const v = Math.hypot(c.x.v, c.y.v); c.z.t = c.rest; c.fall = true; c.rz.v += clamp((q.ox * c.y.v - q.oy * c.x.v) * .12, -2, 2); if (v > 9) { const side = Math.abs(c.x.v) > Math.abs(c.y.v); c.toss(Math.min(24, 9 + v * .35), v > 34 ? 2 : 1, side ? 1 : 0, side ? Math.sign(c.x.v) : -Math.sign(c.y.v)); } };
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, up); el.addEventListener('click', (e) => { if (!e.detail) { lift(c); c.toss(17, 1, 1, 1); } }); });
function loose(c, w) { // a print that is out: at its place, in the hand, or sliding free inside the stage area
  if (!c.free) { F.stage.send(c, { ...w, z: c.recvW + .02 }); c.rest = c.z.t; } c.recv = c.recvW - .02;
  if (c.held) { c.z.t = c.rest + 1.1 / c.s.x; c.rz.v += clamp(-c.x.v * .0016, -.2, .2); c.rx.t = clamp(-c.y.v * .02, -.5, .5); c.ry.t = clamp(c.x.v * .02, -.5, .5); return; } if (!c.free) return; c.rx.t = c.ry.t = 0;
  const e = c.mesh.matrixWorld.elements, ph = view.phone, x0 = ph ? -view.W / 2 : X(-3), x1 = ph ? view.W / 2 : X(3), y0 = Y(-3.4), y1 = Y(3.4); if ((e[12] > x1 && c.x.v > 0) || (e[12] < x0 && c.x.v < 0)) c.x.v *= -.5; if ((e[13] > y1 && c.y.v > 0) || (e[13] < y0 && c.y.v < 0)) c.y.v *= -.5;
}

// ---------- work: fan out on hover, open on click ----------
let open = null, card = 0, hot = null; const folds = $$('.fold'), arts = Object.fromEntries($$('article').map((a) => [a.dataset.r, a]));
function show(k, i) { if (open) shut(); open = k; folds.forEach((b) => b.setAttribute('aria-expanded', b.dataset.r === k)); arts[k].classList.add('cur'); arts[k].inert = false; ink[WORK].classList.remove('cur'); ink[WORK].classList.add('past'); turn(i ?? R[k].cards.length - 1); }
function turn(i) { const n = R[open].cards.length; card = (i + n) % n; $$('div', arts[open]).forEach((d) => d.classList.toggle('on', +d.dataset.c === card)); R[open].cards.forEach((c, j) => { const was = c.out; c.out = j === card; if (c.out && !was) { c.z.v += 9; c.rz.v += j % 2 ? 1.6 : -1.6; } }); wake.on = true; }
function shut(moving) { if (!open) return; R[open].cards.forEach((c) => { c.out = false; }); arts[open].classList.remove('cur'); arts[open].inert = true; folds.forEach((b) => b.setAttribute('aria-expanded', false)); open = null; if (!moving) { ink[WORK].classList.add('cur'); ink[WORK].classList.remove('past'); } wake.on = true; }
folds.forEach((b) => { const k = b.dataset.r, f = R[k], which = (e) => { const n = f.cards.length, w = onTable(e.clientX, e.clientY, .3); f.hover = clamp(Math.floor(((w.x - f.x.x) / (f.s.x * 3.4) + .5) * n), 0, n - 1); };
  b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hot = k; which(e); } }); b.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') which(e); }); b.addEventListener('pointerleave', () => { if (hot === k) hot = null; f.hover = -1; });
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { hot = k; f.hover = f.cards.length - 1; } }); b.addEventListener('blur', () => { if (hot === k) hot = null; f.hover = -1; });
  b.addEventListener('click', (e) => { if (open === k) shut(); else show(k, f.hover >= 0 && e.detail ? f.hover : undefined); }); });
$('.big').addEventListener('click', () => { if (open) R[open].cards.length > 1 ? turn(card + 1) : shut(); });
addEventListener('keydown', (e) => { if (!open) return; if (e.key === 'Escape') { const b = folds.find((x) => x.dataset.r === open); shut(); b.focus({ preventScroll: true }); } if (e.key === 'ArrowRight') turn(card + 1); if (e.key === 'ArrowLeft') turn(card - 1); });

// ---------- recall ----------
const rc = recall({ tapOption: () => { kOpt.tap(); slab.rx.v += .5; slab.ry.v += .35; }, tapTab: () => { kTab.tap(); slab.rx.v += .4; slab.ry.v += .3; }, reduced: calm });
for (const [id, k] of [['#key-option', kOpt], ['#key-tab', kTab]]) { const el = $(id); el.addEventListener('pointerdown', () => k.press(1)); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(n, () => k.press(0)); }

// ---------- the stage: one box right of the words (below them on a phone). Positions are in stage units, +-4.3 wide, +-4.6 high ----------
const B = { x: 0, y: 0, u: 1 }, X = (x) => B.x + x * B.u, Y = (y) => B.y + y * B.u, FAR = 10.5;
const PILE = { antler: [-1.95, .85, .26, 1.14, 0], tue: [-.85, 2.0, .1, 1.18, .3], cape: [.85, 1.95, -.08, 1.18, .6], stage: [2.0, .8, -.25, 1.14, .3], now: [.05, -1.45, -.035, 1.46, 1.0] };
const FAN = { x: -.75, y: -.75, r: 3.1, s: .98, a0: 97, a1: -97 }, TOWER = view.phone ? [2.85, 1.2] : [-.7, 1.2], PAGE = view.phone ? [-2.4, .6] : [2.75, .5], PRINTS = [[1.05, 2.2, .06, 1.72], [-.25, -.95, -.045, 2.32]], ORDER = ['cape', 'tue', 'stage', 'antler', 'now'], SEAT = [[-2.08, .95], [2.08, .95], [-2.08, -3.1], [2.08, -3.1]];
function layout() {
  measure(); const ph = view.phone; Object.assign(B, ph ? { x: 0, y: -1.55, u: view.W / 9.1 } : { x: view.W * .156, y: .05, u: clamp(view.W / 17.78, .62, 1.06) * .95 }); for (const d of Decal.all) d.size();
  tower.u.uO.value.set(X(TOWER[0]), Y(TOWER[1]), 0); tower.u.uS.value.set(2.5 * B.u, 3.2 * B.u, .03 * (ph ? .8 : 1));
  const a = slips.rest.array, n = slips.n; for (let i = 0; i < n; i++) { const w = rnd(i * 1.37) * 6.283, r = Math.pow(rnd(i * 2.11 + 5), .56) * (1 + .035 * Math.sin(w * 3 + 1) + .03 * Math.sin(w * 5) + .16 * rnd(i + .7) ** 9), sq = 1 / Math.pow(Math.abs(Math.cos(w)) ** 3 + Math.abs(Math.sin(w)) ** 3, 1 / 3); a.set([X(.05 + r * sq * Math.cos(w) * 3.55), Y(.7 + r * sq * Math.sin(w) * 3.25), rnd(i * 3.3) * 6.283, i], i * 4); }
  [[-.62, 1.0, -.2], [.5, 1.28, .32]].forEach((q, j) => a.set([X(q[0]), Y(q[1]), q[2], 0], (n - 2 + j) * 4)); slips.rest.needsUpdate = true; slips.u.uSz.value.set(.088 * B.u, .055 * B.u); slips.u.uWind.value.forEach((q) => { q.w = .6 * B.u * B.u; }); wake.on = true;
}

// ---------- hand-over ----------
let deal = 0;
function onStep(i, was) { if (was < 0) return; wake.on = true;
  if (i === END) { if (!calm) ORDER.forEach((k, j) => { const f = F[k]; f.on = false; f.x.set(X((rnd(j) - .5) * 1.4)); f.y.set(Y(-1 + (rnd(j + 9) - .5) * .7)); f.rz.set((rnd(j * 2 + 1) - .5) * .7); f.s.set(1.5 * B.u); f.floor = j * .2 * 1.5 * B.u; f.hold = 5 + j * 2.2; }); }
  if (i === NOW) intro(7); if ((i === REC && was !== TAB) || (i === TAB && was !== REC)) { slab.turn.set(i === TAB ? -Math.PI : 0); slab.on = false; slab.due = !calm; } }
function intro(h0 = 10) { if (calm) return; ['antler', 'stage', 'tue', 'cape', 'now'].forEach((k, j) => { const f = F[k], [x, y, rz, s, fl] = PILE[k]; f.on = true; f.x.set(X(x + (rnd(j) - .5) * .5)); f.y.set(Y(y)); f.rz.set(rz); f.s.set(s * B.u); f.floor = fl * B.u; f.drop(h0 + j * 5.5 + (k === 'now' ? 5 : 0), (rnd(j + 2) - .5) * 4); f.open.set(.09); f.peek.set(0);
  f.onHit = (v) => { if (k === 'now' && v > 16 && cur === NOW) { cam.y.v += .8; for (const o of story) if (o !== f && o.on && !o.air) { o.hop(v * .22); o.ry.v += (rnd(v + o.floor) - .5) * 2; } } }; }); }
function lean(f, amt = 1) { if (!ptr.on || calm) { f.rx.t = f.ry.t = 0; return; } const p = onTable(ptr.x, ptr.y, .3), dx = p.x - f.x.x, dy = p.y - f.y.x, k = amt / (1 + (dx * dx + dy * dy) * .012); f.ry.t = clamp(dx * .036, -.16, .16) * k; f.rx.t = clamp(-dy * .042, -.15, .15) * k; }
/** folder f belongs to step i: comes from the front edge, rests, is shoved away over the back. true while its cards may be out */
function seat(f, i, x, y, s, rz, o = .42, stay = .24) {
  const here = act(i, .26), out = cur !== i && gone(i) > stay; const ty = here || (cur !== i && !out) ? Y(y) + pull * .5 : (cur > i ? 1 : cur < i ? -1 : dir > 0 ? -1 : 1) * FAR + B.y;
  if (!f.on || f.owner !== i) { f.owner = i; f.on = true; f.air = false; if (i !== ANT) f.cards.forEach((c) => { c.mesh.visible = true; }); f.x.set(X(x)); f.y.set(ty); f.rz.set(rz + .3); f.s.set(s * B.u); f.floor = 0; f.z.set(0); f.fan.set(0); f.peek.set(0); }
  const busy = act(i, .58) || (cur !== i && gone(i) < .16); f.pose({ x: X(x), y: ty, rz: here || (cur !== i && !out) ? rz : rz + (ty > 0 ? .25 : -.25), s: s * B.u, floor: 0, open: busy ? o : .09, peek: 0, fan: 0 }); f.rx.t = f.ry.t = 0; f.on = cur === i || gone(i) < 1.1; return busy;
}
function direct(dt) {
  const u = B.u; let th = .42, cz = 0; const free = (i) => live(i, 1.1) && (cur === i || cur !== NOW && cur !== END); const step = calm ? 1e3 : dt;
  // opening pile
  if (cur === NOW || gone(NOW) < 1) { for (const k in PILE) { const f = F[k], own = { antler: ANT, tue: TUE, cape: CAPE, stage: STAGE }[k], [x, y, rz, s, fl] = PILE[k]; if (cur !== NOW && own === cur) continue; if (cur === NOW) { if (!f.on) { f.x.set(X(x)); f.y.set(Y(y)); f.rz.set(rz); f.s.set(s * u); } f.on = true; f.owner = -1; f.pose({ x: X(x), y: Y(y) + pull * .4, rz, s: s * u, floor: fl * u, open: k === 'now' ? 0 : .09, peek: 0, fan: 0 }); lean(f, k === 'now' ? .7 : 1.1); } else if (gone(NOW) < .95) { const j = { stage: 0, cape: .05, tue: .1, antler: .12, now: .02 }[k]; if (gone(NOW) > j) f.pose({ x: X(x * 1.6), y: FAR + 2, rz: rz * 2.2 }); f.rx.t = f.ry.t = 0; } else f.on = false; } tugStep(); if (cur !== NOW && tug.on) $('.shut').dispatchEvent(new Event('pointercancel')); }
  else if (cur !== END) { F.now.on = false; } dShut.show = cur === NOW;
  // Antler: 10,000 slips
  if (free(ANT)) { const f = F.antler; if (f.on && f.owner === -1) f.owner = ANT; const b = seat(f, ANT, 0, -4.15, 1.3, 0, .6, .34); f.cards.forEach((c) => { c.mesh.visible = !b; }); const go = b ? 1 : 0; slips.b = calm ? go : clamp(slips.b + clamp(go - slips.b, -4.6 * step, .92 * step)); slips.u.uM.value.set(f.x.x, f.y.x + .5 * f.s.x, .5 * f.s.x); } else { slips.b = 0; if (cur === NOW || cur === END) F.antler.cards.forEach((c) => { c.mesh.visible = true; }); }
  slips.mesh.visible = slips.b > .001; slips.u.uB.value = slips.b; slips.u.uTwo.value = 2.5;
  // TU/e: 70 cards
  if (free(TUE)) { const f = F.tue; if (f.owner === -1) f.owner = TUE; const b = seat(f, TUE, FAN.x, FAN.y, .84, -.03, .42), want = b ? 70 : 0; deal = calm ? want : clamp(want, deal - 420 * dt, deal + 88 * dt); const A = FAN, r0 = A.r * u, cs = A.s * u, c = Math.cos(f.rz.x), sn = Math.sin(f.rz.x), hx = f.x.x - sn * .25 * f.s.x, hy = f.y.x + c * .25 * f.s.x, w = ptr.on && !calm ? onTable(ptr.x, ptr.y, .4) : null, wr = w ? Math.hypot(w.x - X(A.x), w.y - Y(A.y)) / r0 : 9, wa = w && wr > .6 && wr < 1.75 ? Math.atan2(w.y - Y(A.y), w.x - X(A.x)) : null;
    fan.mesh.visible = deal > 0 || fan.b.some((o) => Math.abs(o.y.x - hy) > .3); for (const o of fan.b) { const n = o.i, his = n === 1 ? 1 : 0, order = his ? 69 : n === 0 ? 68 : 69 - n, out = deal > order, a = (A.a0 + (A.a1 - A.a0) * n / 69) * Math.PI / 180;
      if (out) { let r = r0, l = 0; if (wa !== null && !his) { const d = (a - wa) / .16; l = Math.exp(-d * d); r += l * .5 * u; } if (his) r += .72 * u; o.x.t = X(A.x) + r * Math.cos(a) + his * .55 * u; o.y.t = Y(A.y) + r * Math.sin(a) + pull * .4; o.rz.t = a - Math.PI / 2 - his * .1; o.z.t = .05 + (69 - n) * .0125 * u + l * .2 + his * .75 * u; o.s.t = cs * (1 + his * .34); o.rx.t = his && w ? clamp((o.y.x - w.y) * .05, -.25, .25) : l * -.12; o.ry.t = his && w ? clamp((w.x - o.x.x) * .05, -.25, .25) : 0; o.sh = his ? 1 : .5; o.recv = his ? .85 * cs : o.z.x - .022; if (!o.was) { o.z.v = 6 + 5 * rnd(n); for (const k of ['x', 'y', 'rz']) { o[k].k = 105 + 20 * rnd(n); o[k].c = 15.5; } } }
      else { o.x.t = hx; o.y.t = hy; o.rz.t = f.rz.x; o.z.t = .1 + n * .001; o.s.t = cs * .9; o.rx.t = o.ry.t = 0; o.sh = 0; o.recv = 0; if (!b) for (const k of ['x', 'y', 'rz']) { o[k].k = 420; o[k].c = 34; } if (!deal && !b) for (const k of ['x', 'y']) if (Math.abs(o[k].x - o[k].t) < .8 || cur === TUE) o[k].set(o[k].t); } o.was = out; } }
  else { deal = 0; fan.mesh.visible = false; }
  // Cape: 1 sheet, 500 sheets
  if (free(CAPE)) { const f = F.cape; if (f.owner === -1) f.owner = CAPE; const b = seat(f, CAPE, TOWER[0] - (view.phone ? .55 : 0), -2.7, .96, .03, .4), up = act(CAPE, .8), on = act(CAPE, 1); if (up) { th = 1.29; cz = view.phone ? 3.35 : 3.9; } const want = on ? 1 : 0; tower.G = calm ? want : tower.G + clamp(want - tower.G, -3.6 * dt, .62 * dt); tower.mesh.visible = tower.G > .0005;
    if (ptr.on && !calm) { tower.lx.t = clamp((ptr.x - scrX(X(TOWER[0]))) / view.w, -.5, .5) * .9; tower.k.t = Math.abs(ptr.x - scrX(X(TOWER[0]))) < view.ppu * 2 * u && up ? 1 : 0; tower.py = (view.h - ptr.y) / view.ppu - 5 + cz; } else tower.k.t = 0;
    const o = one; o.mesh.visible = f.on && (b || tower.G > 0); if (o.was !== b) { o.was = b; if (b) { o.z.x = .6; o.z.v = 7; } } if (b) { const l = act(CAPE, .86); o.x.t = X(l ? PAGE[0] : TOWER[0]); o.y.t = Y(l ? PAGE[1] : TOWER[1]); o.rz.t = l ? -.04 : 0; o.z.t = .02; o.s.t = u; } else { o.x.t = f.x.x; o.y.t = f.y.x + .2; o.z.t = .1; o.rz.t = f.rz.x + 1.571; o.s.t = .8 * u; if (cur === CAPE) for (const k of ['x', 'y', 'rz', 's']) o[k].set(o[k].t); } }
  else { tower.G = 0; tower.mesh.visible = one.mesh.visible = false; }
  // the two photos
  if (free(STAGE)) { const f = F.stage; if (f.owner === -1) f.owner = STAGE; seat(f, STAGE, -2.1, -3.7, 1.02, .08, since(STAGE) > 1.7 && cur === STAGE ? .09 : .42); prints.forEach((c, j) => { const out = act(STAGE, .6 + j * .32) || (cur !== STAGE && gone(STAGE) < .04 && c.out); if (out !== c.out) { c.out = out; c.free = c.held = false; if (out) { c.recvW = (j + 1) * .035; if (!calm) { c.fall = true; c.z.v = 15; c.rz.x -= 1; c.rz.v = 5; c.ry.v = 6; } } else { c.fall = false; if (c.shown) calm ? (c.shown = false, c.base = 0) : c.toss(11, 1); } } if (c.out) { const [x, y, rz, s] = PRINTS[j]; loose(c, { x: X(x), y: Y(y) + pull * .4, rz, s: s * u }); } }); }
  dPrint.forEach((d, j) => { d.show = cur === STAGE && prints[j].out; });
  // Recall
  { const on = cur === REC || cur === TAB, was = Math.min(gone(REC), gone(TAB)), b = cur === TAB || (!on && gone(TAB) < gone(REC)), away = on ? 0 : (cur > TAB ? 1 : -1) * FAR * 1.1, ph = view.phone; const ky = ph ? -3.75 : -3.05, sy = ph ? 1.35 : 1.2; const wait = slab.due && on; if (wait && since(cur) > .3) { slab.due = false; slab.x.set(X(0)); slab.y.set(Y(sy)); slab.drop(5.5); const k = b ? kTab : kOpt; k.x.set(X(2.3)); k.y.set(Y(-3)); k.drop(9); } slab.on = !slab.due && (on || was < .8); kOpt.on = slab.on && (!b || gone(REC) < .5); kTab.on = slab.on && (b || gone(TAB) < .5);
     slab.x.t = X(0); slab.y.t = Y(sy) + away + pull * .3; slab.s.t = ph ? .76 * view.W / 4.62 : u; slab.rz.t = .012; slab.turn.t = b ? -Math.PI : 0; kOpt.x.t = X(2.45) + (b && on ? 9 : 0); kTab.x.t = X(2.2) + (!b && on ? 9 : 0); for (const k of [kOpt, kTab]) { k.y.t = Y(ky) + away * 1.2; k.s.t = ph ? .62 : u; k.rz.t = -.045; if (!k.on) k.x.set(k.x.t); }
    if (on && ptr.on && !calm) { const p = onTable(ptr.x, ptr.y); slab.ry.t = clamp((p.x - slab.x.x) * .006, -.05, .05); slab.rx.t = clamp(-(p.y - slab.y.x) * .008, -.04, .04); for (const k of [kOpt, kTab]) { k.ry.t = clamp((p.x - k.x.x) * .02, -.1, .1); k.rx.t = clamp(-(p.y - k.y.x) * .02, -.1, .1); } } else for (const k of [slab, kOpt, kTab]) k.rx.t = k.ry.t = 0;
    dDoug.show = slab.on; if (slab.on) { const s = ph ? .62 : 1.05 * u; dougAt.position.set(X(-3.05), Y(ky + .1) + (slab.y.x - Y(sy)), .02 + slab.z.x * .5); dougAt.scale.setScalar(s); dougAt.rotation.z = .05 + slab.rx.v * .06; dougAt.updateMatrixWorld(); rc.look(clamp((ptr.x - scrX(dougAt.position.x)) / (view.w * .3), -1, 1)); }
    rc.side(on ? (b ? 'b' : 'a') : ''); }
  // work
  RK.forEach((k, j) => { const f = R[k], me = open === k, away = open && !me, here = act(WORK, .1 + j * .06), [x, y] = me ? [0, -3.75] : SEAT[j], side = (cur > WORK || (cur === WORK && dir < 0) ? 1 : -1) * (FAR + 3); f.on = live(WORK, .8); dFold[k].show = cur === WORK && !away; if (!f.on) { f.was = false; return; } if (!f.was) { f.was = true; f.x.set(X(x)); f.y.set(B.y + side); f.rz.set(.2); f.s.set(1.04 * u); f.z.set(0); } const hv = hot === k && !open;
    f.pose({ x: X(x), y: here ? (away ? Y(y) - 13 * u * (y > 0 ? -1 : 1) : Y(y) + pull * .4) : cur === WORK ? B.y + side : B.y + side, s: (me ? .96 : 1.04) * u, rz: (rnd(j + 4) - .5) * .05, floor: 0, fan: hv ? 1 : me ? .35 : 0, peek: 0, open: hv || me ? .26 : .1 }); if (open) f.rx.t = f.ry.t = 0; else lean(f, .8);
    if (me) { const c = f.cards[card], p = ptr.on && !calm ? onTable(ptr.x, ptr.y) : null; f.send(c, { x: X(0), y: Y(1.5), z: .1, s: 2.66 * u, rz: -.01, rx: p ? clamp((Y(1.5) - p.y) * .012, -.07, .07) : 0, ry: p ? clamp((p.x - X(0)) * .012, -.08, .08) : 0 }); c.recv = 0; } });
  dBig.show = !!open; if (open) { dBig.obj = R[open].cards[card].mesh; dBig.z = .02; }
  // contact: the folders come back squared up, his face on top
  if (live(END, .9)) { const s = 1.5 * u, on = cur === END, sq = act(END, .85) || calm; ORDER.forEach((k, j) => { const f = F[k], own = { antler: ANT, tue: TUE, cape: CAPE, stage: STAGE, now: NOW }[k]; if (!on && own === cur) return; f.on = on || gone(END) < .85; f.owner = -1; if (f.hold && on) { if (since(END) < .34) { f.on = false; return; } f.drop(f.hold); f.hold = 0; } f.pose({ x: X(sq ? 0 : (rnd(j) - .5) * 1.4), y: on ? Y(sq ? -1 : -1 + (rnd(j + 9) - .5) * .7) : -FAR - 2, rz: sq ? .03 : (rnd(j * 2 + 1) - .5) * .7, s, floor: j * .2 * s, open: .02, peek: 0, fan: 0 }); f.rx.t = f.ry.t = 0; f.cards.forEach((c) => { c.mesh.visible = j > 2 || k === 'stage'; }); });
    const c = prints[1], out = act(END, 1.05) || (calm && on); if (out !== c.out && (on || cur !== STAGE)) { c.out = out; c.free = c.held = false; if (out) { c.recvW = 5 * .2 * s + .1; if (calm) { c.shown = true; c.base = Math.PI; } else { c.fall = true; c.z.v = 16; if (!c.shown) c.toss(20, 1); } } else { c.shown = false; c.base = c.flip = c.spin = 0; } } if (c.out && on) loose(c, { x: X(.1), y: Y(.35), rz: -.05, s: 2.15 * u }); }
  dMe.show = cur === END && prints[1].out;
  for (const k in F) { const own = { antler: ANT, tue: TUE, cape: CAPE, stage: STAGE }[k]; if (own !== undefined && !free(own) && cur !== NOW && gone(NOW) > .95 && !live(END, .9)) F[k].on = false; }
  cam.th.t = th; cam.z.t = cz; cam.x.t = ptr.on && !calm && !view.phone ? (ptr.x / view.w - .5) * .16 : 0; cam.y.t = 0;
}
const scrX = (x) => view.w / 2 + (x - cam.x.x) * view.ppu;

// ---------- loop: draws only when something moves ----------
function settle() { for (const f of [...story, ...record]) f.snap(); one.snap(); fan.snap(); for (const o of [slab, kOpt, kTab]) { for (const k of ['x', 'y', 'z', 'rz', 'rx', 'ry', 's']) o[k].set(o[k].t); o.air = false; } slab.turn.set(slab.turn.t); for (const k in cam) cam[k].set(cam[k].t); wheel.set(wheel.t); }
let last = 0, quiet = 0;
function energy() { let e = wheel.e + cam.th.e + cam.x.e + cam.z.e + cam.y.e; for (const f of story) if (f.on) e = Math.max(e, f.e); for (const f of record) if (f.on) e = Math.max(e, f.e); if (slab.on) e = Math.max(e, slab.e, kOpt.on ? kOpt.e : 0, kTab.on ? kTab.e : 0); if (fan.mesh.visible) e = Math.max(e, fan.e); if (one.mesh.visible) e = Math.max(e, one.e); if (tower.mesh.visible) e = Math.max(e, tower.lx.e, tower.k.e); if (band.live > .002 && F.now.on) e = 1; return e; }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.034, (now - last) / 1000); last = now; clock += calm ? 0 : dt; const p0 = pull, c0 = cur; where(); if (Math.abs(p0 - pull) > 1e-4 || c0 !== cur) wake.on = true;
  const young = !calm && (since(cur) < 3.2 || tout.some((x) => clock - x < 1.3)); const e = energy() + (slips.step(dt) > 0 && slips.mesh.visible ? 1 : 0); if (!young && e < .012 && !wake.on && now - ptr.moved > 400 && !tug.on) { if (quiet++ > 4) return; } else quiet = 0; wake.on = false;
  if (slips.mesh.visible && now - ptr.moved < 60 && ptr.on && !calm) { const p = onTable(ptr.x, ptr.y); slips.wind(p.x, p.y, ptr.v * 6); }
  placeCamera();
  if (calm) { clock += 5; tin[cur] = clock - 4; for (let k = 0; k < 2; k++) { direct(1); settle(); placeCamera(); applyAll(); } }
  else { direct(dt); const n = Math.max(1, Math.round(dt * 240)), d = dt / n; for (let k = 0; k < n; k++) { for (const f of story) if (f.on) f.step(d); for (const f of record) if (f.on) f.step(d); if (slab.on) { slab.step(d); kOpt.step(d); kTab.step(d); } if (fan.mesh.visible) fan.step(d); if (one.mesh.visible) one.step(d); tower.lx.step(d); tower.k.step(d); if (F.now.on) band.step(d); for (const c in cam) cam[c].step(d); wheel.step(d); } placeCamera(); applyAll(); }
  turnMenu(); Decal.updateAll(); render();
}
function applyAll() { shadows.n = 0; for (const f of story) f.apply(); for (const f of record) f.apply(); if (F.now.g.visible) band.apply(); slab.apply(); kOpt.apply(); kTab.apply(); if (fan.mesh.visible) fan.apply(); if (tower.mesh.visible) tower.apply(); one.apply(); if (one.mesh.visible) shadows.of(one.mesh.matrixWorld, 1.25, 1.6, .03, 0, 1); world.updateMatrixWorld();
  if (dougAt.position.x && slab.on) { const s = dougAt.scale.x; shadows.add(dougAt.position.x - .02, dougAt.position.y + .02, .67 * s, .6 * s, .05, .34 * s, 0, .12 + slab.z.x * .5, 0, 0, .9, [.12, .2, .28]); } }
layout(); if (location.hash) { const i = ids.indexOf(location.hash.slice(1)); if (i >= 0) goTo(i); }
where(); placeCamera(); direct(.001); settle(); if (cur === NOW) intro(); else tin[cur] = clock;
let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { const w = view.w, h = view.h; resize(); if (w === view.w && h === view.h) return; layout(); wake.on = true; }, 120); });
requestAnimationFrame((n) => { last = n; frame(n); });
window.__t = { F, R, prints, cam, view, slips, fan, get cur() { return cur; } };
