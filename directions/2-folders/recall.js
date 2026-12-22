// Recall, played: right Option writes the reply, Tab Tab finds the page. Names and pages are invented.
const $ = (s) => document.querySelector(s);
const TALKS = [
  ['Noor', '#F4C3C2', ['Are we still on for tomorrow?', 'And which of the two decks did we pick?'], ['Yes, 10:00 works. The short deck, the one that opens with the drawing.', 'Still on. Go with the short one, I moved the drawing to the front last night.', 'Yes! Short deck. The long one stays in the folder in case they ask.']],
  ['Milan', '#CFC0F0', ['Hey, what was that place with the good noodles called?'], ['Found it back: Kumo, the one with the green door. Go before seven or you will queue.', 'Kumo, green door. You liked number 12, I took the cold ones.', 'It was Kumo. Want me to book for Thursday? Four of us, right?']],
  ['Ines', '#BFD9EE', ['The test run failed again.', 'Did you change anything last night?'], ['Yes, one thing: the timeout went from 30 to 10. Putting it back now, run it again in five.', 'That was me, sorry. I cut the timeout. Reverting it now.', 'Only the timeout. If it still fails after I put it back, call me and we look together.']],
  ['Papa', '#F5A623', ['What time does your train get in on Friday?'], ['18:42, platform 5. I will bring the cheese you asked for.', '18:42. No need to wait inside, I will walk to the car.', 'At 18:42 if it is on time. I will text you from the last stop.']],
  ['Sanne', '#FBE8B5', ['Loved the talk! Could you send the slide with the two mistakes?'], ['Thank you! Sending it now. The second mistake is the one I still make.', 'Glad you liked it. Here it is, with the drawing I skipped on stage.', 'On its way. Tell me which of the two you recognise, I am collecting them.']],
];
const PAGES = [
  ['Sum up ', 'that page I saw yesterday', ' in three lines.', 'The quiet case for paper'],
  ['Plan a weekend around ', 'that cabin I saw on Sunday', '.', 'Cabin 9, by the lake'],
  ['Cook something from ', 'that recipe I saw last week', ' for four.', 'Slow tomato, fast pasta'],
  ['Compare ', 'that chair I saw this morning', ' with mine.', 'Oak chair, second hand'],
  ['Explain ', 'that article I read on Monday', ' to a ten year old.', 'Why ice is slippery'],
];
const REF = /that [\w' -]*?\b(saw|read|opened|watched|found|had open)\b( (yesterday|today|this morning|last \w+|on \w+|earlier))?/i;

export function recall({ tapOption, tapTab, reduced }) {
  const a = $('#side-a'), log = a.querySelector('.chat'), box = a.querySelector('textarea'), form = a.querySelector('form'), ask = $('.ask'), said = $('#side-b [role=status]'), doug = [...document.querySelectorAll('.doug img')];
  let talk = -1, take = 0, timers = [], glad = 0, side = '', armed = 0, page = -1, typed = false;
  const face = (i) => doug.forEach((d, k) => d.classList.toggle('on', k === i)); face(1);
  const later = (f, ms) => { const t = setTimeout(f, reduced ? 0 : ms); timers.push(t); return t; };
  const write = (put, text, ms, done) => { if (reduced) { put(text); done?.(); return; } const t0 = performance.now(); const go = () => { const k = Math.min(1, (performance.now() - t0) / ms); put(text.slice(0, Math.ceil(text.length * k))); k < 1 ? timers.push(requestAnimationFrame(go)) : done?.(); }; go(); };
  const say = (t, me) => { const p = document.createElement('p'); p.textContent = t; if (me) p.className = 'me'; log.append(p); while (log.children.length > 6) log.firstChild.remove(); };
  const next = () => { talk = (talk + 1) % TALKS.length; const [name, tone, lines] = TALKS[talk]; a.querySelector('header b').textContent = name; a.querySelector('.av').style.background = tone; log.replaceChildren(); lines.forEach((l, i) => later(() => say(l), 260 * i)); };
  const full = () => form.classList.toggle('full', !!box.value.trim());
  const smile = () => { glad = performance.now() + 1700; face(3); };
  const option = () => { tapOption(); if (box.dataset.busy) return; const r = TALKS[talk][3]; const t = r[take++ % r.length]; box.dataset.busy = 1; write((s) => { box.value = s; full(); }, t, 210, () => { delete box.dataset.busy; smile(); }); };
  form.addEventListener('submit', (e) => { e.preventDefault(); const t = box.value.trim(); if (!t) return; say(t, true); box.value = ''; full(); later(next, 1500); });
  box.addEventListener('input', full); box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });

  // prompt
  const mark = () => { // underline the phrase Recall can find
    if (ask.querySelector('.chip,u')) return; const t = ask.textContent, m = t.match(REF); if (!m) return; const at = m.index, sel = getSelection(), end = ask.contains(sel.anchorNode);
    const u = document.createElement('u'); u.textContent = m[0]; ask.replaceChildren(t.slice(0, at), u, t.slice(at + m[0].length) || ' '); if (end) caret(); };
  const caret = () => { const r = document.createRange(); r.selectNodeContents(ask); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  const fill = () => { page = (page + 1) % PAGES.length; const [x, y, z] = PAGES[page]; ask.textContent = ''; armed = 0; typed = true; write((s) => { ask.textContent = s; }, x + y + z, 620, mark); };
  const found = () => { const u = ask.querySelector('u'); if (!u) return; const own = PAGES.find((p) => p[1] === u.textContent); const c = document.createElement('span'); c.className = 'chip'; c.contentEditable = 'false'; c.textContent = own ? own[3] : PAGES[(page + 2) % PAGES.length][3]; u.replaceWith(c); said.textContent = 'Link added: ' + c.textContent; armed = 0; smile(); if (document.activeElement === ask) caret(); };
  const tab = () => { tapTab(); const u = ask.querySelector('u'); if (!u) { if (ask.querySelector('.chip') || !ask.textContent.trim()) fill(); return; } if (armed && performance.now() - armed < 1600) return found(); armed = performance.now(); u.classList.add('armed'); };
  ask.addEventListener('input', () => { const u = ask.querySelector('u'); if (u && !REF.test(u.textContent)) { u.replaceWith(u.textContent); ask.normalize(); caret(); } armed = 0; mark(); });
  ask.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  ask.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });

  $('#key-option').addEventListener('click', option); $('#key-tab').addEventListener('click', tab);
  let leave = 0;
  addEventListener('keydown', (e) => {
    if (side === 'a' && e.key === 'Alt' && !e.repeat && !e.ctrlKey) { e.preventDefault(); option(); }
    if (side === 'b' && e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const here = document.activeElement; if (here !== ask && here !== document.body) return; const u = ask.querySelector('u'); if (!u) return; // nothing to find: Tab is just Tab
      e.preventDefault(); if (here !== ask) { ask.focus({ preventScroll: true }); caret(); } tab(); clearTimeout(leave);
      if (ask.querySelector('u')) leave = setTimeout(() => { u.classList.remove('armed'); armed = 0; if (here === ask && document.activeElement === ask) $('#key-tab').focus({ preventScroll: true }); }, 700); // a single Tab moves on
    } });
  next();
  return { side(s) { if (s === side) return; side = s; a.inert = s !== 'a'; $('#side-b').inert = s !== 'b'; $('#key-option').inert = s !== 'a'; $('#key-tab').inert = s !== 'b'; if (s === 'b' && !ask.textContent) later(fill, 350); },
    look(x) { if (performance.now() > glad) face(x < -.22 ? 0 : x > .22 ? 2 : 1); } };
}
