// Recall, played by the visitor. Two small scenes on the stage screen.
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const CHATS = [
  { who: 'Mila', was: [['in', 'Found a room with a whiteboard'], ['out', 'Perfect, that’s all we need']], says: 'Are we still on for Thursday? I can do 10 or 2.', out: ['2 works, see you there', 'Still on. 10 is better for me, my afternoon is full', 'Yes! Let’s do 2, I’ll bring the printouts'] },
  { who: 'Tom', was: [['out', 'Send it over whenever it’s ready'], ['in', 'Sent! It’s four pages']], says: 'Did you get a chance to look at my draft?', out: ['Just read it. The opening is strong, I’d cut the second page', 'Reading it tonight, you’ll have my notes before 9', 'Yes, on the train. Really good, two small comments coming now'] },
  { who: 'Noor', was: [['in', 'Table is booked for eight'], ['out', 'Nice, looking forward to it']], says: 'We’re six for dinner on Saturday. Any allergies?', out: ['None here, I’ll bring dessert', 'All good on my side! What time?', 'No allergies. Can I bring someone? Then we’re seven'] },
  { who: 'Sam', was: [['out', 'Merged, thanks for the review'], ['in', 'Good. Pulling it now']], says: 'The build is red again, did you touch the config?', out: ['That was me, rolling it back now', 'Not me, but give me ten minutes and I’ll find it', 'Yes, sorry. Fix is up, can you check it?'] },
  { who: 'Eva', was: [['in', 'Thanks for helping me move!'], ['out', 'Anytime. The couch was the best part']], says: 'Do you still have my bike key?', out: ['Yes! It’s on my desk, come by after 5', 'I do, sorry. I’ll drop it off tonight', 'Found it in my jacket. Coffee tomorrow and you get it back'] },
];
const W = 'https://en.wikipedia.org/wiki/';
const ASKS = [['Summarise ', 'that page I saw yesterday', 'Overview effect', 'Overview_effect'], ['Send Mila ', 'the pasta recipe from Monday', 'Cacio e pepe', 'Cacio_e_pepe'], ['Find me something like ', 'the lamp I looked at last week', 'Anglepoise lamp', 'Anglepoise_lamp'], ['Explain ', 'that pattern I saw this morning', 'Moiré pattern', 'Moir%C3%A9_pattern']];
const SEEN = ['Golden hour', 'Cacio e pepe', 'Snooker', 'Overview effect', 'Anglepoise lamp', 'Moiré pattern', 'Eurostile'];

