import { createStage, clamp } from './stage.js'; import { recall } from './recall.js'; import { folders } from './folders.js'; import { route, across, ribbons } from './thread.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, body = document.body, canvas = $('#plate');
const S = { y: 0, rise0: 0, drawn: 0, open: 0, ten: 0, etch: 0, strike: 0, medal: 0, fan: 0, talk: 0, face: 0, grown: 0, lamp: [0, 0, 700], from: [0, 0], to: [0, 0], force: 0, waving: false, steps: 1, tilt: [0, 0], keys: [{ down: 0, goal: 0, v: 0 }, { down: 0, goal: 0, v: 0 }] };
let W = 1, H = 1, L = null, path = [], stage = null, dirty = true;

const shown = (el, part = 0.5) => { const r = el.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > Math.min(r.height, innerHeight) * part; };
recall({ keys: S.keys, shown, still, wake: () => { dirty = true; } });
stage = await createStage(canvas).catch((e) => { console.warn(e); return null; }); if (!stage) canvas.remove();
const fold = folders({ stage, still, redraw: () => { dirty = true; draw(); }, moved: () => { measure(); } });

// ---------- where everything lies in the page
function measure() {
  const w = document.documentElement.clientWidth, h = innerHeight; if (stage && (w !== W || Math.abs(h - H) > 90 || !L)) stage.resize(w, h, devicePixelRatio); if (w !== W || !L || Math.abs(h - H) > 90) H = h; W = w;
  const y = scrollY, box = (s) => { const r = $(s).getBoundingClientRect(); return [r.left, r.top + y, r.width, r.height]; }, tall = w < 861, u = tall ? w / 390 : w / 2560, hero = box('#now'), last = box('#contact'), end = body.scrollHeight, foot = hero[1] + hero[3];
  L = { tall, u, end, hero, last, ten: box('#p-ten'), medal: box('#p-medal'), fan: box('#p-fan'), talk: box('#p-talk'), keys: [box('#option'), box('#tab')], edge: [box('#about')[1], last[1]] }; if (!stage) return;
  const fig = (n, fh, cx, bottom) => { const m = stage.meta[n], fw = fh * m.w / m.h; return [cx - fw / 2, bottom - fh, fw, fh]; }, left = 1215 * u;
  L.back = tall ? fig('back', hero[3] * 0.73, w * 0.52, foot + 14) : ((fh) => fig('back', fh, (left + w - 40 * u) / 2, hero[1] + 132 * u + fh * 0.962))(Math.min(hero[3] * 1.24, w * 0.6)); L.portrait = tall ? fig('portrait', last[3] * 0.68, w * 0.52, last[1] + last[3] + 40) : fig('portrait', last[3] * 1.24, (left + w + 60 * u) / 2, last[1] + last[3] * 1.3);
  L.keep = tall ? [-w * 2, w * 0.1, w * 3, w * 0.1] : [left, 330 * u, w * 2, w * 0.1]; L.top = tall ? 205 : -1e4; L.top2 = tall ? last[1] + last[3] * 0.32 : -1e4; L.foot = [foot - (tall ? 30 : 46 * u), hero[3] * (tall ? 0.05 : 0.045)];
  weave(box); dirty = true;
}
function weave(box) { // the way of the thread
  const { u, tall } = L, w = W, foot = L.hero[1] + L.hero[3], g = tall ? 2.6 : 7.5 * u, step = tall ? 14 : 16 * u, r = tall ? 16 : 46 * u, out = (b, m) => [b[0] - m, b[1] - m, b[0] + b[2] + m, b[1] + b[3] + m]; let lines, ids, anchors = [];
  if (tall) { const x = 12, work = box('.folders'), yF = L.last[1] + L.last[3] * 0.42; ids = [-2, -1, 0, 1, 2]; lines = ids.map((i) => route([[w + 20, foot - 26], [x, foot - 26], [x, yF], [w + 20, yF]], i * g, r, step)); }
  else {
    const xl = 46 * u, xr = w - 46 * u, md = L.medal, mx = md[0] + md[2] / 2, my = md[1] + md[3] / 2, fan = L.fan, gx = fan[0] - 92 * u, t = out(L.talk, 34 * u), x2 = L.talk[0] + L.talk[2] / 2, yJ = L.edge[0] + 74 * u, yD = L.talk[1] + L.talk[3] + 150 * u, chat = box('.trick.chat'), gx2 = chat[0] + chat[2] + 75 * u, work = box('#work'), fo = box('.folders'), yE = work[1] - 130 * u, shelf = fo[1] + fo[3] + 40 * u, yF = L.last[1] + 170 * u, yS = foot - 24 * u;
    L.mid = my - 3 * g; anchors = [(p) => p[1] > my - r && p[0] > gx - 60 * u, (p) => p[1] > yJ + 20 * u && Math.abs(p[0] - x2) < 40 * u, (p) => p[1] > t[3] + 60 * u && p[1] < yD && Math.abs(p[0] - x2) < 40 * u]; ids = [-3, -2, -1, 0, 1, 2, 3];
    const start = [[w + 40, yS], [xl, yS], [xl, my]], rest = [[x2, yD], [gx2, yD], [gx2, yE], [xl, yE], [xl, shelf], [xr, shelf], [xr, yF], [w - 250 * u, yF]], ring = [mx, my, md[2] / 2 + 34 * u];
    lines = ids.map((i) => { const d = i * g; if (i === 3) return across(route([...start, [fan[0] + 6 * u, my]], d, r, step), ring, my, d); const side = i <= 0 ? [[x2, t[1]], [t[0], t[1]], [t[0], t[3]], [x2, t[3]]] : [[x2, t[1]], [t[2], t[1]], [t[2], t[3]], [x2, t[3]]]; return across(route([...start, [gx, my], [gx, yJ], [x2, yJ], ...side, ...rest], d, r, step), ring, my, d); });
  }
  stage.thread(ribbons(lines, anchors, ids.indexOf(0))); // how long the thread may be when the reader is at y
  const P = lines[ids.indexOf(0)]; let s = 0, top = 0; path = P.map((p, i) => { if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); top = Math.max(top, p[1]); return [top, s]; }); path.total = s + 2000;
}
const reach = (y) => { let lo = 0, hi = path.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; path[m][0] <= y ? lo = m : hi = m - 1; } return lo >= path.length - 1 ? path.total : path[lo]?.[1] ?? 0; };

