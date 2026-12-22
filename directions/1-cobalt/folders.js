// Four paper folders. Their pictures are printed with the page's own dots and sharpen into the photo.
const P = '../_shared/photos/', STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const DATA = [
  { name: 'Cape.io', role: 'AI engineering intern, 2026', c1: '#2340B0', c2: '#182E86', fg: '#FFFFFF', ink: '#2340B0', tab: [6, 40], pics: [['cape', 'The Cape.io website']],
    facts: ['AI engineering intern, 2026. A run went from 20 inputs to 10,000, in about 8 seconds instead of 55, at 98 percent accuracy.'], links: [['cape.io', 'https://cape.io']] },
  { name: 'Stacklink', role: 'Co-founder, 2026', c1: '#F5A623', c2: '#D2830C', fg: '#0A0A0A', ink: '#0A0A0A', tab: [6, 40], pics: [['award', 'On stage as first runner-up of the TU/e Contest'], ['stacklink-1', 'Stacklink home page'], ['stacklink-3', 'Stacklink query view'], ['stacklink-4', 'Stacklink watchers view'], ['stacklink-2', 'Stacklink chat view']],
    facts: ['Co-founder, 2026. First runner-up at the TU/e Contest, 3,000 euros. The Gate grant at Kickoff EHV, 2,500 euros.'], links: [['stacklink.nl', 'https://stacklink.nl']] },
  { name: 'Hackathons', role: '2026', c1: '#0A0A0A', c2: '#3C3C3C', fg: '#FFFFFF', ink: '#0A0A0A', tab: [6, 40], pics: [['pitchr', 'Pitchr.live, an AI pitch coach'], ['ai-house', 'Lucas pitching the Weekly Shop Agent']],
    facts: ['Pitchr.live, an AI pitch coach, built in 24 hours at Station F Paris.', 'Weekly Shop Agent, five agents that plan a weekly grocery order. Six hours in Amsterdam, selected to pitch from 80 builders.'], links: [['pitchr.live', 'https://pitchr.live'], ['Weekly Shop Agent', 'https://github.com/LucasDuys/hackaway-grocery-agent']] },
  { name: 'TU Eindhoven', role: 'BSc, 2024 to now', c1: '#B4C4F5', c2: '#8298E0', fg: '#0A0A0A', ink: '#2340B0', tab: [6, 40], pics: [], type: 'Computer Science and Engineering', facts: ['BSc Computer Science and Engineering, 2024 to now.'], links: [] },
];

// one picture, one canvas: a coarse screen that is cut finer from a point until the photo is all there is
function printer(canvas, img, ink, pitchCss) {
  let w = 0, h = 0, p = 0, d = 1, t0, t1, C, R; const x = canvas.getContext('2d'); let now = 0, raf = 0;
  const tones = (c, r) => { const o = document.createElement('canvas'); o.width = c; o.height = r; const y = o.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; const s = Math.max(c / img.width, r / img.height), W = img.width * s, H = img.height * s; y.drawImage(img, (c - W) / 2, 0, W, H); const a = y.getImageData(0, 0, c, r).data, v = new Float32Array(c * r); let lo = 1, hi = 0; for (let i = 0; i < v.length; i++) { v[i] = (.2126 * a[i * 4] + .7152 * a[i * 4 + 1] + .0722 * a[i * 4 + 2]) / 255; lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); } for (let i = 0; i < v.length; i++) v[i] = Math.pow(1 - (v[i] - lo) / Math.max(.2, hi - lo), .85); return v; };
  const size = () => { d = Math.min(devicePixelRatio || 1, 2); const W = Math.round(canvas.clientWidth * d), H = Math.round(canvas.clientHeight * d); if (!W || (W === w && H === h)) return; w = canvas.width = W; h = canvas.height = H; p = Math.max(4, Math.round(pitchCss() * d)); C = Math.ceil(w / p); R = Math.ceil(h / p); t0 = tones(C, R); t1 = tones(C * 2, R * 2); };
  function draw(k, ox = .5, oy = 1) {
    size(); if (!w) return; now = k; const reach = Math.hypot(Math.max(ox, 1 - ox) * w, Math.max(oy, 1 - oy) * h) / .72 + p, r0 = k * reach, r1 = r0 * .72; x.clearRect(0, 0, w, h); if (k >= 1) return; const paper = new Path2D(), dots = new Path2D(), X0 = ox * w, Y0 = oy * h;
    for (let r = 0, i = 0; r < R; r++) for (let c = 0; c < C; c++, i++) { const cx = (c + .5) * p, cy = (r + .5) * p, D = Math.hypot(cx - X0, cy - Y0); if (D < r1) continue; paper.rect(c * p, r * p, p, p);
      if (D < r0) { for (let q = 0; q < 4; q++) { const a = q & 1, b = q >> 1, g = p / 2 * .6 * Math.sqrt(t1[(r * 2 + b) * C * 2 + c * 2 + a]); if (g > .25) { const X = (c + .25 + a / 2) * p, Y = (r + .25 + b / 2) * p; dots.moveTo(X + g, Y); dots.arc(X, Y, g, 0, 7); } } }
      else { const g = p * .6 * Math.sqrt(t0[i]); if (g > .3) { dots.moveTo(cx + g, cy); dots.arc(cx, cy, g, 0, 7); } } }
    x.fillStyle = '#fff'; x.fill(paper); x.fillStyle = ink; x.fill(dots);
  }
  function to(k, ms, ox, oy, delay = 0) { cancelAnimationFrame(raf); if (STILL || !ms) return draw(k, ox, oy); const from = now, t = performance.now() + delay; (function step() { const u = Math.max(0, Math.min(1, (performance.now() - t) / ms)), e = k ? u * u * (3 - 2 * u) : 1 - (1 - u) ** 2; draw(from + (k - from) * e, ox, oy); if (u < 1) raf = requestAnimationFrame(step); })(); }
  return { draw, to };
}