export function recall({ on, still, tap }) { // on(): 'a', 'b' or '' , which scene is on screen
  const a = $('#ra'), log = $('.log', a), box = $('textarea', a), send = $('.write button', a), doug = $('.doug', a), opt = $('.opt', a); let c = -1, last = -1, busy = 0, mood = '';
  const face = (m, ms) => { if (m === mood) return; mood = m; doug.src = `../_shared/doug/${m}.svg`; clearTimeout(face.t); if (ms) face.t = setTimeout(() => { mood = ''; look(); }, ms); };
  let dx = 0; const look = () => { if (mood !== 'happy') face(dx < -0.12 ? 'left' : dx > 0.12 ? 'right' : 'ahead'); };
  addEventListener('pointermove', (e) => { if (on() !== 'a') return; const r = doug.getBoundingClientRect(); dx = (e.clientX - r.left - r.width / 2) / innerWidth; look(); }, { passive: true });
  ['left', 'right', 'happy'].forEach((k) => { new Image().src = `../_shared/doug/${k}.svg`; });
  const grow = () => { box.style.height = 'auto'; box.style.height = box.scrollHeight + 'px'; };
  function next() { c = (c + 1) % CHATS.length; last = -1; $('.who', a).textContent = CHATS[c].who; log.textContent = ''; CHATS[c].was.forEach(([k, x]) => say(x, k)); say(CHATS[c].says, 'in'); }
  function say(text, cls) { const li = document.createElement('li'); li.className = cls; li.textContent = text; log.append(li); while (log.children.length > 4) log.firstElementChild.remove(); }
  function write() {
    let i; do { i = Math.floor(Math.random() * CHATS[c].out.length); } while (i === last); last = i; const text = CHATS[c].out[i], id = ++busy; box.value = ''; send.disabled = true; face('ahead'); tap?.(0);
    if (still) { box.value = text; send.disabled = false; grow(); face('happy', 1600); return; } const t0 = performance.now(), ms = 240;
    (function step(n) { if (id !== busy) return; const k = Math.min(1, (n - t0) / ms); box.value = text.slice(0, Math.ceil(text.length * k)); grow(); if (k < 1) return requestAnimationFrame(step); send.disabled = false; face('happy', 1800); })(t0);
  }
  $('.write', a).addEventListener('submit', (e) => { e.preventDefault(); const v = box.value.trim(); if (!v) return; busy++; say(v, 'out'); box.value = ''; grow(); send.disabled = true; setTimeout(next, 1300); });
  box.addEventListener('input', () => { busy++; send.disabled = !box.value.trim(); grow(); }); box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('.write', a).requestSubmit(); } });
  opt.addEventListener('click', () => { press(opt); write(); }); next();

  const b = $('#rb'), ask = $('input', b), mirror = $('.mirror', b), seen = $('.seen', b), tabs = $$('.tab', b), out = $('output', b); let q = -1, n = 0, wait = 0, typing = 0, done = false;
  SEEN.forEach((t) => { const li = document.createElement('li'); li.innerHTML = '<i></i><b></b><span>en.wikipedia.org</span>'; $('b', li).textContent = t; seen.append(li); });
  const RX = /\b(that|the)\b.*\b(yesterday|monday|week|morning|saw|looked|read)\b.*$/i, LINK = /https:\/\/\S+/;
  const paint = () => { const v = ask.value, m = v.match(LINK) || v.match(RX); mirror.textContent = ''; if (!m) { mirror.textContent = v; return; } const k = document.createElement(LINK.test(v) ? 'u' : 'mark'); k.textContent = m[0]; mirror.append(v.slice(0, m.index), k, v.slice(m.index + m[0].length)); mirror.scrollLeft = ask.scrollLeft; };
  function ready(first) { q = (q + 1) % ASKS.length; done = false; n = 0; tabs.forEach((k) => k.classList.remove('lit')); $$('li', seen).forEach((l) => l.className = ''); const text = ASKS[q][0] + ASKS[q][1], id = ++typing; if (still || first) { ask.value = text; return paint(); } const t0 = performance.now(); (function step(x) { if (id !== typing) return; const k = Math.min(1, (x - t0) / 420); ask.value = text.slice(0, Math.ceil(text.length * k)); paint(); if (k < 1) requestAnimationFrame(step); })(t0); }
  ask.addEventListener('input', () => { typing++; n = 0; done = false; tabs.forEach((k) => k.classList.remove('lit')); paint(); }); ask.addEventListener('scroll', () => { mirror.scrollLeft = ask.scrollLeft; });
  $('.ask', b).addEventListener('submit', (e) => { e.preventDefault(); if (done) ready(); });
  function find() { // the second Tab: the page leaves the row of things seen and becomes the link
    const m = ask.value.match(RX); if (!m) return; const own = ASKS.find((x) => m[0].toLowerCase().includes(x[1].toLowerCase())) || ASKS[Math.floor(Math.random() * ASKS.length)], li = $$('li', seen).find((l) => $('b', l).textContent === own[2]); done = true; tap?.(1);
    ask.value = ask.value.slice(0, m.index) + W + own[3]; paint(); out.textContent = own[2] + ', ' + W + own[3]; $$('li', seen).forEach((l) => l.className = l === li ? 'hit' : 'dim');
    const u = $('u', mirror); if (!still && li && u) { const A = li.getBoundingClientRect(), B = u.getBoundingClientRect(), P = b.getBoundingClientRect(), k = b.offsetWidth / P.width, g = li.cloneNode(true); g.className = 'ghost'; Object.assign(g.style, { left: (A.left - P.left) * k + 'px', top: (A.top - P.top) * k + 'px', width: li.offsetWidth + 'px' }); b.append(g);
      g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(B.left - A.left) * k}px, ${(B.top - A.top - A.height * 0.3) * k}px) scale(.6)`, opacity: 1, offset: 0.8 }, { transform: `translate(${(B.left - A.left) * k}px, ${(B.top - A.top - A.height * 0.1) * k}px) scale(.3)`, opacity: 0 }], { duration: 340, easing: 'cubic-bezier(.3,.7,.1,1)' }).onfinish = () => g.remove(); u.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: 380 }); }
  }
  function count() { n++; tabs[Math.min(n, 2) - 1].classList.add('lit'); press(tabs[Math.min(n, 2) - 1]); if (n === 1) $$('li', seen).forEach((l, i) => { if (!still) l.animate([{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], { duration: 260, delay: i * 26, easing: 'ease-out' }); }); if (n >= 2) find(); }
  tabs.forEach((k) => k.addEventListener('click', () => { if (done) return ready(); if (!RX.test(ask.value)) return ready(); count(); })); ready(true);

  const press = (k) => { k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 110); };
  addEventListener('keydown', (e) => {
    if ($('#open').open) return;
    if (e.code === 'AltRight' && !e.repeat && on() === 'a') { e.preventDefault(); opt.classList.add('down'); write(); }
    if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && on() === 'b' && !done && RX.test(ask.value)) {
      const f = document.activeElement; if (f !== ask && f !== document.body && f !== null) return; // only with the prompt, never for people walking through the page
      e.preventDefault(); clearTimeout(wait); if (f !== ask) { ask.focus({ preventScroll: true }); ask.setSelectionRange(ask.value.length, ask.value.length); }
      const from = n; count(); if (from === 0) wait = setTimeout(() => { if (n !== 1) return; n = 0; tabs[0].classList.remove('lit'); if (f === ask) tabs[0].focus({ preventScroll: true }); }, 650); // one Tab alone moves on, as anywhere else
    }
  });
  addEventListener('keyup', (e) => { if (e.code === 'AltRight') { opt.classList.remove('down'); if (on() === 'a') e.preventDefault(); } });
  return { again() { ready(); } };
}