// ---------- what comes to life when it is reached, once
const near2 = {}, GO = { ten: ['#p-ten', 1.1], etch: ['#p-talk', 1.6], medal: ['#p-medal', 1.5], fan: ['#p-fan', 2.0], face: ['#contact .him', 2.0] }, seen = {};
const eye = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { eye.unobserve(e.target); e.target.classList.add('on'); if (e.target._k) near2[e.target._k] = 1; } }), { threshold: 0.3 });
const watch = () => { $$('.cut').forEach((e) => eye.observe(e)); for (const k in GO) { const e = $(GO[k][0]); e._k = k; eye.observe(e); } };

// ---------- the light and the finger
const ptr = { x: 0, y: 0, px: 0, py: 0, seen: false, t: -1e9 }, drop = { f: 0 }; let start = 0, last = 0, wet = -1e9, hello = still, lamp = [0, 0], over = null;
const point = (x, y) => { if (!ptr.seen) { ptr.px = x; ptr.py = y; lamp = [x, y]; } Object.assign(ptr, { x, y, seen: true, t: performance.now() }); };
if (!still) { addEventListener('pointermove', (e) => point(e.clientX, e.clientY), { passive: true }); addEventListener('pointerdown', (e) => { point(e.clientX, e.clientY); Object.assign(drop, { x: e.clientX, y: e.clientY, f: 0.9 }); }, { passive: true }); addEventListener('touchmove', (e) => point(e.touches[0].clientX, e.touches[0].clientY), { passive: true }); }
const talk = $('#p-talk'); talk.addEventListener('pointerenter', () => { over = true; }); talk.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') over = false; }); talk.addEventListener('click', (e) => { if (e.pointerType === 'touch') over = S.talk < 0.5; });

