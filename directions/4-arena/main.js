import { U, V3, clamp, ss, mix, start, resize, render, camera, compile, onPlane, THREE } from './core.js';
import { crowd, bowl, floor, beams, sign, SIGN } from './arena.js';
import { him } from './him.js';
import { columns, pieces, panel } from './journey.js';
import { wall } from './wall.js';
import { recall } from './recall.js';
import { work, opener } from './work.js';
import { frame, fly, where, settle, SHOTS, END, LEDGE } from './path.js';

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const root = document.documentElement, still = root.classList.contains('still'), canvas = $('#hall');
const SEC = SHOTS.map((s) => s.id === 'recall2' ? 'recall' : s.id), secs = $$('section'), links = $$('.bar nav a'), bead = $('.bar i');
const NAV = ['now', 'now', 'now', 'now', 'now', 'recall', 'recall', 'work', 'contact'], GOTO = { now: 0, recall: 5, work: 7, contact: 8 };
let vh = innerHeight, vw = innerWidth, shot = -1;
const mid = (i) => i <= 0 ? 0 : (SHOTS[i - 1].b + SHOTS[i].a) / 2; // where shot i takes over from the one before

function layout() {
  vh = innerHeight; vw = innerWidth; root.style.setProperty('--vh', vh + 'px'); if (still) return;
  $('main').style.height = (END + 1) * vh + 'px';
  secs.forEach((e) => { const a = SEC.indexOf(e.id), b = SEC.lastIndexOf(e.id) + 1, top = mid(a), end = b < SHOTS.length ? mid(b) : END; e.style.top = top * vh + 'px'; e.style.height = (end - top + 1) * vh + 'px'; });
}
function enter(i) { // the words change at once, half way through the move
  if (i === shot) return; shot = i; secs.forEach((e) => e.classList.toggle('on', e.id === SEC[i])); $('#recall').classList.toggle('b', i === 6); mark(NAV[i]);
}
function mark(id) { links.forEach((a) => { const on = a.hash === '#' + id; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on) { bead.style.width = a.offsetWidth - 24 + 'px'; bead.style.transform = `translateX(${a.offsetLeft + 12}px)`; } }); }

if (still) stillPage(); else boot().catch((e) => { console.warn(e.message); root.classList.add('still'); stillPage(); });

function stillPage() {
  $('main').style.height = ''; secs.forEach((e) => { e.style.top = e.style.height = ''; e.classList.add('on'); }); layout(); recall({ on: () => { const a = $('#ra').getBoundingClientRect(), b = $('#rb').getBoundingClientRect(), h = innerHeight / 2; return a.top < h && a.bottom > h ? 'a' : b.top < h && b.bottom > h ? 'b' : ''; }, still: true }); opener(null, true);
  const see = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mark(NAV[SEC.indexOf(e.target.id)])), { rootMargin: '-45% 0px -45% 0px' }); secs.forEach((e) => see.observe(e));
}

