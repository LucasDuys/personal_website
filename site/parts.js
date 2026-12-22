// Recall to try, and the folders that open.
const $ = (s, e = document) => e.querySelector(s), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const T = [ { who: 'Mila', in: ['found a place near the station', 'are you free thursday? 10 or 2'], out: ['2 works, see you there', 'thursday 2 is good, ill be there', 'yess 2 please'] },
  { who: 'Noor', in: ['Could you send me the slides from your talk?', 'I want to show them to my team'], out: ['Of course, I will send them tonight', 'Sure, you get them this evening'] },
  { who: 'Sam', in: ['bro did you see the new build', 'be honest'], out: ['just tried it, way faster now', 'saw it, the first screen is so good'] } ];
let n = 0, busy = false; const chat = $('.chat'), log = $('.log', chat), box = $('textarea', chat), send = $('form button', chat), doug = $('.doug', chat), recall = $('#recall'), opt = $('[data-k=opt]'), tab = $('[data-k=tab]');
const say = (t, me) => { const s = document.createElement('span'); s.textContent = t; if (me) s.className = 'me'; log.append(s); while (log.children.length > 6) log.firstChild.remove(); };
const scene = async () => { const c = T[n % 3]; $('.bar b', chat).textContent = c.who; log.textContent = ''; for (const t of c.in) { say(t); await wait(260); } };
const sync = () => { send.disabled = !box.value.trim(); }; box.oninput = sync; sync(); scene();
async function write() { if (busy) return; busy = true; const c = T[n % 3], t = c.out[Math.floor(Math.random() * c.out.length)]; box.value = ''; for (let i = 0; i < t.length; i += 2) { box.value = t.slice(0, i + 2); await wait(12); } doug.src = 'happy.svg'; sync(); busy = false; }
$('form', chat).onsubmit = async (e) => { e.preventDefault(); const t = box.value.trim(); if (!t || busy) return; say(t, true); box.value = ''; sync(); n++; await wait(1700); doug.src = 'ahead.svg'; scene(); };
box.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('form', chat).requestSubmit(); } };
const tap = (k) => { k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 150); }, seen = () => { const r = recall.getBoundingClientRect(); return r.top < innerHeight * .7 && r.bottom > innerHeight * .3; };
opt.onclick = () => { tap(opt); write(); };
addEventListener('keydown', (e) => { if (e.code === 'AltRight' && !e.repeat && seen()) { e.preventDefault(); tap(opt); write(); } });

const Q = [['Make my next slide look like ', 'halftone posters, Swiss Style archive'], ['Plan a weekend from ', 'three days in Lisbon by tram'], ['Explain ', 'why the sky is dark at night'] ]; let q = 0, hits = 0, last = 0;
const prompt = $('.prompt'), pre = $('.pre'), mark = $('mark'), ask = () => { pre.textContent = Q[q % 3][0]; mark.textContent = 'that page I saw yesterday'; mark.className = ''; hits = 0; }; ask();
function press() { tap(tab); if (mark.className) { q++; ask(); return; } const t = performance.now(); hits = t - last < 900 ? hits + 1 : 1; last = t; if (hits >= 2) { mark.textContent = Q[q % 3][1]; mark.className = 'got'; mark.animate([{ opacity: .2, transform: 'translateY(.2em)' }, { opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); } }
tab.onclick = press; prompt.onkeydown = (e) => { if (e.key === 'Tab' && !e.shiftKey && !mark.className) { e.preventDefault(); press(); } };   // once the link is there, Tab moves on as usual

const W = { cape: ['Cape.io', [['AI engineering intern, 2026.', 'One run went from 20 inputs to 10,000, in about 8 seconds instead of 55, at 98 percent accuracy. Tokens per run went from 190k to 1.2k.', ['cape.io', 'https://cape.io']], ['cape.jpg']]],
  stacklink: ['Stacklink', [['A project, 2026.', 'A knowledge layer for AI agents. Every answer shows its sources and stays within what the person asking may see.', 'First runner-up at the TU/e Contest, 3,000 euros. The Gate grant at Kickoff EHV, 2,500 euros.', ['stacklink.nl', 'https://stacklink.nl']], ['award.jpg', 'stacklink-1.jpg', 'stacklink-2.jpg', 'stacklink-3.jpg', 'stacklink-4.jpg']]],
  hack: ['Hackathons', [['Pitchr.live, a pitch coach. Built from zero in 24 hours at Station F in Paris.', ['pitchr.live', 'https://pitchr.live']], ['pitchr.jpg']], [['Weekly Shop Agent. Five agents plan the weekly groceries. Six hours in Amsterdam, selected to pitch from 80 builders.', ['See the code', 'https://github.com/LucasDuys/hackaway-grocery-agent']], ['pitch.jpg']]],
  tue: ['TU Eindhoven', [['BSc Computer Science and Engineering, 2024 to now.'], []]] };
const dlg = $('dialog'), inn = $('.in');
document.querySelectorAll('.fo').forEach((b) => { b.onclick = () => { const [title, ...parts] = W[b.dataset.f]; inn.innerHTML = `<h2>${title}</h2>` + parts.map(([ps, is]) => `<article><div>${ps.map((p) => Array.isArray(p) ? `<p><a href="${p[1]}">${p[0]}</a></p>` : `<p>${p}</p>`).join('')}</div><div class="imgs">${is.map((i) => `<img src="${i}" alt="${title}">`).join('')}</div></article>`).join(''); dlg.showModal(); dlg.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }; });
dlg.onclose = () => { document.documentElement.style.overflow = ''; }; $('.x').onclick = () => dlg.close(); dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
