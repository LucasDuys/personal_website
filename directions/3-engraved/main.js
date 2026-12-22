import { createStage, clamp, seg } from './stage.js'; import { recall } from './recall.js'; import { folders } from './folders.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, html = document.documentElement, body = document.body;
$$('section').forEach((s) => s.style.setProperty('--len', s.dataset.len));

// When each scene's words are on, and where it is at rest (in screens)
const SCENES = { now: [-1, 1.4, 0], backed: [1.4, 2.4, 1.85], second: [2.4, 3.35, 2.85], cape: [3.35, 4.65, 4.05], recall: [4.65, 5.7, 5.15], 'recall-page': [5.7, 6.7, 6.15], work: [6.7, 7.7, 7.15], contact: [7.7, 99, 8.3] };
const NAV = [['now', -1, '#2A0203'], ['recall', 4.65, '#B9C4B6'], ['work', 6.7, '#01101F'], ['contact', 7.7, '#01101F']], LIGHT = [[4.65, 6.7]];
// Changes. Inside one, the plate follows the scroll and, once the hand rests, finishes by itself; a change of chapter (last value 1) always runs through in one go.
const TURNS = [[0.44, 0.62, 0.83, 0], [1.18, 1.4, 1.57, 0], [2.22, 2.4, 2.62, 0], [3.18, 3.35, 3.76, 0], [4.48, 4.65, 4.82, 1], [5.53, 5.7, 5.87, 1], [6.53, 6.7, 6.9, 1], [7.5, 7.7, 7.88, 1]];
const on = {}, scene = Object.fromEntries(Object.keys(SCENES).map((k) => [k, $('#' + k + ' .scene')])), keys = [{ down: 0, goal: 0, v: 0, el: $('#option') }, { down: 0, goal: 0, v: 0, el: $('#tab') }], isOn = (k) => !!on[k];
const canvas = $('#plate'), slip = $('.slip'), links = $$('a', slip), bar = $('i', slip), press = $('.press'), mark = $('.mark'), sheets = [$('#chat'), $('#ask')];
let was = '', lastRaw = -1, still0 = 0, H = 1, W = 1, T = 0, last = 0, stage = null, tone = '', navAt = -1;
const S = { T: 0, time: 0, dt: 0, rise0: 0, drawn: 0, open: 0, strike: 0, face: 0, lamp: [0, 0, 700], from: [0, 0], to: [0, 0], force: 0, waving: false, steps: 1, tilt: [0, 0], keys };
const ptr = { x: 0, y: 0, px: 0, py: 0, seen: 0, moved: 0 };

const rec = recall({ keys, isOn, still }); stage = await createStage(canvas).catch((e) => { console.warn(e); return null; }); const fold = folders({ stage, still });
if (!stage) html.classList.add('still', 'flat');

function measure() { W = html.clientWidth; const probe = scene.now; H = probe.getBoundingClientRect().height || innerHeight; stage?.resize(W, canvas.clientHeight || innerHeight, devicePixelRatio); for (const k of keys) { const t = k.el.style.transform; k.el.style.transform = ''; const r = k.el.getBoundingClientRect(); k.base = [r.left, r.top, r.width, r.height]; k.el.style.transform = t; } navAt = -1; }
const move = (el, y) => { const v = y ? `translate3d(0,${y.toFixed(1)}px,0)` : ''; if (el._y !== v) { el._y = v; el.style.transform = v; } };
const feed = (t, a, b, c, d) => { const i = 1 - (1 - seg(t, a, b)) ** 4, o = seg(t, c, d) ** 2; return ((1 - i) * 1.15 - o * 1.3) * H; };