async function boot() {
  layout(); enter(0); start(canvas); await Promise.all([document.fonts.load('800 100px Anybody', 'Lucas'), document.fonts.load('500 20px Archivo', 'Lucas')]); mark('now');
  const [man, pic, port] = await Promise.all([him(), pieces(), panel()]);
  const hall = bowl(), people = crowd(), light = beams(), name = sign('Lucas Duys'), ground = floor(man.t, name), cols = columns(), screen = wall(); let files = null, view = null;
  let q = 1, s = clamp(scrollY / vh, 0, END), last = 0, t = 0, px = 0, py = 0, tx = 0.1, ty = 0, moved = -9, ripT = 0, ripI = 0, idle = 0, was = -1, jump = null, w = where(s);
  const talk = SHOTS[4];

  function measure() { // the sign stands on the edge of the stage exactly where the headline is; the portrait fills the picture side
    const tall = vw < vh, h = $('#now h1'), r = h.getBoundingClientRect(), f = parseFloat(getComputedStyle(h).fontSize), k = f / SIGN.px, x = r.left - SIGN.x * k, base = r.top - h.closest('.pin').getBoundingClientRect().top + r.height / 2 + f * 0.345;
    frame(tall, (base + f * 0.022) / vh); resize(vw, vh, q); fly(camera, where(0), 0, 0, 0); const y = base - SIGN.y * k, a = onPlane(x, y, LEDGE), b = onPlane(x + SIGN.W * k, y, LEDGE); name.fit(a, b.x - a.x);
    fly(camera, where(8.12), 0, 0, 0); const S = tall ? Math.min(vw * 0.8, vh * 0.44) : Math.min(vh * 0.5, vw * 0.3), cx = tall ? vw * 0.5 : vw * 0.765, cy = tall ? vh * 0.35 : vh * 0.40, c0 = onPlane(cx - S / 2, cy, -2.6), c1 = onPlane(cx + S / 2, cy, -2.6); port.g.position.copy(c0).add(c1).multiplyScalar(0.5); port.g.scale.setScalar(c1.x - c0.x);
    cols.k.uSq.value = tall ? 0.50 : 1; files?.place(tall); man.g.position.x = 0; }
  measure(); addEventListener('resize', () => { const y = s; layout(); measure(); mark(NAV[shot]); });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = V3(0, 0, -99), old = V3(), o = V3(), d = V3();
  function touch() { ndc.set(tx, -ty); ray.setFromCamera(ndc, camera); o.copy(ray.ray.origin); d.copy(ray.ray.direction); for (let i = 0, k = 2; i < 100; i++, k += 1.7) { hit.copy(o).addScaledVector(d, k); const r = hit.z > -78 ? Math.abs(hit.x) : Math.hypot(hit.x, hit.z + 78); if ((r > 27 && hit.y < 1.6 + (r - 27) * 0.62 + (r > 42 ? 2 : 0)) || r > 58 || hit.y < 0) return; } }
  function wave(force) { touch(); if (!force && (hit.distanceTo(old) < 5 || t - ripT < 0.16)) return; ripT = t; old.copy(hit); U.uRip.value[ripI++ % 8].set(hit.x, hit.y, hit.z, t); }
  const aim = (e) => { tx = e.clientX / vw * 2 - 1; ty = e.clientY / vh * 2 - 1; moved = t; };
  addEventListener('pointermove', aim, { passive: true }); addEventListener('pointerdown', (e) => { aim(e); wave(true); }, { passive: true });

  const which = () => jump ? '' : w.raw > 0.45 ? '' : w.i === 5 ? 'a' : w.i === 6 ? 'b' : '';
  recall({ on: which, still: false, tap: (k) => { screen.u.uTap.value.set(k ? 17 : -9, -3, t, 0); } });
  const box = opener((id, i) => files?.quad(files.list.find((f) => f.id === id), i), false);

  // the menu goes straight there: one move from where you are to where you want to be
  function go(id) { const j = GOTO[id], goal = SHOTS[j].a + 0.06; if (Math.abs(goal - s) < 0.02) return; const from = w.raw > 0.5 ? w.i + 1 : w.i; scrollTo({ top: goal * vh, behavior: 'instant' }); if (from !== j) jump = { from, to: j, k: 0, goal }; }
  document.addEventListener('click', (e) => { const a = e.target.closest('.bar a'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const id = a.hash.slice(1); go(id); history.replaceState(null, '', '#' + id); });

  const slow = []; let pace = 0;
  function tick(now) {
    requestAnimationFrame(tick); const raw = now - (last || now); last = now; const dt = Math.min(0.05, raw / 1000); t += dt; U.uT.value = t; const e = (r) => 1 - Math.exp(-dt * r);
    if (raw > 0 && raw < 100) { slow.push(raw); if (slow.length > 90) { const m = slow.sort((a, b) => a - b)[45]; slow.length = 0; if (m > 13 && q > 0.6 && t > 3) { if (++pace > 1) { pace = 0; q -= 0.15; resize(vw, vh, q); } } else pace = 0; } }
    const goal = clamp(scrollY / vh, 0, END); if (goal !== was) { was = goal; idle = t; }
    if (!jump && Math.abs(goal - s) > 1.3) { const g = where(goal), j = g.raw > 0.5 ? g.i + 1 : g.i, from = w.raw > 0.5 ? w.i + 1 : w.i; if (j !== from) jump = { from, to: j, k: 0 }; else s = goal; }
    if (jump) { jump.k = Math.min(1, jump.k + dt / 1.05); const k = jump.k, z = k < 0.5 ? 8 * k ** 4 : 1 - 8 * (1 - k) ** 4; w = { i: jump.from, j: jump.to, raw: Math.max(k, 1e-4), k: z, d: 1 }; enter(k > 0.42 ? jump.to : jump.from); if (k >= 1) { s = goal; jump = null; } }
    if (!jump) { s += ((t - idle > 0.18 ? settle(goal) : goal) - s) * e(11); w = where(s); w.j = w.i + 1; enter(w.raw > 0.5 ? w.i + 1 : w.i); }
    const on = (i) => (w.i === i ? 1 - (w.raw ? w.k : 0) : 0) + (w.raw && w.j === i ? w.k : 0);

    px += (tx - px) * e(4); py += (ty - py) * e(4); const calm = on(4), lean = 1 - calm * (1 - Math.exp(-Math.max(0, moved + 0.35 - t) * 0) * clamp(1 - (t - moved - 0.25) * 2.2)); // over the photo the hall holds still: move and it comes apart, stop and it is whole
    lx += (px * lean - lx) * e(calm > 0.5 ? 7 : 30); ly += (py * lean - ly) * e(calm > 0.5 ? 7 : 30); fly(camera, w, t, lx, ly);

    const intro = clamp((t - 0.05) / 1.3), n0 = on(0), n1 = on(1), n8 = on(8), full = Math.max(n0, n8);
    U.uOn.value = intro; U.uOff.value = 1 - full; U.uTwo.value = n1; U.uAmb.value = Math.max(full, n1, 0.12);
    const age = t - 0.15; U.uSign.value = clamp(age / 0.05) * (age < 0.75 ? (Math.sin(age * 61) * Math.sin(age * 23) > -0.12 ? 0.9 : 0.12) : 1) * (1 - ss(0, 0.35, 1 - n0));
    if (t - moved < 2.5 && full > 0.3) wave(false); U.uPtr.value.lerp(hit, e(10)); U.uPtrA.value += ((moved > 0 ? 1 : 0) - U.uPtrA.value) * e(5);
    // nothing is drawn that cannot be seen
    const wide = full + n1 > 0.002; people.body.visible = wide; people.L.visible = people.Mi.visible = wide; hall.visible = on(5) + on(6) < 0.5; light.tick(t, intro * full); for (const b of light.list) b.visible = full > 0.01;
    man.g.visible = n0 > 0.02 && camera.position.z > 0.6; ground.u.uMan.value = n0; man.u.uBr.value = Math.sin(t * 1.35); name.root.visible = n0 > 0.02 && camera.position.z > -2; ground.stage.visible = camera.position.z > -2.9; ground.lip.visible = camera.position.z < -3; ground.hall.visible = on(5) + on(6) < 0.98;
    const c2 = on(2); cols.all.forEach((m) => m.visible = c2 > 0.002); cols.k.uGrow.value = c2;
    const c3 = on(3), c4 = on(4), away = w.raw && w.i === 4 && w.j > 4; pic.lines.visible = pic.dots.visible = c3 > 0.01; pic.lu.uHead.value = (w.j === 3 || w.i === 3) ? (w.i === 3 ? 1.05 : c3 * 1.12) : 0; pic.lu.uK.value = w.i === 3 && w.raw ? 1 - ss(0, 0.6, w.k) : ss(0, 0.25, c3);
    pic.m.visible = c4 > 0.002; pic.u.uShow.value = away ? 1 : ss(0, 0.62, c4); pic.u.uFar.value = away ? w.k * 1.4 : 0; pic.u.uHit.value = ss(0.9, 1, c4);
    const blue = clamp(on(5) + on(6)); screen.root.visible = blue > 0.002; screen.u.uGlow.value = ss(0.05, 0.9, blue);
    port.g.visible = n8 > 0.3; port.u.uK.value = ss(0.45, 0.95, n8);
    files?.tick(on(7), dt, box.open);
    // the two Recall scenes lie on the screen and move along it with the camera
    const k6 = on(6), slide = blue > 0.5 ? k6 / Math.max(blue, 0.001) : 0; { const op = ss(0.72, 0.98, blue); for (const [el, x] of [[A, -slide], [B, 1 - slide]]) { const v = op > 0.01 && Math.abs(x) < 0.97; el.style.visibility = v ? 'visible' : 'hidden'; if (v) { el.style.opacity = op; el.style.transform = `translate3d(${x * vw}px,0,0)`; } } }
    render();
  }
  let lx = 0, ly = 0; const A = $('#ra'), B = $('#rb'); window.__to = (x) => { scrollTo(0, x * vh); s = x; jump = null; w = where(x); };
  if (location.hash && GOTO[location.hash.slice(1)] !== undefined) { const g = SHOTS[GOTO[location.hash.slice(1)]].a + 0.06; scrollTo(0, g * vh); s = g; }
  await compile(); root.classList.add('live'); requestAnimationFrame(tick);
  files = await work(); files.place(vw < vh); compile(); window.__w = { files, pic, people, cols };
}
