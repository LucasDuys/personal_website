// Two small working scenes. Everything on the laptop's screen is plain html.
const $ = (s, e = document) => e.querySelector(s);
const CHATS = [
  { who: 'Noor', msgs: [['hey! new build is up'], ['nice, trying it tonight', 1], ['did you get to try the new onboarding?'], ['be honest, I can take it']], replies: ['yes, went through it twice last night. second screen is great, first one asks too much before I know what it does', 'did it this morning! love the second half. I would cut the first screen completely', 'honest answer: I got stuck on step one, then it was smooth. can show you where, 5 min?'], then: ['ha ok, cutting it. when can you look again?'], next: ['tomorrow before ten works, send me the link', 'tonight if you push it before nine', 'as soon as it is up, just ping me'] },
  { who: 'Milan', msgs: [['good news'], ['tell me', 1], ['we have a pitch slot on thursday'], ['who does the demo, you or me?']], replies: ['me, I know where it breaks. you take the questions?', 'I will do it live, no slides. you open, I click', 'let me take the demo, you are better at the start'], then: ['deal. do we have a backup if the wifi dies?'], next: ['yes, a recording on my laptop, and I will test it wednesday', 'I will record the whole flow tomorrow, then we are safe', 'my phone as hotspot, and a recording if that dies too'] },
  { who: 'Mam', msgs: [['how was the train'], ['on time for once', 1], ['did you eat something today?'], ['and are you home on sunday']], replies: ['yes! pasta, a real one. sunday I am home, I will bring dessert', 'I did, promise. sunday yes, around four?', 'working on it now. sunday for sure, tell papa I want a rematch'], then: ['good. bring laundry too, I know you'], next: ['you know me too well', 'one bag. ok, two bags', 'I was going to ask, thank you'] },
];
const PAGES = [
  { q: 'Use the layout from that page I saw yesterday', url: 'fieldnotes.example/six-column-poster', title: 'Six column poster grid', when: 'yesterday 16:12' },
  { q: 'Summarise that page I saw yesterday about sleep and memory', url: 'nightdesk.example/sleep-and-memory', title: 'What sleep does to memory', when: 'yesterday 22:47' },
  { q: 'Book the place from that page I saw yesterday', url: 'huisjes.example/cabin-by-the-lake', title: 'Cabin by the lake, 4 people', when: 'yesterday 13:05' },
];
export function recall(stage) {
  const list = $('#msgs'), draft = $('#draft'), who = $('#who'), opt = $('#opt'), form = $('#reply'), prompt = $('#prompt'), found = $('#found'), tab = $('#tab'), dougs = [...document.querySelectorAll('.doug')];
  const say = (text, me, fresh) => { const li = document.createElement('li'); li.textContent = text; li.className = (me ? 'me' : '') + (fresh ? ' new' : ''); list.append(li); };
  let c = 0, round = 0, used = -1, typing = 0, waiting = 0;
  const show = () => { list.replaceChildren(); who.textContent = CHATS[c].who; CHATS[c].msgs.forEach(([m, me]) => say(m, me)); round = 0; used = -1; draft.value = ''; };
  const type = (el, text, end) => { clearInterval(typing); if (stage.still.matches) { el.value = text; end?.(); return; } let i = 0; el.value = ''; typing = setInterval(() => { i = Math.min(text.length, i + 3); el.value = text.slice(0, i); if (i === text.length) { clearInterval(typing); end?.(); } }, 12); };
  const face = (f) => { for (const d of dougs) if (d.dataset.f !== f) { d.dataset.f = f; d.src = `../_shared/doug/${f}.svg`; } }; let happy = 0; const smile = () => { face('happy'); clearTimeout(happy); happy = setTimeout(() => { happy = 0; face('ahead'); }, 1600); };
  const press = (k) => { k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 110); };
  function reply() { press(opt); if (waiting) return; const set = round ? CHATS[c].next : CHATS[c].replies; used = (used + 1) % set.length; type(draft, set[used], smile); }
  form.addEventListener('submit', (e) => { e.preventDefault(); const text = draft.value.trim(); if (!text || waiting) return; clearInterval(typing); say(text, true, true); draft.value = ''; used = -1; waiting = setTimeout(() => { waiting = 0; if (!round) { round = 1; CHATS[c].then.forEach((m) => say(m, false, true)); } else { c = (c + 1) % CHATS.length; show(); } }, 900); });
  draft.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  const mac = $('.mac'), here = () => { const r = mac.getBoundingClientRect(); return r.top < innerHeight * 0.75 && r.bottom > innerHeight * 0.3; };
  addEventListener('keydown', (e) => { if (e.code === 'AltRight' && here()) { e.preventDefault(); if (!e.repeat) { opt.classList.add('down'); reply(); } } });
  opt.addEventListener('click', reply); show();

  let p = 0, first = 0; const fill = () => { prompt.value = PAGES[p].q; found.replaceChildren(); prompt.dataset.done = ''; };
  function find() { const page = PAGES[p]; if (/that (page|article|site)|yesterday/i.test(prompt.value)) prompt.value = prompt.value.replace(/that (page|article|site)( I saw)?( yesterday)?/i, page.url); else prompt.value = prompt.value.trimEnd() + ' ' + page.url; prompt.dataset.done = '1'; const li = document.createElement('div'); li.className = 'new'; li.textContent = page.title; const w = document.createElement('span'); w.textContent = page.when; li.append(w); found.replaceChildren(li); p = (p + 1) % PAGES.length; smile(); }
  // two quick Tabs find the page; one Tab still moves on, half a second later
  addEventListener('keydown', (e) => { if (e.key !== 'Tab' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || !here()) return; const a = document.activeElement; if (a !== prompt && a !== document.body) return; if (a === prompt && prompt.dataset.done) return; e.preventDefault(); press(tab); if (first) { clearTimeout(first); first = 0; if (prompt.dataset.done) fill(); find(); return; } first = setTimeout(() => { first = 0; (a === prompt ? tab : prompt).focus(); }, 420); });
  tab.addEventListener('click', () => { if (prompt.dataset.done) fill(); press(tab); setTimeout(() => { press(tab); find(); }, stage.still.matches ? 0 : 190); });
  prompt.addEventListener('input', () => { if (prompt.dataset.done && /that page|yesterday/i.test(prompt.value)) { prompt.dataset.done = ''; found.replaceChildren(); } });
  fill();
  addEventListener('pointermove', (e) => { if (happy || !here()) return; const r = dougs[0].getBoundingClientRect(); if (r.width) { const d = e.clientX - (r.left + r.width / 2); face(d < -r.width ? 'left' : d > r.width ? 'right' : 'ahead'); } }, { passive: true });
}