function words(t) {
  for (const k in SCENES) { const v = t > SCENES[k][0] && t < SCENES[k][1]; if (v !== !!on[k]) { if (v && k.startsWith('recall')) { const other = k === 'recall' ? 'recall-page' : 'recall'; scene[k].classList.toggle('hold', !!on[other] || was === other); if (k === 'recall-page') rec.enter(); } else if (!v && k.startsWith('recall')) scene[k].classList.toggle('hold', t > 4.65 && t < 6.7); on[k] = v; if (!v) was = k; scene[k].classList.toggle('on', v); } }
  const l = LIGHT.some(([a, b]) => t > a && t < b) ? 'light' : 'dark'; if (l !== tone) body.dataset.tone = tone = l;
  let n = 0; NAV.forEach((x, i) => { if (t >= x[1]) n = i; }); if (n !== navAt) { navAt = n; links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); const a = links[n], p = parseFloat(getComputedStyle(a).paddingLeft); bar.style.transform = `translateX(${a.offsetLeft + p}px) scaleX(${(a.offsetWidth - p * 2) / 100})`; }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const raw = scrollY / H; if (raw !== lastRaw) { lastRaw = raw; still0 = now; } let goal = raw; for (const [lo, at, hi, hard] of TURNS) if (raw > lo && raw < hi && (hard || now - still0 > 150)) goal = raw < at ? lo : hi;
  const d = goal - T, inside = TURNS.some(([lo, , hi, hard]) => hard && T > lo - 0.001 && T < hi && (d > 0 || T > lo)), glide = goal !== raw || inside; T += glide ? Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(0.52, Math.abs(d) * 3.4)) : d * (1 - Math.exp(-dt * 18)); if (Math.abs(goal - T) < 0.0004) T = goal; S.face = clamp(S.face + (T > 7.7 ? dt / 1.7 : -dt * 4)); S.T = T; S.time = now / 1000; S.dt = dt;
  // he comes up out of the lines once, by himself
  const age = (now - start) / 1000; S.drawn = clamp(age / 0.5); S.open = clamp((age - 0.55) / 0.7); S.rise0 = clamp((age - 0.5) / 2.1);
  // light follows the pointer; left alone it wanders
  const idle = now - ptr.moved > 4500 || !ptr.seen, a = S.time * 0.35, gx = idle ? W * (0.5 + 0.34 * Math.cos(a)) : ptr.x, gy = idle ? H * (0.28 + 0.2 * Math.sin(a * 1.3)) : ptr.y, k = 1 - Math.exp(-dt * (idle ? 1.6 : 7)); S.lamp[0] += (gx - S.lamp[0]) * k; S.lamp[1] += (gy - S.lamp[1]) * k; S.lamp[2] = H * 0.5; S.tilt[0] += ((gx / W - 0.5) * 2 - S.tilt[0]) * k * 0.6; S.tilt[1] += ((gy / H - 0.5) * 2 - S.tilt[1]) * k * 0.6;
  // the finger
  S.from = [ptr.px, ptr.py]; S.to = [ptr.x, ptr.y]; const sp = Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py); ptr.px = ptr.x; ptr.py = ptr.y; S.force = Math.min(0.34, sp / H * 9) + drop.f; if (drop.f) { S.from = S.to = [drop.x, drop.y]; drop.f = 0; } if (S.force > 0.001) wet = now; S.waving = now - wet < 4000; S.steps = clamp(Math.round(dt * 120), 1, 3);
  if (age > 0.9 && !hello) { hello = true; const L = stage.layout().back; drip(L[0] + L[2] * 0.42, L[1] + L[3] * 0.5, 1.3); }
  // the two are struck when the sheet lies still
  const hit = T > 1.52 && T < 2.5; S.strike = clamp(S.strike + (hit ? dt / 0.42 : -dt * 5)); if (S.strike >= 0.62 && !struck) { struck = true; const L = stage.layout(); drip(L.area[0] + (L.pick[0] + 2) / L.grid[0] * L.area[2], L.area[1] + (L.pick[1] + 0.5) / L.grid[1] * L.area[3], 2.2); } if (!hit) struck = false;
  const FA = [4.52, 4.82, 5.55, 5.78], FB = [5.6, 5.85, 6.55, 6.8]; [FA, FB].forEach((f, i) => { const y = feed(T, ...f), kk = keys[i]; const ky = y < 0 ? y / -1.3 * 0.62 : y; move(sheets[i], y); move(kk.el, ky); kk.v += ((kk.goal - kk.down) * 900 - kk.v * 38) * dt; kk.down = clamp(kk.down + kk.v * dt, -0.15, 1.05); kk.box = [kk.base[0], kk.base[1] + ky, kk.base[2], kk.base[3]]; });
  if (T > 5) fold.ready(); { fold.els.forEach((el, i) => { const y = Math.abs(feed(T - i * 0.016, 6.58, 6.84, 7.5, 7.7)), t = ptr.seen && on.work ? S.tilt : [0, 0], v = T < 6.5 ? `translate3d(0,${H}px,0)` : `translate3d(0,${y.toFixed(1)}px,0) rotateY(${(t[0] * 5).toFixed(2)}deg) rotateX(${(t[1] * -4).toFixed(2)}deg)`; if (el._y !== v) { el._y = v; el.style.transform = v; } }); }
  if (on.now) { const r = markBox; mark.style.setProperty('--mx', (S.lamp[0] - r[0]).toFixed(0) + 'px'); mark.style.setProperty('--my', (S.lamp[1] - r[1]).toFixed(0) + 'px'); }
  words(T); stage.render(S); requestAnimationFrame(frame);
}
let start = 0, wet = -1e9, hello = false, struck = false, markBox = [0, 0]; const drop = { x: 0, y: 0, f: 0 }, drip = (x, y, f) => Object.assign(drop, { x, y, f });
const point = (x, y) => { if (!ptr.seen) { ptr.px = x; ptr.py = y; } ptr.x = x; ptr.y = y; ptr.seen = 1; ptr.moved = performance.now(); };
addEventListener('pointermove', (e) => point(e.clientX, e.clientY), { passive: true }); addEventListener('pointerdown', (e) => { point(e.clientX, e.clientY); drip(e.clientX, e.clientY, 0.9); }, { passive: true }); addEventListener('touchmove', (e) => { const t = e.touches[0]; point(t.clientX, t.clientY); }, { passive: true });