function draw() { if (!stage || !L) return; S.y = scrollY; S.lamp = [lamp[0], lamp[1] + S.y, H * 0.5]; stage.render(S, L); }
let lastY = -1;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016), age = (now - start) / 1000, y = scrollY; last = now; let busy = dirty || y !== lastY; dirty = false; lastY = y;
  const run = (k, sec, on = true) => { const v = clamp(S[k] + (on ? dt / sec : -dt / (sec * 0.5))); if (v !== S[k]) { S[k] = v; busy = true; } };
  run('drawn', 0.5); run('open', 0.7, age > 0.55); run('rise0', 2.1, age > 0.5); for (const k in GO) { if (!seen[k] && near2[k] && S.grown >= Math.min(reach(($(GO[k][0]).getBoundingClientRect().top + y)), path.total)) seen[k] = 1; if (seen[k]) run(k, GO[k][1]); } run('strike', 0.42, S.ten >= 1); run('talk', 0.9, !!over);
  const lit = [L.hero, L.medal, L.last].some((b) => b[1] < y + H && b[1] + b[3] > y), idle = !ptr.seen || now - ptr.t > 5000, a = now / 2900, gx = idle ? W * (0.52 + 0.34 * Math.cos(a)) : ptr.x, gy = idle ? H * (0.3 + 0.2 * Math.sin(a * 1.3)) : ptr.y, k = 1 - Math.exp(-dt * (idle ? 1.4 : 7)); if (!idle || lit) { const mx = (gx - lamp[0]) * k, my = (gy - lamp[1]) * k; if (Math.abs(mx) + Math.abs(my) > 0.05) { lamp[0] += mx; lamp[1] += my; busy = true; } S.tilt[0] += ((gx / W - 0.5) * 2 - S.tilt[0]) * k * 0.6; S.tilt[1] += ((gy / H - 0.5) * 2 - S.tilt[1]) * k * 0.6; }
  const sp = Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py); S.from = [ptr.px, ptr.py + y]; S.to = [ptr.x, ptr.y + y]; ptr.px = ptr.x; ptr.py = ptr.y; S.force = Math.min(0.3, sp / H * 8); if (drop.f) { S.from = S.to = [drop.x, drop.y + y]; S.force += drop.f; drop.f = 0; } if (S.force > 0.001) wet = now; S.waving = now - wet < 3500; S.steps = clamp(Math.round(dt * 120), 1, 3); busy ||= S.waving;
  if (!hello && age > 0.9) { hello = true; Object.assign(drop, { x: L.back[0] + L.back[2] * 0.42, y: L.back[1] + L.back[3] * 0.5 - y, f: 1.3 }); }
  const want = age < 1.2 ? 0 : reach(y + H * 0.86); if (want > S.grown + 0.5) { S.grown += Math.min(want - S.grown, dt * Math.max(900 * L.u, (want - S.grown) * 3)); busy = true; }
  for (const q of S.keys) { q.v += ((q.goal - q.down) * 900 - q.v * 38) * dt; const v = clamp(q.down + q.v * dt, -0.15, 1.05); if (Math.abs(v - q.down) > 1e-4) busy = true; q.down = v; }
  if (busy) { draw(); if (y < L.hero[3]) { mark.style.setProperty('--mx', (lamp[0] - markBox[0]).toFixed(0) + 'px'); mark.style.setProperty('--my', (lamp[1] + y - markBox[1]).toFixed(0) + 'px'); } } requestAnimationFrame(frame);
}
const mark = $('.mark'); let markBox = [0, 0];

