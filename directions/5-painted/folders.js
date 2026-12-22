// Painted cardboard folders. Hover: the prints fan out and turn into the real pictures. Click: the file opens on a fresh coat.
const S = '../_shared/photos/', $ = (s, e = document) => e.querySelector(s);
const DATA = [
  { id: 'cape', name: 'Cape.io', role: 'AI engineering intern, 2026.', pics: [['cape', 'The Cape.io website']], link: ['cape.io', 'https://cape.io'], more: ['Inputs per run from 20 to 10,000, tokens per run from 190k to 1.2k.'] },
  { id: 'stacklink', name: 'Stacklink', role: 'Co-founder, 2026.', pics: [['award', 'Lucas on stage at the TU/e Contest final, first runner-up'], ['stacklink-1', 'The Stacklink website'], ['stacklink-2', 'Stacklink, a new chat'], ['stacklink-3', 'Stacklink, a query with its table'], ['stacklink-4', 'Stacklink, watchers on a build']], link: ['stacklink.nl', 'https://stacklink.nl'], more: ['First runner-up at the TU/e Contest: 3,000 euros.', 'The Gate grant at Kickoff EHV: 2,500 euros.'] },
  { id: 'hackathons', name: 'Hackathons', role: 'Paris and Amsterdam, 2026.', pics: [['ai-house', 'Lucas pitching the Weekly Shop Agent'], ['pitchr', 'The Pitchr.live website']], links: [['pitchr.live', 'https://pitchr.live'], ['Weekly Shop Agent on GitHub', 'https://github.com/LucasDuys/hackaway-grocery-agent']], more: ['Pitchr.live, an AI pitch coach, built in 24 hours at Station F.', 'Weekly Shop Agent: five agents plan a weekly grocery order. Six hours, selected to pitch from 80 builders.'] },
  { id: 'tue', name: 'TU Eindhoven', role: 'BSc Computer Science and Engineering, 2024 to now.', pics: [['award', 'Lucas on stage at the TU/e Contest final']], more: [] },
];
const FAN = { 1: [[0, -30, 4]], 2: [[-13, -28, -8], [12, -36, 6]], 5: [[-30, -20, -15], [-15, -30, -8], [0, -36, 0], [15, -31, 7], [30, -22, 14]] };
export function folders(stage) {
  const root = $('#folders'), dlg = $('dialog');
  for (const d of DATA) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'folder'; b.setAttribute('aria-haspopup', 'dialog'); const n = d.pics.length;
    b.innerHTML = `<img class="bk" src="img/f-${d.id}.webp" alt="" width="640" height="470">` + d.pics.map(([p], i) => { const [x, y, r] = FAN[n][i]; return `<span class="card" style="--x0:${(i - (n - 1) / 2) * 1.6}%;--y0:${-3 + i * 1.6}%;--r0:${(i - (n - 1) / 2) * 1.1}deg;--x1:${x}%;--y1:${y}%;--r1:${r}deg"><img src="img/p-${p}.webp" alt=""><img class="real" data-src="${S}${p}.webp" alt=""></span>`; }).join('') + `<img class="fr" src="img/f-${d.id}-front.webp" alt="" width="640" height="470"><span class="name"></span>`;
    $('.name', b).textContent = d.name; const real = () => b.querySelectorAll('[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
    b.addEventListener('pointerenter', (e) => { real(); if (e.pointerType === 'mouse') b.classList.add('on'); }); b.addEventListener('pointerleave', () => b.classList.remove('on')); b.addEventListener('focus', real); b.addEventListener('click', () => open(d, b)); root.append(b);
  }
  let last = null, busy = false;
  function open(d, b) {
    if (busy) return; busy = true; last = b; const links = d.links || (d.link ? [d.link] : []);
    dlg.innerHTML = `<div class="file"><div class="copy"><h3 id="ft" tabindex="-1" data-t></h3><div class="txt" data-t><p></p>${d.more.length ? '<ul></ul>' : ''}<div class="go"></div><button class="shut" type="button">Close</button></div></div><div class="pics" data-t><figure class="big"><img alt=""></figure>${d.pics.length > 1 ? '<div class="row"></div>' : ''}</div></div>`;
    $('h3', dlg).textContent = d.name; $('p', dlg).textContent = d.role; for (const m of d.more) { const li = document.createElement('li'); li.textContent = m; $('ul', dlg).append(li); } for (const [t, h] of links) { const a = document.createElement('a'); a.href = h; a.textContent = t; $('.go', dlg).append(a); }
    const big = $('.big img', dlg), show = (i) => { const [p, alt] = d.pics[i]; big.src = `${S}${p}.webp`; big.alt = alt; dlg.querySelectorAll('.row button').forEach((x, k) => x.setAttribute('aria-pressed', k === i)); };
    if (d.pics.length > 1) d.pics.forEach(([p, alt], i) => { const x = document.createElement('button'); x.type = 'button'; x.innerHTML = `<img src="img/p-${p}.webp" alt="">`; x.setAttribute('aria-label', alt); x.addEventListener('click', () => show(i)); $('.row', dlg).append(x); }); show(0);
    b.classList.remove('on'); dlg.showModal(); $('h3', dlg).focus({ preventScroll: true }); $('.shut', dlg).addEventListener('click', shut);
    stage.paintOver({ ground: stage.ground(), out: stage.parts(stage.cur), inn: [...dlg.querySelectorAll('[data-t]')], seed: 7, after: () => { busy = false; } });
  }
  function shut() { if (busy || !dlg.open) return; busy = true; stage.paintOver({ ground: stage.ground(), out: [...dlg.querySelectorAll('[data-t]')], inn: stage.parts(stage.cur), seed: 8, after: () => { dlg.close(); busy = false; last?.focus({ preventScroll: true }); } }); }
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
}