const rest = (id) => SCENES[id][2] * H; let going = 0;
function go(id, focus) { // plates close in the ink of the next scene, and open on it
  const y = still || !stage ? scene[id].getBoundingClientRect().top + scrollY : rest(id), me = ++going; if (still || !stage) { scrollTo(0, y); return; } press.style.setProperty('--ink', NAV.find((n) => n[0] === id)[2]); press.className = 'press go';
  setTimeout(() => { if (me !== going) return; scrollTo({ top: y, behavior: 'instant' }); T = y / H; press.className = 'press off'; setTimeout(() => { if (me === going) press.className = 'press'; }, 440); }, 310); history.replaceState(null, '', '#' + id);
}
links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.hash.slice(1)); }));
// keyboard: what has focus is on screen
document.addEventListener('focusin', (e) => { const s = e.target.closest?.('section'); if (!s || still || !stage || on[s.id] || !e.target.matches(':focus-visible')) return; scrollTo({ top: rest(s.id), behavior: 'instant' }); });
$('.folders').addEventListener('touchstart', () => {}, { passive: true });

if (still || !stage) {
  html.classList.add('still'); for (const k in scene) scene[k].classList.add('on'); body.dataset.tone = 'dark'; const G = { now: '#2A0203', backed: '#2A0203', second: '#2A0203', cape: '#2A0203', recall: '#B9C4B6', 'recall-page': '#B9C4B6', work: '#01101F', contact: '#01101F' };
  for (const k in scene) { scene[k].style.setProperty('--g', G[k]); scene[k].style.setProperty('--on', G[k] === '#B9C4B6' ? '#01101F' : '#ECE8DF'); scene[k].style.setProperty('--fg', G[k] === '#B9C4B6' ? '#01101F' : '#ECE8DF'); }
  if (stage) { await stage.later; const shoot = () => { measure(); Object.assign(S, { rise0: 1, drawn: 1, open: 1, strike: 1, face: 1, waving: false, lamp: [W * 0.3, H * 0.15, H * 0.5], time: 20 }); for (const k in scene) { const r = scene[k].getBoundingClientRect(); for (const q of keys) { const b = q.el.getBoundingClientRect(); q.box = [b.left, b.top - r.top, b.width, b.height]; } S.T = SCENES[k][2]; if (k.startsWith('recall')) keys[k === 'recall' ? 1 : 0].box = null; stage.render(S); let c = $('canvas.shot', scene[k]); if (!c) { c = document.createElement('canvas'); c.className = 'shot'; c.setAttribute('aria-hidden', 'true'); scene[k].prepend(c); } c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); } }; canvas.style.cssText = 'display:block;visibility:hidden'; shoot(); let q; addEventListener('resize', () => { clearTimeout(q); q = setTimeout(shoot, 200); }); }
  fold.ready(); const spy = () => { const y = scrollY + innerHeight * 0.4; let n = 0; NAV.forEach(([id], i) => { if (scene[id].getBoundingClientRect().top + scrollY <= y) n = i; }); links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); const a = links[n], p = parseFloat(getComputedStyle(a).paddingLeft); bar.style.transform = `translateX(${a.offsetLeft + p}px) scaleX(${(a.offsetWidth - p * 2) / 100})`; }; addEventListener('scroll', spy, { passive: true }); spy();
} else {
  await document.fonts.ready; const lay = () => { measure(); const r = mark.getBoundingClientRect(); markBox = [r.left, r.top]; }; lay(); let q; addEventListener('resize', () => { clearTimeout(q); q = setTimeout(lay, 60); });
  const id = location.hash.slice(1); if (SCENES[id]) scrollTo(0, rest(id)); T = scrollY / H; S.lamp = [W * 0.3, H * 0.1, 700]; body.classList.add('intro'); setTimeout(() => body.classList.remove('intro'), 2600); await stage.talk; start = last = performance.now(); requestAnimationFrame(frame);
}
window.__site = { S, go, SCENES, get T() { return T; } };