export function initFolders() {
  const host = document.querySelector('#folders'), sheet = document.querySelector('#sheet'), small = () => innerWidth <= 800;
  const pitch = () => (small() ? 4 : Math.max(4, innerWidth / 2560 * 5.4)), loads = [];
  const list = DATA.map((f, i) => {
    const b = el('button', 'folder'); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'sheet'); const n = Math.max(1, f.pics.length);
    b.style.cssText = `--i:${i};--n:${n};--n1:${n === 1 ? 1 : 0};--c1:${f.c1};--c2:${f.c2};--fg:${f.fg};--t0:${f.tab[0]}%;--t1:${f.tab[1]}%`;
    const back = el('span', 'f-back'), cards = el('span', 'cards'), front = el('span', 'f-front'); front.append(el('strong', '', f.name), el('em', '', f.role));
    const prints = []; f.pics.forEach(([src], j) => { const c = el('span', 'card'); c.style.setProperty('--j', j); const im = new Image(); im.alt = ''; im.src = P + src + '.webp'; const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true'); c.append(im, cv); cards.append(c); loads.push(im.decode().then(() => { prints[j] = printer(cv, im, f.ink, pitch); })); });
    if (f.type) { const c = el('span', 'card type', f.type); c.style.setProperty('--j', 0); cards.append(c); }
    b.append(back, cards, front); host.append(b); const o = { f, b, cards, prints, i };
    const fan = (on) => { if (o.on === on || (on && cur === o)) return; o.on = on; b.classList.toggle('fan', on); prints.forEach((p, j) => p.to(on ? 1 : 0, on ? 420 : 300, .5, 1, on ? j * 45 : 0)); };
    b.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && fan(true)); b.addEventListener('pointerleave', () => fan(false)); b.addEventListener('focus', () => b.matches(':focus-visible') && fan(true)); b.addEventListener('blur', () => fan(false));
    b.addEventListener('click', () => { if (cur === o) return hide(); if (small() && !o.on && !STILL) { fan(true); setTimeout(() => show(o), 260); } else show(o); }); o.fan = fan; return o;
  });
  const redraw = () => list.forEach((o) => o.prints.forEach((p) => p.draw(o.on ? 1 : 0))); addEventListener('resize', () => setTimeout(redraw, 200)); Promise.all(loads).then(redraw);

  let cur = null, shots = [], main = 0, box = null, need = 0;
  function slots() { // the chosen picture large, the others in a strip under it; returns places and the height the sheet needs
    const W = innerWidth, sm = small(), m = sm ? 16 : innerWidth * .019, top = sm ? 26 : innerWidth * .03, r0 = box.getBoundingClientRect(), s = box.querySelector('.say').getBoundingClientRect(), n = shots.length, sayB = s.bottom - r0.top; if (!n) { need = sayB + top; return []; }
    const x0 = sm ? m : W * .37, right = sm ? m : m, fw = W - x0 - right, gap = sm ? 8 : m * .4, ar = 1538 / 860, w = Math.min(fw, (sm ? 9e3 : innerHeight * .66) * ar), h = w / ar, y0 = sm ? sayB + 20 : top + W * .042, k = Math.max(1, n - 1), sw = Math.min(w * .3, (w - gap * (k - 1)) / k), sh = sw / ar; let q = 0; const X = W - right - w;
    need = Math.max(sayB, y0 + h + (n > 1 ? gap + sh : 0)) + top; return shots.map((_, i) => i === main ? [X, y0, w, h] : [X + (sw + gap) * q++, y0 + h + gap, sw, sh]);
  }
  const put = (s, r, rot) => { s.e.style.transform = `translate(${r[0]}px,${r[1]}px) scale(${r[2] / s.w},${r[3] / s.h})` + (rot ? ` rotate(${rot}deg)` : ''); };
  function arrange(from) { const r = slots(); shots.forEach((s, i) => { if (!s.w) { s.w = r[main][2]; s.h = r[main][3]; s.e.style.width = s.w + 'px'; s.e.style.height = s.h + 'px'; } if (from) { s.e.style.transition = 'none'; put(s, from[i], (i - (shots.length - 1) / 2) * 4); s.e.offsetWidth; s.e.style.transition = ''; } s.e.style.zIndex = i === main ? 5 : 6; put(s, r[i]); s.e.toggleAttribute('aria-current', i === main); }); sheet.style.height = need + 'px'; }
  function show(o) {
    const had = cur; if (cur) { cur.b.setAttribute('aria-expanded', 'false'); } cur = o; const f = o.f; main = 0; sheet.hidden = false; sheet.style.setProperty('--c1', f.c1); sheet.style.setProperty('--fg', f.fg);
    const from = [...o.cards.children].map((c) => c.getBoundingClientRect()); o.b.setAttribute('aria-expanded', 'true'); o.fan(false); box = el('div', 'in'); const say = el('div', 'say'), h = el('h3', '', f.name); h.tabIndex = -1; say.append(h, ...f.facts.map((t) => el('p', '', t)));
    if (f.links.length) { const l = el('div', 'links'); f.links.forEach(([t, u]) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; l.append(a); }); say.append(l); }
    const x = el('button', 'close', 'Close'); x.type = 'button'; x.onclick = hide;
    shots = f.pics.map(([src, alt], j) => { const e = el('button', 'shot'); e.type = 'button'; e.setAttribute('aria-label', alt); const im = new Image(); im.src = P + src + '.webp'; im.alt = ''; const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true'); e.append(im, cv); const s = { e, im, cv, print: null }; e.onclick = () => { if (main === j) return; main = j; arrange(); s.print?.draw(0); s.print?.to(1, 620, .5, .5, 60); }; return s; });
    box.append(say, x, ...shots.map((s) => s.e)); sheet.replaceChildren(box); const o0 = sheet.getBoundingClientRect(); arrange(STILL || had ? null : from.map((b) => [b.left, b.top - o0.top, b.width, b.height]));
    shots.forEach((s, j) => s.im.decode().then(() => { if (cur !== o) return; s.print = printer(s.cv, s.im, f.c1 === '#F5A623' ? '#0A0A0A' : f.ink, () => Math.max(6, innerWidth / 220)); if (STILL) return s.print.draw(1); s.print.draw(j === main ? 0 : 1); if (j === main) s.print.to(1, 850, .5, .6, 320); }));
    if (!STILL) [...say.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 140 + i * 45, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
    h.focus({ preventScroll: true }); const t = o0.top + scrollY - (small() ? 130 : innerHeight * .3); scrollTo({ top: Math.max(scrollY, t), behavior: STILL ? 'instant' : 'smooth' });
  }
  function hide() { if (!cur) return; const o = cur; cur = null; o.b.setAttribute('aria-expanded', 'false'); sheet.style.height = '0px'; o.b.focus({ preventScroll: true }); o.fan(false); const end = () => { if (!cur) { sheet.hidden = true; sheet.replaceChildren(); shots = []; } }; STILL ? end() : setTimeout(end, 620); }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur) hide(); }); addEventListener('resize', () => { if (cur) { shots.forEach((s) => { s.w = 0; }); arrange(); } });
}
