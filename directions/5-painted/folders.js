// Painted cardboard folders. Hover: the prints fan out and turn into the real pictures. Click: the file opens on a fresh coat.
const S = '../_shared/photos/', $ = (s, e = document) => e.querySelector(s);
const DATA = [
  { id: 'cape', name: 'Cape.io', role: 'AI engineering intern, 2026.', pics: [['cape', 'The Cape.io website']], link: ['cape.io', 'https://cape.io'], more: ['Inputs per run from 20 to 10,000, tokens per run from 190k to 1.2k.'] },
  { id: 'stacklink', name: 'Stacklink', role: 'Co-founder, 2026.', pics: [['award', 'Lucas on stage at the TU/e Contest final, first runner-up'], ['stacklink-1', 'The Stacklink website'], ['stacklink-2', 'Stacklink, a new chat'], ['stacklink-3', 'Stacklink, a query with its table'], ['stacklink-4', 'Stacklink, watchers on a build']], link: ['stacklink.nl', 'https://stacklink.nl'], more: ['First runner-up at the TU/e Contest: 3,000 euros.', 'The Gate grant at Kickoff EHV: 2,500 euros.'] },
  { id: 'hackathons', name: 'Hackathons', role: 'Paris and Amsterdam, 2026.', pics: [['ai-house', 'Lucas pitching the Weekly Shop Agent'], ['pitchr', 'The Pitchr.live website']], links: [['pitchr.live', 'https://pitchr.live'], ['Weekly Shop Agent on GitHub', 'https://github.com/LucasDuys/hackaway-grocery-agent']], more: ['Pitchr.live, an AI pitch coach, built in 24 hours at Station F.', 'Weekly Shop Agent: five agents plan a weekly grocery order. Six hours, selected to pitch from 80 builders.'] },
  { id: 'tue', name: 'TU Eindhoven', role: 'BSc Computer Science and Engineering, 2024 to now.', pics: [['award', 'Lucas on stage at the TU/e Contest final']], more: [] },
];
const FAN = { 1: [[0, -34, 4]], 2: [[-15, -30, -9], [13, -40, 7]], 5: [[-30, -20, -16], [-15, -32, -8], [0, -39, 0], [15, -33, 7], [29, -22, 15]] };
export function folders(stage) {
  const root = $('#folders');
  for (const d of DATA) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'folder'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'open'); const n = d.pics.length;
    b.innerHTML = `<img class="bk" src="img/f-${d.id}.webp" alt="" width="640" height="470">` + d.pics.map(([p], i) => { const [x, y, r] = FAN[n][i]; return `<span class="card" style="--x0:${(i - (n - 1) / 2) * 2.6}%;--y0:${-15 + i * (n > 2 ? 3.2 : 6)}%;--r0:${n === 1 ? -2 : (i - (n - 1) / 2) * (n > 2 ? 2.2 : 4.4)}deg;--x1:${x}%;--y1:${y}%;--r1:${r}deg"><img src="img/p-${p}.webp" alt=""><img class="real" data-src="${S}${p}.webp" alt=""></span>`; }).join('') + `<img class="fr" src="img/f-${d.id}-front.webp" alt="" width="640" height="470"><span class="name"></span>`;
    $('.name', b).textContent = d.name; const real = () => b.querySelectorAll('[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
    b.addEventListener('pointerenter', (e) => { real(); if (e.pointerType === 'mouse') b.classList.add('on'); }); b.addEventListener('pointerleave', () => b.classList.remove('on')); b.addEventListener('focus', real); b.addEventListener('click', () => open(d, b)); root.append(b);
  }
  const panel = $('#open'), file = $('#file'), tone = { cape: ['#CE3E43', 1], stacklink: ['#F6C232', 0], hackathons: ['#5FA3A0', 0], tue: ['#E9DCC3', 0] }; let cur = null;
  function open(d, b) {
    if (cur === b) return shut(); cur?.setAttribute('aria-expanded', 'false'); cur = b; b.setAttribute('aria-expanded', 'true'); b.classList.remove('on'); const links = d.links || (d.link ? [d.link] : []), [color, light] = tone[d.id];
    file.className = 'file' + (light ? ' light' : ''); file.innerHTML = `<div class="txt"><h3 tabindex="-1"></h3><p></p>${d.more.length ? '<ul></ul>' : ''}<div class="go"></div><button class="shut" type="button">Close</button></div><div><figure class="big"><img alt=""></figure>${d.pics.length > 1 ? '<div class="row"></div>' : ''}</div>`;
    $('h3', file).textContent = d.name; $('p', file).textContent = d.role; for (const m of d.more) { const li = document.createElement('li'); li.textContent = m; $('ul', file).append(li); } for (const [t, h] of links) { const a = document.createElement('a'); a.href = h; a.textContent = t; $('.go', file).append(a); }
    const big = $('.big img', file), show = (i) => { const [p, alt] = d.pics[i]; big.src = `${S}${p}.webp`; big.alt = alt; file.querySelectorAll('.row button').forEach((x, k) => x.setAttribute('aria-pressed', k === i)); };
    if (d.pics.length > 1) d.pics.forEach(([p, alt], i) => { const x = document.createElement('button'); x.type = 'button'; x.innerHTML = `<img src="img/p-${p}.webp" alt="">`; x.setAttribute('aria-label', alt); x.addEventListener('click', () => show(i)); $('.row', file).append(x); }); show(0);
    panel.classList.add('on'); $('.shut', file).addEventListener('click', shut); const pic = stage.pics.open; pic.color = color; requestAnimationFrame(() => { pic.free(); pic.ctx.clearRect(0, 0, 1e5, 1e5); pic.play(); const r = root.getBoundingClientRect(); stage.to(scrollY + r.top + Math.max(-r.height * 0.12, r.height + file.offsetHeight + 150 - innerHeight) - (r.height + file.offsetHeight + 150 > innerHeight ? 0 : 0)); });
  }
  function shut() { if (!cur) return; panel.classList.remove('on'); cur.setAttribute('aria-expanded', 'false'); cur.classList.remove('on'); cur.focus({ preventScroll: true }); cur.blur(); cur = null; }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
}
