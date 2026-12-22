import { THREE, U, V3, clamp, ss, mix, start, resize, render, camera, scene, pin, compile, size } from './core.js';
import { crowd, bowl, floor, beams, signs, NAME, OFF, TWO } from './arena.js';
import { relief } from './him.js';
import { columns, pieces } from './journey.js';
import { wall } from './wall.js';
import { frame, fly, sample, MARK, END, EYE } from './path.js';

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const still = document.documentElement.classList.contains('still');
const SCREENS = END + 1; let vh = innerHeight, vw = innerWidth;

function layout() {
  vh = $('#hall').clientHeight || innerHeight; vw = innerWidth; $('main').style.height = SCREENS * vh + 'px';
  for (const e of $$('section')) { e.style.top = e.dataset.at * vh + 'px'; e.style.height = (+e.dataset.len + 1) * vh + 'px'; if (e === $('#now')) e.style.height = 2.3 * vh + 'px'; }
}

async function boot() {
  const canvas = $('#hall'); start(canvas); layout();
  await Promise.all([document.fonts.load('800 100px Anybody', 'Lucas'), document.fonts.load('250 100px Anybody', 'Building')]);
  let q = 1; frame(vw < vh); resize(vw, vh, q);
  bowl(); floor(); const people = crowd(), light = beams(), sign = signs(); sign.root.position.set(-8.6, 11.0, -30); $('.sign h1').style.fontSize = NAME.px + 'px'; $('.sign p').style.fontSize = OFF.px + 'px';
  const back = await relief({ map: 'img/back.webp', nmap: 'img/back-n.webp', w: 850, h: 1056, lo: -49.4, hi: 172, scale: 0.73 / 1056, neck: [-0.03, 0.135, -0.03, 0] });
  back.grp.position.set(0, 3.06 - back.tall / 2, 0); back.u.uLa.value.setRGB(1.0, 0.50, 0.05); back.u.uLb.value.setRGB(0.30, 0.52, 1.0); back.u.uKey.value.setRGB(0.30, 0.42, 0.75); back.u.uFill.value = 0.55;
  back.grp.rotation.y = -0.2; const cols = columns(), pic = await pieces(), screen = wall();
  const world = { people, light, sign, back, cols, pic, screen }; window.__w = world;

  let s = scrollY / vh, last = performance.now(), t = 0, px = 0, py = 0, tx = 0, ty = 0, moved = -9, ripT = 0, ripI = 0; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = V3(), old = V3();
  const born = performance.now();
  addEventListener('pointermove', (e) => { tx = e.clientX / vw * 2 - 1; ty = e.clientY / vh * 2 - 1; moved = t; }, { passive: true });
  addEventListener('pointerdown', (e) => { tx = e.clientX / vw * 2 - 1; ty = e.clientY / vh * 2 - 1; moved = t; wave(true); }, { passive: true });
  addEventListener('resize', () => { layout(); frame(vw < vh); resize(vw, vh, q); });

  // where the pointer touches the stands: march the ray to the slope of the bowl
  const o = V3(), d = V3();
  function touch() {
    ndc.set(tx, -ty); ray.setFromCamera(ndc, camera); o.copy(ray.ray.origin); d.copy(ray.ray.direction);
    for (let i = 0, k = 2; i < 90; i++, k += 1.8) { hit.copy(o).addScaledVector(d, k); const zc = -78, r = hit.z > zc ? Math.abs(hit.x) : Math.hypot(hit.x, hit.z - zc); if (r > 27 && hit.y < 1.6 + (r - 27) * 0.62 + (r > 42 ? 2 : 0)) return true; if (r > 60) return true; if (hit.y < 0) return true; } return true;
  }
  function wave(force) { touch(); if (!force && hit.distanceTo(old) < 5) return; if (!force && t - ripT < 0.16) return; ripT = t; old.copy(hit); U.uRip.value[ripI++ % 8].set(hit.x, hit.y, hit.z, t); }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; U.uT.value = t; const goal = clamp(scrollY / vh, 0, END); const s0 = s; s += (goal - s) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - s) < 0.0002) s = goal;
    const speed = Math.abs(s - s0) / Math.max(dt, 0.001); const k = 1 - Math.exp(-dt * 5); px += (tx - px) * k; py += (ty - py) * k;
    const age = (now - born) / 1000, intro = clamp(age / 1.5);
    fly(camera, s, t, px, py, 1);
    U.uOn.value = intro; const out = ss(0.95, 1.75, s) - ss(11.7, 12.5, s); U.uOff.value = out;
    const power = (age > 0.25 ? (age < 0.9 ? (Math.sin(age * 71) * Math.sin(age * 37) > -0.1 ? 0.9 : 0.15) : 1) : 0) * (1 - ss(0.92, 1.12, s) * (Math.sin(s * 170) > 0.2 && s < 1.1 ? 0.6 : 1)); U.uSign.value = power;
    if (t - moved < 2.5) wave(false); U.uPtr.value.lerp(hit, 1 - Math.exp(-dt * 10)); U.uPtrA.value += ((moved > 0 ? 1 : 0) - U.uPtrA.value) * k;
    light.tick(t, intro * mix(1, 0.35, out));
    // him
    back.grp.visible = s < 1.3; if (back.grp.visible) { back.u.uBr.value = Math.sin(t * 1.35); back.u.uYaw.value += (-px * 0.20 - back.u.uYaw.value) * k * 0.6; back.u.uPitch.value += (py * 0.07 - back.u.uPitch.value) * k * 0.6; const g = power; back.u.uLa.value.setRGB(0.12 + 2.1 * g, 0.18 + 0.82 * g, 0.42 - 0.34 * g); }
    sign.root.visible = s < 2; document.body.classList.toggle('on', s > 0.9); 
    if (s < 1.3) pin($('.sign'), sign.face, sign.S, -NAME.W * sign.S / 2, NAME.H * sign.S / 2);
    // what is on the way; nothing is drawn that cannot be seen
    const cv = s > 1.7 && s < 6.2; cols.all.forEach((m) => m.visible = cv); cols.k.uGrow.value = ss(2.3, 3.7, s) * (1 - ss(5.6, 6.1, s));
    const far = s > 3.9 && s < 7.9; pic.run.visible = s > 1.2 && s < 7.2; pic.lines.visible = s > 4.2 && s < 6.95; pic.lu.uHead.value = mix(0, 1.02, clamp((s - 4.55) / 1.75)); pic.lu.uK.value = 1 - ss(6.45, 6.88, s);
    pic.m.visible = s > 5.3 && s < 8.3; pic.u.uShow.value = clamp((s - 5.5) / 0.85); const hit6 = 1 - clamp(camera.position.distanceTo(EYE) / 1.6); pic.u.uHit.value = ss(0, 1, hit6); pic.u.uFar.value = ss(7.6, 8.3, s) * 1.5;
    screen.u.uGlow.value = ss(3.6, 4.6, s) * mix(0.16, 1, ss(7.2, 8.2, s)) * mix(1, 0.5, ss(10.3, 11, s)) * (1 - ss(11.7, 12.3, s)); screen.root.visible = screen.fl.visible = s > 3.6 && s < 12.6;
    render(); requestAnimationFrame(tick);
  }
  window.__to = (x) => { scrollTo(0, x * vh); s = x; };
  await compile(); requestAnimationFrame(tick);
}
layout(); boot();