// ---------- the header knows where you are; one click runs down the page, the thread runs along
const top = $('.top'), links = $$('nav a', top), bar = $('i', top); let at = -1, trip = 0;
function where() {
  const h = top.offsetHeight, tone = (() => { for (const [id, t] of [['#contact', 'navy'], ['#about', 'sage']]) if ($(id).getBoundingClientRect().top < h + (L?.u ?? 1) * 50) return t; return 'dark'; })(); if (top.dataset.tone !== tone) top.dataset.tone = tone;
  let n = 0; links.forEach((a, i) => { if ($(a.hash).getBoundingClientRect().top < innerHeight * 0.42) n = i; }); if (scrollY + innerHeight >= body.scrollHeight - 4) n = links.length - 1; if (n !== at) { at = n; links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); const a = links[n], p = parseFloat(getComputedStyle(a).paddingLeft); bar.style.transform = `translateX(${a.offsetLeft + p}px) scaleX(${(a.offsetWidth - p * 2) / 100})`; }
}
function go(hash) {
  const id = hash.slice(1), el = $(hash), y1 = id === 'now' ? 0 : Math.min(($('h2', el) ?? el).getBoundingClientRect().top + scrollY - top.offsetHeight - (L.tall ? 18 : 70 * L.u), body.scrollHeight - innerHeight), y0 = scrollY, me = ++trip, ms = still ? 0 : 650 + Math.min(750, Math.abs(y1 - y0) / H * 130), t0 = performance.now(); history.replaceState(null, '', hash);
  if (!ms) return scrollTo(0, y1); const stop = () => { if (me === trip) trip++; }; for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, stop, { once: true, passive: true });
  (function step(t) { if (me !== trip) return; const k = clamp((t - t0) / ms), e = k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2; scrollTo({ top: y0 + (y1 - y0) * e, behavior: 'instant' }); if (k < 1) requestAnimationFrame(step); })(t0);
}
for (const a of $$('a[href^="#"]', top)) a.addEventListener('click', (e) => { e.preventDefault(); go(a.hash); });
addEventListener('scroll', where, { passive: true });

// ---------- begin
await document.fonts.ready; measure(); where(); const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); fold.ready(); } }, { rootMargin: '1500px' }); near.observe($('.folders'));
const settle = () => { measure(); at = -1; where(); const r = mark.getBoundingClientRect(); markBox = [r.left, r.top + scrollY]; }; settle(); let q; addEventListener('resize', () => { clearTimeout(q); q = setTimeout(settle, 60); }); new ResizeObserver(() => { if (L && Math.abs(body.scrollHeight - L.end) > 1) measure(); }).observe(body);
if (still) { Object.assign(S, { rise0: 1, drawn: 1, open: 1, ten: 1, etch: 1, strike: 1, medal: 1, fan: 1, face: 1, grown: 1e9 }); lamp = [W * 0.3, H * 0.15]; $$('.cut').forEach((e) => e.classList.add('on')); draw(); let r = 0; const once = () => { r ||= requestAnimationFrame(() => { r = 0; draw(); }); }; addEventListener('scroll', once, { passive: true }); stage?.later.then(() => { draw(); }); addEventListener('resize', () => setTimeout(once, 90)); (function tick() { let b = dirty; dirty = false; for (const k of S.keys) if (k.down !== k.goal) { k.down = k.goal; b = true; } if (S.talk !== +!!over) { S.talk = +!!over; b = true; } if (b) draw(); requestAnimationFrame(tick); })(); }
else { body.classList.add('intro'); setTimeout(() => body.classList.remove('intro'), 2600); watch(); setTimeout(() => $('.ten h2').classList.add('on'), 1500); lamp = [W * 0.34, H * 0.1]; start = last = performance.now(); stage?.later.then(() => { dirty = true; }); if (stage) requestAnimationFrame(frame); }
