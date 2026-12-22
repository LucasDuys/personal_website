// A year of GitHub, live: every block is one contribution. They fall and stack into the days, and the number above counts the ones that have landed.
const $ = (s) => document.querySelector(s), box = $('.busy'), year = $('.year'), cv = $('.year canvas'), pick = $('.year input'), tag = $('.day'), num = $('.busy .n'), c = cv.getContext('2d');
const css = getComputedStyle(document.documentElement).getPropertyValue('--blue'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, WAVE = 70;
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }), ease = (v) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
let days = [], bars = [], drawn = calm ? 1 : 0, at = -1, run = 0;   // bars: the counts on screen, on their way to days
let mx = -1, lift = 0, loop = 0, last = 0, begun = false, drops = [];   // the pointer in days, how far the wave under it has risen, and blocks that are falling right now
const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
function wake() { if (!loop && !calm) { last = performance.now(); loop = requestAnimationFrame(live); } }
function live(now) {   // runs only while something moves
  if (begun) drawn = Math.min(1, drawn + Math.min(50, Math.max(0, now - last)) / 3000); last = now; loop = 0; const goal = at >= 0 && mx >= 0 ? 1 : 0; lift += (goal - lift) * .16; if (Math.abs(goal - lift) < .004) lift = goal; drops = drops.filter((d) => now - d.t < d.ms); draw(now); if (lift !== goal || drops.length || (begun && drawn < 1)) loop = requestAnimationFrame(live);
}

function draw(now = performance.now()) {
  if (!days.length) return; const N = days.length, k = Math.min(devicePixelRatio, 3), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k), top = tag.offsetHeight * k * 1.25;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } else c.clearRect(0, 0, W, H);
  const step = W / N, gap = step < 2.6 * k ? 0 : step * .3, max = Math.max(...bars), LIFT = 14 * k, unit = (H - top - LIFT) / max, seam = unit > 2.6 * k ? Math.max(1, Math.round(k * .5)) : 0;
  const rest = days.findLastIndex(([, n]) => n), i = at < 0 ? rest : at, front = drawn * (N + WAVE); let sum = 0;
  c.fillStyle = css;
  bars.forEach((n, d) => {
    const g = Math.min(1, Math.max(0, (front - d) / WAVE)), x = Math.round(d * step), w = Math.max(1, Math.round((d + 1) * step - gap) - x); if (!g) return;
    const near = lift ? Math.exp(-(((d - mx) / 9) ** 2)) * lift : 0, rise = near * LIFT; let tip = H;
    c.globalAlpha = 1 - .62 * lift * (1 - Math.max(near, d === at ? 1 : 0));
    if (!n) { c.fillStyle = '#c9c9cd'; c.fillRect(x, H - k, w, k); c.fillStyle = css; }
    else if (g === 1) { sum += n; const h = Math.max(3 * k, n * unit); tip = H - h - rise; c.fillRect(x, tip, w, h); }   // the day has landed: one bar
    else for (let b = 0; b < n; b++) {   // still falling: one block per contribution, the lowest first
      const f = g * 1.6 - (b / n) * .6 - hash(d * 57 + b) * .12, t = Math.min(1, Math.max(0, f / .88)); if (!t) continue; const y = H - (b + 1) * unit, e = t * t; if (t === 1) sum++; const v = y - H * 1.05 * (1 - e); if (v < -unit) continue;
      c.globalAlpha = t < 1 ? Math.min(1, Math.max(0, v / (top * 1.6))) : 1; c.fillRect(x, v, w, Math.max(k, unit - seam)); if (t === 1) tip = Math.min(tip, y);
    }
    for (const o of drops) if (o.d === d) { const t = Math.max(0, (now - o.t) / o.ms), y = H - Math.max(3 * k, n * unit); c.globalAlpha = 1; c.fillRect(x, (y + 2 * k) * t * t - unit * 2, w, Math.max(2 * k, unit)); }
    if (d === i && g === 1) { c.globalAlpha = 1; c.fillStyle = '#c9c9cd'; c.fillRect(Math.round(x + w / 2 - k / 2), top * .9, k, Math.max(0, tip - top * .9 - 4 * k)); c.fillStyle = css; }
  });
  num.textContent = Math.round(sum).toLocaleString('en-US'); tag.style.opacity = front - i >= WAVE ? 1 : 0;
  const words = `${days[i][1]} ${i === N - 1 ? 'today' : 'on ' + date.format(new Date(days[i][0]))}`; if (tag.textContent !== words) tag.textContent = words; if (at < 0) pick.value = i; pick.setAttribute('aria-valuetext', words);
  const f = (i + .5) / N; tag.style.transform = `translateX(${f * cv.clientWidth - f * tag.offsetWidth}px)`;
}
function reach(off) {   // once half the chart is in view the year plays by itself, one time
  if (begun || calm || !days.length) return; const r = cv.getBoundingClientRect(); if (r.top + off + r.height * .5 < innerHeight) { begun = true; wake(); }
}
async function load() {
  const r = await fetch('/api/commits').catch(() => {}); if (!r?.ok) return; const { total, days: next } = await r.json(), from = bars, same = days[0]?.[0] === next[0][0], t0 = performance.now(), id = ++run;
  if (same && !calm && drawn === 1) next.forEach(([, n], d) => { for (let b = 0; b < Math.min(24, n - days[d][1]); b++) drops.push({ d, t: t0 + b * 110, ms: 620 }); });
  days = next; pick.max = days.length - 1; $('.busy h2').setAttribute('aria-label', total.toLocaleString('en-US') + ' contributions'); box.hidden = false; reach(0);
  (function grow(now) { const e = same && !calm ? ease((now - t0 - 500) / 1400) : 1; bars = days.map(([, n], i) => (e < 1 ? from[i] + (n - from[i]) * e : n)); if (!loop) draw(now); if (e < 1 && id === run) requestAnimationFrame(grow); })(t0); if (drops.length) wake();
}
const show = (i, x = i) => { if (i === at && x === mx) return; at = i; if (i >= 0) mx = x; if (calm) { lift = i < 0 ? 0 : 1; draw(); } else wake(); };
pick.oninput = () => show(+pick.value); pick.onblur = () => show(-1);
year.onpointermove = (e) => { if (e.pointerType !== 'mouse') return; const r = year.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * days.length; show(Math.min(days.length - 1, Math.max(0, Math.floor(x))), x - .5); pick.value = at; };
year.onpointerleave = (e) => { if (e.pointerType === 'mouse') show(-1); };
addEventListener('glide', (e) => reach(e.detail));
new ResizeObserver(draw).observe(cv); load(); setInterval(() => { if (!document.hidden) load(); }, 3e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
