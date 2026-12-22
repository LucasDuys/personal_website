// A year of GitHub, live: one bar a day, and the number above is the sum of the bars drawn so far.
const $ = (s) => document.querySelector(s), box = $('.busy'), year = $('.year'), cv = $('.year canvas'), pick = $('.year input'), tag = $('.day'), num = $('.busy .n'), c = cv.getContext('2d');
const css = getComputedStyle(document.documentElement).getPropertyValue('--blue'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, WAVE = 70;
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }), ease = (v) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
let days = [], bars = [], drawn = calm ? 1 : 0, at = -1, run = 0;   // bars: the counts on screen, on their way to days

function draw() {
  if (!days.length) return; const N = days.length, k = Math.min(devicePixelRatio, 3), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k), top = tag.offsetHeight * k * 1.25;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } else c.clearRect(0, 0, W, H);
  const step = W / N, gap = step < 2.6 * k ? 0 : step * .3, max = Math.max(...bars), up = (i) => ease((drawn * (N + WAVE) - i) / WAVE);
  const rest = days.findLastIndex(([, n]) => n), i = at < 0 ? rest : at; let sum = 0;
  bars.forEach((n, d) => {
    const g = up(d), x = Math.round(d * step), w = Math.max(1, Math.round((d + 1) * step - gap) - x), h = Math.max(n ? 3 * k : 0, (H - top) * n / max * g); sum += n * g; if (!g) return;
    c.globalAlpha = at < 0 || d === at ? 1 : .3; c.fillStyle = n ? css : '#c9c9cd'; c.fillRect(x, H - (n ? h : k), w, n ? h : k);
    if (d === i) { c.globalAlpha = 1; c.fillStyle = '#c9c9cd'; c.fillRect(Math.round(x + w / 2 - k / 2), top * .9, k, Math.max(0, H - h - top * .9 - 4 * k)); }
  });
  num.textContent = Math.round(sum).toLocaleString('en-US'); tag.style.opacity = up(i) > 0 ? 1 : 0;
  const words = `${days[i][1]} ${i === N - 1 ? 'today' : 'on ' + date.format(new Date(days[i][0]))}`; if (tag.textContent !== words) tag.textContent = words; if (at < 0) pick.value = i; pick.setAttribute('aria-valuetext', words);
  const f = (i + .5) / N; tag.style.transform = `translateX(${f * cv.clientWidth - f * tag.offsetWidth}px)`;
}
function reach(off) {   // drawn once, never undrawn
  if (drawn === 1 || !days.length) return; const f = Math.min(1, Math.max(0, (innerHeight * 1.22 - cv.getBoundingClientRect().bottom - off) / (innerHeight * .34))); if (f > drawn) { drawn = f; draw(); }
}
async function load() {
  const r = await fetch('/api/commits').catch(() => {}); if (!r?.ok) return; const { total, days: next } = await r.json(), from = bars, same = days[0]?.[0] === next[0][0], t0 = performance.now(), id = ++run;
  days = next; pick.max = days.length - 1; $('.busy h2').setAttribute('aria-label', total.toLocaleString('en-US') + ' contributions'); box.hidden = false; reach(0);
  (function grow(now) { const e = same && !calm ? ease((now - t0) / 1400) : 1; bars = days.map(([, n], i) => (e < 1 ? from[i] + (n - from[i]) * e : n)); draw(); if (e < 1 && id === run) requestAnimationFrame(grow); })(t0);
}
const show = (i) => { if (i !== at) { at = i; draw(); } };
pick.oninput = () => show(+pick.value); pick.onblur = () => show(-1);
year.onpointermove = (e) => { if (e.pointerType !== 'mouse') return; const r = year.getBoundingClientRect(); show(Math.min(days.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * days.length)))); pick.value = at; };
year.onpointerleave = (e) => { if (e.pointerType === 'mouse') show(-1); };
addEventListener('glide', (e) => reach(e.detail));
new ResizeObserver(draw).observe(cv); load(); setInterval(() => { if (!document.hidden) load(); }, 3e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
