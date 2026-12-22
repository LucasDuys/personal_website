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

export function initFolders(app) {
  const host = document.querySelector('#folders'), dlg = document.querySelector('#open'), work = document.querySelector('#work'), small = () => innerWidth <= 800;
  const pitch = () => (small() ? 4 : Math.max(4, innerWidth / 2560 * 5.4)), loads = [];
  const list = DATA.map((f, i) => {
    const b = el('button', 'folder'); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); const n = Math.max(1, f.pics.length);
    b.style.cssText = `--i:${i};--n:${n};--n1:${n === 1 ? 1 : 0};--c1:${f.c1};--c2:${f.c2};--fg:${f.fg};--t0:${f.tab[0]}%;--t1:${f.tab[1]}%`;
    const back = el('span', 'f-back'), cards = el('span', 'cards'), front = el('span', 'f-front'); front.append(el('strong', '', f.name), el('em', '', f.role));
    const prints = []; f.pics.forEach(([src, alt], j) => { const c = el('span', 'card'); c.style.setProperty('--j', j); const im = new Image(); im.alt = ''; im.src = P + src + '.webp'; const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true'); c.append(im, cv); cards.append(c); loads.push(im.decode().then(() => { prints[j] = printer(cv, im, f.ink, pitch); })); });
    if (f.type) { const c = el('span', 'card type', f.type); c.style.setProperty('--j', 0); cards.append(c); }
    b.append(back, cards, front); host.append(b); const o = { f, b, cards, prints, i };
    const fan = (on) => { if (o.on === on) return; o.on = on; b.classList.toggle('fan', on); prints.forEach((p, j) => p.to(on ? 1 : 0, on ? 420 : 300, .5, 1, on ? j * 45 : 0)); };
    b.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && fan(true)); b.addEventListener('pointerleave', () => fan(false)); b.addEventListener('focus', () => b.matches(':focus-visible') && fan(true)); b.addEventListener('blur', () => fan(false));
    b.addEventListener('click', () => { if (small() && !o.on && !STILL) { fan(true); setTimeout(() => show(o), 260); } else show(o); }); o.fan = fan; return o;
  });
  const redraw = () => list.forEach((o) => o.prints.forEach((p) => p.draw(o.on ? 1 : 0))); addEventListener('resize', () => setTimeout(redraw, 200));
  const ready = Promise.all(loads).then(redraw);

  let cur = null, shots = [], main = 0;
  function slots() { // the chosen picture as large as the sheet allows, the others in a strip under it
    const W = innerWidth, H = dlg.clientHeight || innerHeight, u = parseFloat(getComputedStyle(host).paddingLeft) || 16, m = small() ? 16 : u, n = shots.length, sb = dlg.querySelector('.say').getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(dlg.querySelector('h2')); const say = { top: sb.top, bottom: sb.bottom, right: Math.max(sb.right, rg.getBoundingClientRect().right) }; if (!n) return [];
    const x0 = small() ? m : say.right + m, fw = W - x0 - m, gap = m * .4, top = small() ? say.bottom + m : say.top, strip = n > 1 ? (small() ? 54 : Math.min(H * .15, (fw - gap * (n - 2)) / (n - 1) * .56)) : 0, room = H - top - m - (strip ? strip + gap : 0);
    const ar = 1538 / 860, w = Math.min(fw, room * ar), h = w / ar, y0 = top, sw = strip * ar; let k = 0;
    return shots.map((s, i) => i === main ? [W - m - w, y0, w, h] : [W - m - w + (sw + gap) * k++, y0 + h + gap, sw, strip]);
  }
  const put = (s, r) => { s.e.style.transform = `translate(${r[0]}px,${r[1]}px) scale(${r[2] / s.w},${r[3] / s.h})`; };
  function arrange(first) { const r = slots(); shots.forEach((s, i) => { if (!s.w) { s.w = r[main][2]; s.h = r[main][3]; s.e.style.width = s.w + 'px'; s.e.style.height = s.h + 'px'; } if (first) { put(s, first[i]); s.e.style.transform += ` rotate(${s.rot}deg)`; s.e.offsetWidth; } s.e.style.zIndex = i === main ? 5 : 6; put(s, r[i]); s.e.toggleAttribute('aria-current', i === main); s.e.setAttribute('aria-label', s.alt); }); }
  function show(o) {
    if (cur) return; cur = o; const f = o.f, box = o.b.getBoundingClientRect(), d = app.dpr(); main = 0;
    dlg.replaceChildren(); const say = el('div', 'say'), h = el('h2', f.name.length > 10 ? 'long' : '', f.name); h.id = 'open-name'; say.append(h, ...f.facts.map((t) => el('p', '', t)));
    if (f.links.length) { const l = el('div', 'links'); f.links.forEach(([t, u]) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; l.append(a); }); say.append(l); }
    const x = el('button', 'close', 'Close'); x.type = 'button'; x.onclick = hide;
    shots = f.pics.map(([src, alt], j) => { const e = el('button', 'shot'); e.type = 'button'; const im = new Image(); im.src = P + src + '.webp'; im.alt = ''; const cv = el('canvas'); e.append(im, cv); const s = { e, alt, rot: 0, print: null, im, cv }; e.onclick = () => { if (main === j) return; main = j; arrange(); s.print?.draw(0); s.print?.to(1, 620, .5, .5, 60); }; return s; });
    dlg.append(say, x, ...shots.map((s) => s.e));
    const from = [...o.cards.children].map((c) => { const b = c.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }), rots = shots.map((_, j) => (j - (shots.length - 1) / 2) * 4);
    dlg.showModal(); document.documentElement.style.overflow = 'hidden'; const origin = [(box.left + box.width / 2) * d, (box.top + box.height * .8) * d];
    if (!STILL) { work.classList.add('away'); app.overlay(origin); app.ring(...origin, .8); [...say.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 220 + i * 50, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' })); }
    shots.forEach((s, j) => { s.rot = rots[j]; }); arrange(STILL ? null : from); shots.forEach((s, j) => { s.im.decode().then(() => { if (cur !== o) return; s.print = printer(s.cv, s.im, f.ink, () => Math.max(6, innerWidth / 200)); if (STILL) s.print.draw(1); else { s.print.draw(j === main ? 0 : 1); if (j === main) s.print.to(1, 900, .5, .6, 420); } }); });
    x.focus({ preventScroll: true });
  }
  function hide() {
    if (!cur) return; const o = cur, d = app.dpr(); document.documentElement.style.overflow = '';
    const done = () => { dlg.close(); dlg.replaceChildren(); cur = null; o.fan(false); o.b.focus({ preventScroll: true }); };
    if (STILL) return done();
    app.close([innerWidth / 2 * d, innerHeight * d]); work.classList.remove('away'); dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).onfinish = (e) => { done(); e.target.cancel(); };
  }
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); hide(); }); addEventListener('resize', () => { if (cur) { shots.forEach((s) => { s.w = 0; }); arrange(); } });
  return {
    ready,
    composite(W, H) { // the four front pictures as one tone map, so the field prints them before the folders rise around them
      const q = Math.min(1, 1280 / W), c = document.createElement('canvas'); c.width = W * q; c.height = H * q; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); const k = q * app.dpr();
      list.forEach((o) => { const card = o.cards.firstElementChild, im = card.querySelector('img'), b = card.getBoundingClientRect(); if (!im) { x.fillStyle = '#999'; x.fillRect(b.left * k, b.top * k, b.width * k, b.height * k); return; } const s = Math.max(b.width / im.naturalWidth, b.height / im.naturalHeight); x.save(); x.beginPath(); x.rect(b.left * k, b.top * k, b.width * k, b.height * k); x.clip(); x.filter = 'contrast(1.5)'; x.drawImage(im, (b.left + (b.width - im.naturalWidth * s) / 2) * k, b.top * k, im.naturalWidth * s * k, im.naturalHeight * s * k); x.restore(); });
      return c;
    },
  };
}
