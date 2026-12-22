// Recall, played by the visitor. Two small scenes: a reply on one tap of Option, a page on two taps of Tab.
const TALK = [
  ['Did you get home okay? And are we still cooking on Thursday?', ['Home safe. Thursday is on, I’ll make the noodles.', 'Yes and yes. Come at seven, I’ll have the noodles going.', 'Just got in. Thursday works, you pick the music.']],
  ['Noor wants to come too, is that fine?', ['Of course. Tell Noor seven, there’s enough for everyone.', 'More people, more noodles. Bring Noor.', 'Sure! I’ll get one more chair.']],
  ['Which recipe was it, the one you showed me last week?', ['The sesame one with the cucumber. I’ll send you the page.', 'Sesame noodles, the quick one. Page is on its way.', 'That cold sesame one. Skip the peanuts, trust me.']],
  ['Should I bring anything?', ['Just yourself. Okay, and maybe ice.', 'Something cold to drink and we’re set.', 'Dessert, if you pass that bakery again.']],
];
const ASKS = [
  ['Compare our plan with that page I saw yesterday', 'How small teams price software', 'northnotes.example'],
  ['Book the place from that page I saw yesterday', 'A quiet cabin near the lake', 'cabins.example'],
  ['Write to the author of that page I saw yesterday', 'Notes on learning to draw', 'ines-sketches.example'],
];
export function recall({ keys, shown, still, wake }) {
  const $ = (s) => document.querySelector(s), chat = $('#chat'), thread = $('.thread'), written = $('.written'), pen = $('.pen'), send = $('.send'), doug = $('.doug'), say = $('#chat .hid');
  let at = 0, last = -1, text = '', job = 0, busy = false, happy = 0; const chatOn = () => shown(chat, 0.45), askOn = () => shown($('#ask'), 0.7);
  const tapKey = (i, held = 150) => { keys[i].goal = 1; wake(); clearTimeout(keys[i].t); if (held) keys[i].t = setTimeout(() => { keys[i].goal = 0; wake(); }, held); };
  const look = (n) => { const src = `../_shared/doug/${n}.svg`; if (!doug.src.endsWith(n + '.svg')) doug.src = src; };
  for (const n of ['left', 'right', 'happy']) new Image().src = `../_shared/doug/${n}.svg`;
  addEventListener('pointermove', (e) => { if (performance.now() < happy || !chatOn()) return; const r = doug.getBoundingClientRect(), d = e.clientX - r.left - r.width / 2; look(d < -r.width ? 'left' : d > r.width ? 'right' : 'ahead'); }, { passive: true });
  const add = (t, me) => { const li = document.createElement('li'); li.textContent = t; if (me) li.className = 'me'; li.classList.add('new'); thread.append(li); while (thread.children.length > 5) thread.firstChild.remove(); };
  add('That walk was a good idea.'); add('Right? We should do it more often.', true); add(TALK[0][0]);
  function write() {
    if (busy) return; let k; do k = Math.floor(Math.random() * 3); while (k === last); last = k; text = TALK[at][1][k]; const t0 = performance.now(), my = ++job, box = written.parentNode; send.disabled = false; say.textContent = text; happy = t0 + 1600; look('happy');
    if (still) { written.textContent = text; return; } pen.classList.add('w');
    const step = (t) => { if (my !== job) return; const n = Math.min(text.length, Math.ceil((t - t0) / 1000 * 170)); written.innerHTML = '<u></u><s></s>'; const [u, s] = written.children; u.textContent = text.slice(0, n); s.textContent = text.slice(n); const r = [...u.getClientRects()].pop(), b = box.getBoundingClientRect(); if (r) pen.style.transform = `translate(${r.right - b.left}px, ${r.bottom - b.top - r.height * 0.18}px)`; n < text.length ? requestAnimationFrame(step) : pen.classList.remove('w'); }; requestAnimationFrame(step);
  }
  send.addEventListener('click', () => { if (send.disabled) return; job++; pen.classList.remove('w'); add(text, true); written.textContent = ''; text = ''; send.disabled = true; at = (at + 1) % TALK.length; last = -1; busy = true; setTimeout(() => { add(TALK[at][0]); busy = false; }, 850); });
  $('#option').addEventListener('pointerdown', () => tapKey(0, 0)); addEventListener('pointerup', () => { if (keys[0].goal) { keys[0].goal = 0; wake(); } }); $('#option').addEventListener('click', () => { tapKey(0); write(); });
  let alone = false; // the visitor's own key: a tap of Option on its own, not a shortcut
  addEventListener('keydown', (e) => { if (e.key === 'Alt') { if (!e.repeat) { alone = true; if (chatOn()) { keys[0].goal = 1; e.preventDefault(); } } } else alone = false; });
  addEventListener('keyup', (e) => { if (e.key !== 'Alt') return; keys[0].goal = 0; if (alone && chatOn()) { e.preventDefault(); write(); } alone = false; }); addEventListener('blur', () => { keys[0].goal = 0; alone = false; });

  // Tab Tab
  const prompt = $('.prompt'), tell = $('#ask .hid'), PHRASE = /that page i saw yesterday/i; let n = 0, first = 0, wait = 0, typing = 0, found = false;
  function type(quick) { const my = ++typing, t = ASKS[n % ASKS.length][0]; found = false; if (quick || still) { prompt.textContent = t; return; } prompt.textContent = ''; let i = 0; const go = () => { if (my !== typing) return; prompt.textContent = t.slice(0, ++i); if (i < t.length) setTimeout(go, 16); }; go(); }
  function find() { typing++; const [t, title, host] = ASKS[n % ASKS.length]; let now = prompt.textContent; if (!PHRASE.test(now)) now = t; const [a, b] = now.split(PHRASE); prompt.textContent = a; const s = document.createElement('span'); s.className = 'link'; s.contentEditable = 'false'; s.innerHTML = '<b></b><span></span>'; s.firstChild.textContent = title; s.lastChild.textContent = host; prompt.append(s, b || ''); found = true; tell.textContent = `Found: ${title}, ${host}`; }
  function tap() { tapKey(1); const t = performance.now(); if (found) { n++; type(); first = 0; return true; } if (t - first < 650) { first = 0; find(); return true; } first = t; return false; }
  $('#tab').addEventListener('click', tap);
  const onward = () => { const all = [...document.querySelectorAll('a[href], button:not(:disabled), [contenteditable]')].filter((e) => e.checkVisibility({ visibilityProperty: true })), i = all.indexOf(prompt); all[i + 1]?.focus(); };
  addEventListener('keydown', (e) => { // one Tab still moves on: only a second one, quickly after, asks for the page
    if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey || !askOn() || found) return; const f = document.activeElement; if (f !== document.body && f !== prompt) return;
    e.preventDefault(); if (e.repeat) return; clearTimeout(wait); if (!tap()) wait = setTimeout(onward, 660);
  });
  prompt.addEventListener('keydown', (e) => { if (e.key === 'Escape') prompt.blur(); }); type(true);
  if (!still) { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); if (!found) type(); } }, { threshold: 0.6 }); o.observe($('#ask')); }
}
