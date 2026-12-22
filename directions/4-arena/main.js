import { U, V3, clamp, ss, mix, start, scene, compile, onPlane, View, THREE } from './core.js';
import { crowd, bowl, floor, beams, sign, SIGN } from './arena.js';
import { him, HIM } from './him.js';
import { columns, pieces, EYE, PIC } from './journey.js';
import { recall } from './recall.js';
import { work, opener } from './work.js';
import { wave } from './wave.js';

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const root = document.documentElement, still = root.classList.contains('still'), LEDGE = -2.8;
const inView = (el, part = 0.3) => { const r = el.getBoundingClientRect(), h = innerHeight; return Math.min(r.bottom, h) - Math.max(r.top, 0) > Math.min(r.height, h) * part; };

// menu: which part of the page is under the reader's eye
const links = $$('.bar nav a'), marks = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const id = e.target.id || 'now'; links.forEach((a) => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -54% 0px' }); $$('main > section, footer').forEach((e) => marks.observe(e));
if (!still) root.style.scrollBehavior = 'smooth';

const blue = $('.wave'); let water = null, tapAt = null;
recall({ on: (k) => inView($(k === 'a' ? '.chat' : '.ask'), 0.6), still, tap: (k) => { if (!water) return; const c = blue.getBoundingClientRect(), r = $(k ? '.ask' : '.write').getBoundingClientRect(), s = 17 / c.height; water.u.uTap.value.set((r.left + r.width / 2 - c.left - c.width / 2) * s, -(r.top + r.height / 2 - c.top - c.height / 2) * s, water.u.uT.value); } });
let quads = null; const drawer = opener((id, i) => quads?.(id, i), still);
boot().catch((e) => { console.warn('No 3D:', e.message); root.classList.add('flat'); });

async function boot() {
  start(); await Promise.all([document.fonts.load('800 100px Anybody', 'Lucas'), document.fonts.load('800 100px Anybody', '2')]);
  const man = await him(), hall = bowl(), people = crowd(), light = beams(), name = sign('Lucas Duys'), ground = floor(name), cols = columns(), pic = await pieces(); let files = null;
  const all = [...scene.children], show = (...a) => { for (const o of all) o.visible = a.includes(o); };
  const crowdSet = [people.body, people.L, people.Mi, hall, ground.hall];
  const view = (n, o) => new View($(`[data-view="${n}"]`), { name: n, ...o });

  const views = [
    view('hero', { set: [...crowdSet, ground.stage, man.g, name.root, ...light.list], wave: true,
      fit(v) { const tall = v.w < v.h, h = $('.hero h1'), f = parseFloat(getComputedStyle(h).fontSize), k = f / SIGN.px, H = v.canvas.getBoundingClientRect(), r = h.getBoundingClientRect(), base = r.top - H.top + r.height / 2 + f * 0.345, x = r.left - H.left - SIGN.x * k; v.tall = tall;
        v.eye = tall ? [-0.30, 2.25, 6.0] : [-1.42, 2.25, 4.85]; v.cam.fov = tall ? 34 : 30; const edge = -Math.atan((v.eye[1] - 1.2) / (v.eye[2] - LEDGE)), off = Math.atan((0.5 - (base + f * 0.022) / v.h) * 2 * Math.tan(v.cam.fov * Math.PI / 360)); v.pitch = Math.tan(edge - off); // the edge of the stage runs right under his name
        v.look(v, 0, 0, 0); v.use(); const y = base - SIGN.y * k, a = onPlane(x, y, LEDGE), b = onPlane(x + SIGN.W * k, y, LEDGE); name.fit(a, b.x - a.x);
        // he stands close to us, as large as in the photo; the lower edge of the picture cuts him off at the hips
        const wi = tall ? v.w * 0.98 : Math.min(v.h * 0.725, v.w * 0.38), cx = tall ? v.w * 0.60 : v.w * 0.805, d = v.h / (2 * Math.tan(v.cam.fov * Math.PI / 360)) / (wi * HIM.wide / 0.56), z = v.eye[2] - d, low = tall ? base - f * 0.95 : v.h, l = onPlane(cx - wi / 2, low - wi * HIM.hem, z), r2 = onPlane(cx + wi / 2, low - wi * HIM.hem, z); man.g.position.set((l.x + r2.x) / 2, l.y, z); man.g.scale.setScalar(r2.x - l.x); },
      look(v, px, py, out) { const [x, y, z] = v.eye; aim(v.cam, x + px * 0.028, y - py * 0.012 + out * 0.10, z - out * 0.14, x - px * 0.5, y + v.pitch * 14.85 + py * 0.2 + out * 0.1, z - 14.85); },
      tick(v, dt) { const t = v.t, a = t - 0.15; U.uOn.value = clamp((t - 0.05) / 1.3); U.uOff.value = 0; U.uTwo.value = 0; U.uAmb.value = 1; U.uSign.value = clamp(a / 0.05) * (a < 0.75 ? (Math.sin(a * 61) * Math.sin(a * 23) > -0.12 ? 0.9 : 0.12) : 1); light.tick(t, U.uOn.value); man.u.uBr.value = Math.sin(t * 1.35); } }),
    view('two', { set: crowdSet, wave: true, vig: 0.8,
      fit(v) { v.cam.fov = 27; }, look(v, px, py, out) { aim(v.cam, 5 + px * 0.8, 8.8 - py * 0.4, -44 + out * 3, 8.8, 8.6, -109); },
      tick(v) { const t = v.t, k = ss(0.25, 1.0, t); U.uOn.value = 1; U.uOff.value = k; U.uTwo.value = ss(0.3, 0.8, t); U.uAmb.value = 1; U.uSign.value = 0; } }),
    view('seventy', { set: [...cols.all, ground.hall], vig: 0.7,
      fit(v) { v.cam.fov = 26; }, look(v, px, py) { aim(v.cam, 3.2 + px * 1.4, 5.0 - py * 0.6, -21.5, 0.75, 5.3, -58); },
      tick(v) { U.uOn.value = 0; U.uAmb.value = 0.5; cols.k.uGrow.value = clamp(v.t / 1.5); cols.k.uSq.value = 1; } }),
    view('x500', { set: [pic.lines, pic.dots], vig: 0.7,
      fit(v) { v.cam.fov = 26; }, look(v, px, py) { aim(v.cam, 2.2 + px * 1.6, 9.0 - py * 0.8, -21, -2.7, 7.0, -58); },
      tick(v) { U.uOn.value = 0; pic.u.uShow.value = 0; pic.lu.uK.value = clamp(v.t / 0.3); pic.lu.uHead.value = ss(0, 1, clamp((v.t - 0.25) / 1.7)) * 1.12; } }),
    view('talk', { set: [pic.m], vig: 0, once: true, start: 0.1, fig: $('.about figure'),
      fit(v) { const img = $('img', v.fig); v.cam.fov = 2 * Math.atan(PIC.h * v.h / img.offsetHeight / 2 / 30) * 180 / Math.PI; v.off = [((img.offsetLeft + img.offsetWidth / 2) - (v.canvas.offsetLeft + v.w / 2)) / img.offsetWidth * PIC.w, ((v.canvas.offsetTop + v.h / 2) - (img.offsetTop + img.offsetHeight / 2)) / img.offsetHeight * PIC.h]; },
      look(v) { const k = 1 - v.p; v.cam.position.set(EYE.x - k * 7 , EYE.y + k * 2.2, EYE.z + k * 5); v.cam.rotation.set(0, 0, 0); if (k > 0) v.cam.lookAt(PIC.c.x - v.off[0] * (1 - k), PIC.c.y - v.off[1] * (1 - k), PIC.c.z); else v.cam.lookAt(PIC.c.x, PIC.c.y, PIC.c.z); },
      tick(v) { const r = v.fig.getBoundingClientRect(), H = innerHeight, want = clamp((H - r.top) / (H * 0.5 + r.height * 0.5)); v.p = Math.max(v.p || 0, ss(0, 1, clamp((want - 0.12) / 0.80))); U.uOn.value = 0; pic.u.uShow.value = ss(0, 0.55, v.p); pic.u.uFar.value = 0; pic.u.uHit.value = ss(0.85, 1, v.p); if (v.p > 0.9995) { v.fig.classList.remove('wait'); v.done = true; v.free(); } } }),
    view('folders', { set: [], vig: 0, need: 0.12,
      fit(v) { const tall = v.w < 800; v.cam.fov = tall ? 27 : 15; files?.place(tall); v.tall = tall; }, look(v) { const a = v.w / v.h, d = (v.tall ? 10.2 : 23.6) / (2 * Math.tan(v.cam.fov * Math.PI / 360) * a); aim(v.cam, 0, 4.2, -62 + d, 0, v.tall ? 5.6 : 2.55, -62); },
      tick(v, dt) { U.uOn.value = 0; files?.tick(clamp(v.t / 0.7), dt, drawer.id); } }),
    view('foot', { set: crowdSet, wave: true, vig: 0,
      fit(v) { v.cam.fov = v.w < 800 ? 24 : 14.5; }, look(v, px, py) { aim(v.cam, px * 0.8, 6.2 - py * 0.3, -34, px * 0.4, 9.7, -104); },
      tick(v) { U.uOn.value = clamp((v.t - 0.1) / 1.2); U.uOff.value = 0; U.uTwo.value = 0; U.uAmb.value = 1; U.uSign.value = 0; } }),
  ];
  function aim(c, x, y, z, a, b, d) { c.position.set(x, y, z); c.up.set(0, 1, 0); c.lookAt(a, b, d); }
  $('.about figure').classList.add('wait');

  let q = 1, t = 0, last = 0, mx = -1, my = -1, moved = -9; const fit = () => { for (const v of views) { v.size(q); v.fit?.(v); v.cam.updateProjectionMatrix(); } water?.size(); }; fit(); new ResizeObserver(() => { fit(); wake(); }).observe($('main')); addEventListener('resize', fit);
  water = wave(blue); water.size();

  // the pointer in the hall: follow its ray until it meets the slope of the stands
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = V3(), o = V3(), d = V3();
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; moved = t; }, { passive: true }); addEventListener('pointerdown', (e) => { mx = e.clientX; my = e.clientY; moved = t; for (const v of views) if (v.wave && v.on) touch(v, true); }, { passive: true });
  function touch(v, force) { const r = v.canvas.getBoundingClientRect(), x = (mx - r.left) / r.width, y = (my - r.top) / r.height; if (x < 0 || x > 1 || y < 0 || y > 1) return false; ndc.set(x * 2 - 1, 1 - y * 2); ray.setFromCamera(ndc, v.cam); o.copy(ray.ray.origin); d.copy(ray.ray.direction); for (let i = 0, k = 2; i < 100; i++, k += 1.7) { hit.copy(o).addScaledVector(d, k); const q = hit.z > -78 ? Math.abs(hit.x) : Math.hypot(hit.x, hit.z + 78); if ((q > 27 && hit.y < 1.6 + (q - 27) * 0.62 + (q > 42 ? 2 : 0)) || q > 58 || hit.y < 0) break; }
    if (v.name === 'two' && t - moved > 0.3) return true; if (force || (hit.distanceTo(v.last || o) > 5 && v.t - (v.ripT || -1) > 0.16)) { v.ripT = v.t; v.last = hit.clone(); v.rip[v.ripI = ((v.ripI || 0) + 1) % 8].set(hit.x, hit.y, hit.z, v.t); } return true; }

  const slow = []; let pace = 0, run = 0;
  function tick(now) {
    const raw = now - (last || now); last = now; const dt = Math.min(0.05, raw / 1000); t += dt; let any = false; const e = (r) => 1 - Math.exp(-dt * r);
    if (raw > 0 && raw < 100) { slow.push(raw); if (slow.length > 90) { const m = slow.sort((a, b) => a - b)[45]; slow.length = 0; if (m > 13 && q > 0.6 && t > 3) { if (++pace > 1) { pace = 0; q -= 0.15; fit(); } } else pace = 0; } }
    for (const v of views) { if (!v.on || v.done || !v.x) continue; if (!v.seen) { if (!still && !inView(v.canvas, v.start ?? v.need ?? 0.35) && v.name !== 'hero') { if (v.name !== 'folders') { v.t = 0; } } else v.seen = 1; } any = true; v.t = still ? 30 : v.seen ? v.t + dt : 0; if (still) v.p = 1;
      const r = v.canvas.getBoundingClientRect(), inside = mx >= r.left && mx <= r.right && my >= r.top && my <= r.bottom, gx = inside ? (mx - r.left) / r.width * 2 - 1 : 0, gy = inside ? (my - r.top) / r.height * 2 - 1 : 0; v.px = (v.px || 0) + (gx - (v.px || 0)) * e(4); v.py = (v.py || 0) + (gy - (v.py || 0)) * e(4);
      const h = v.wave && !still && moved > 0 && touch(v, false); v.ptrA += ((h && (v.name !== 'two' || t - moved < 0.5) ? 1 : 0) - v.ptrA) * e(5); if (h) v.ptr.lerp(hit, e(10)); U.uPtr.value.copy(v.ptr); U.uPtrA.value = v.ptrA; U.uRip.value = v.rip; U.uT.value = v.t;
      v.tick(v, dt); if (v.done) continue; v.look(v, v.px, v.py, clamp(-r.top / r.height)); v.cam.updateProjectionMatrix(); v.cam.updateMatrixWorld(); show(...v.set); v.use(); if (v.name === 'folders') files?.pin(); v.draw(); }
    if (blueOn) { water.draw(still ? 20 : t + 20); any = true; }
    run = any && !still ? requestAnimationFrame(tick) : 0; if (!run) last = 0;
  }
  const wake = () => { if (!run) run = requestAnimationFrame(tick); }; let blueOn = false;
  const eye = new IntersectionObserver((es) => { for (const x of es) { if (x.target === blue) blueOn = x.isIntersecting; else { const v = views.find((v) => v.canvas === x.target); v.on = x.isIntersecting; if (!v.on) v.free(); } } wake(); }, { rootMargin: '4% 0px' });
  await compile(views[0].cam); root.classList.add('live'); views.forEach((v) => eye.observe(v.canvas)); eye.observe(blue);
  files = await work(); const f = views.find((v) => v.name === 'folders'); all.push(files.root); f.set.push(files.root); f.fit(f); quads = (id, i) => { f.use(); f.look(f); f.cam.updateMatrixWorld(); const r = f.canvas.getBoundingClientRect(); return files.quad(files.list.find((x) => x.id === id), i)?.map(([x, y]) => [x + r.left, y + r.top]); }; await compile(f.cam); wake();
  window.__a = { views, U };
}
