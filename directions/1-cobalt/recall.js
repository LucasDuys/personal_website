// Two working scenes. Right Option writes a reply; Tab Tab turns "that page I saw yesterday" into its link.
const $ = (s) => document.querySelector(s);
const CHATS = [
  { who: 'Noor', in: ['Are we still on for Saturday?', 'I have to give the restaurant a number.'], re: ['Yes, count me in. Make it four, Sam is coming too.', 'Still on! Four of us, and seven works best for me.', 'Definitely. Put us down for four, I will book the train tonight.'], end: 'Perfect, booked.' },
  { who: 'Milan', in: ['Second version of the poster is in the folder.', 'Did you get to look at it?'], re: ['Just did. The blue one wins, but make the date twice as big.', 'Yes! Much better than the first. Only the date is still hard to read.', 'This morning, yes. Go with the blue and give the title more room.'], end: 'On it.' },
  { who: 'Eva', in: ['The landlord can do Thursday at nine or Friday after six.', 'What do I tell him?'], re: ['Friday after six please, I am on a train Thursday morning.', 'Take Friday. Six thirty, and I will bring the papers.', 'Friday! On Thursday I am not back before noon.'], end: 'Told him. See you Friday.' },
];
const PAGES = [
  { t: 'Halftone', u: 'en.wikipedia.org/wiki/Halftone', on: /print|dot|photo|page|picture/i },
  { t: 'Cobalt blue', u: 'en.wikipedia.org/wiki/Cobalt_blue', on: /blue|colou?r|paint/i },
  { t: 'Tagetes', u: 'en.wikipedia.org/wiki/Tagetes', on: /flower|garden|plant|marigold|orange/i },
];
const PROMPTS = [['Explain how newspapers print a photo, use ', 'that page I saw yesterday', 0], ['Pick a second colour to go with ', 'that blue I was reading about', 1], ['What can I plant next to ', 'that orange flower from last week', 2]];
const PHRASE = /\b(that|the|this)\s+(\w+\s+){0,3}?(page|article|site|thing|post|link|blue|colou?r|flower|picture|photo|one)\b[^.,?!\n]*/i;

export function initRecall(app) {
  const { STILL, prints: P } = app, seen = (el, k = .5) => { const b = el.getBoundingClientRect(); return b.top < innerHeight * (1 - k * .5) && b.bottom > innerHeight * k * .5; }, chat = $('.chat'), pad = $('.prompt'), msgs = $('#msgs'), draft = $('#draft'), send = $('#reply button'), who = $('#who'), opt = $('#opt'), ask = $('#ask'), find = $('#recall'), tabs = [$('#tab1'), $('#tab2')], dougs = [$('#doug'), $('#doug2')];
  let c = 0, used = [], busy = false, typing = 0, pressed = false, happy = 0, invite = 1.2;
  const act = { opt: { v: 0, s: 0, to: 0, off: 0 }, t1: { v: 0, s: 0, to: 0, off: 0 }, t2: { v: 0, s: 0, to: 0, off: 0 } };
  const later = (f, ms) => setTimeout(f, ms), ping = (p, el, a) => { if (!P) return; const b = el.getBoundingClientRect(); app.ring(p, ...app.local(p, b.left + b.width / 2, b.top + b.height / 2), a); };
  const say = (t, me) => { const li = document.createElement('li'); li.textContent = t; if (me) li.className = 'me'; msgs.append(li); };
  const open = () => { const k = CHATS[c]; used = []; who.textContent = k.who; msgs.replaceChildren(); k.in.forEach((t, i) => i && !STILL ? later(() => CHATS[c] === k && say(t), 220) : say(t)); draft.value = ''; send.disabled = true; busy = false; };
  const hit = (a, ms) => { a.to = 1; a.off = performance.now() + ms; if (STILL) { a.v = 1; paint(); later(() => { a.to = a.v = 0; paint(); }, ms); } };
  const face = (n) => dougs.forEach((d) => { if (d.dataset.f !== n) { d.dataset.f = n; d.src = `../_shared/doug/${n}.svg`; } });
  const smile = () => { happy = performance.now() + 1500; face('happy'); };

  function write() {
    hit(act.opt, 130); ping(P?.opt, opt, 1.1); pressed = true; if (busy) return;
    const k = CHATS[c]; if (used.length === k.re.length) used = [used.at(-1)]; const left = k.re.filter((r) => !used.includes(r)), r = left[Math.floor(Math.random() * left.length)]; used.push(r);
    const id = ++typing; send.disabled = false; if (STILL) { draft.value = r; smile(); return; }
    const t0 = performance.now(); (function step() { if (id !== typing) return; const n = Math.min(r.length, Math.ceil((performance.now() - t0) / 240 * r.length)); draft.value = r.slice(0, n); if (n < r.length) requestAnimationFrame(step); else smile(); })();
  }
  opt.addEventListener('click', write);
  addEventListener('keydown', (e) => { if (e.code === 'AltRight' && !e.repeat && seen(chat)) { e.preventDefault(); write(); } });
  draft.addEventListener('input', () => { typing++; send.disabled = busy || !draft.value.trim(); });
  draft.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!send.disabled) $('#reply').requestSubmit(); } });
  $('#reply').addEventListener('submit', (e) => { e.preventDefault(); const t = draft.value.trim(); if (!t || busy) return; busy = true; typing++; say(t, true); draft.value = ''; send.disabled = true; const k = CHATS[c]; later(() => say(k.end), 750); later(() => { c = (c + 1) % CHATS.length; open(); }, 2600); });
  open();

  // ---- Tab, Tab
  let p = 0, linked = false, lastTab = -1e9;
  const prompt = () => { const [a, m] = PROMPTS[p]; ask.replaceChildren(a, Object.assign(document.createElement('mark'), { textContent: m })); linked = false; };
  function link() {
    const text = ask.textContent, m = text.match(PHRASE), at = m ? m.index : text.length, len = m ? m[0].length : 0, words = m ? m[0] : text;
    const hitP = PAGES.slice(1).find((x) => x.on.test(words)) || PAGES[0], a = document.createElement('a'); a.href = 'https://' + hitP.u; a.target = '_blank'; a.rel = 'noopener'; a.contentEditable = 'false'; a.textContent = hitP.t; a.append(Object.assign(document.createElement('small'), { textContent: hitP.u }));
    const before = text.slice(0, at), after = text.slice(at + len); ask.replaceChildren(before + (at && !/\s$/.test(before) ? ' ' : ''), a, after); linked = true; smile(); return a;
  }
  const first = () => { hit(act.t1, 640); ping(P?.tab, tabs[0], .7); lastTab = performance.now(); pressed = true; };
  const second = () => { hit(act.t1, 260); hit(act.t2, 260); ping(P?.tab, tabs[1], 1.1); lastTab = -1e9; return link(); };
  const next = () => { p = (p + 1) % PROMPTS.length; prompt(); };
  tabs.forEach((t, i) => t.addEventListener('click', () => { if (linked) next(); if (performance.now() - lastTab < 1400) second(); else first(); }));
  $('#another').addEventListener('click', next); prompt();
  addEventListener('keydown', (e) => { // never a trap: every Tab still moves focus, the second one simply lands on the new link
    if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey || linked || !seen(pad, 1)) return;
    const el = document.activeElement, loose = !el || el === document.body; if (!loose && !pad.contains(el) && !el.closest('.keys') && performance.now() - lastTab > 650) return;
    if (performance.now() - lastTab < 650) { e.preventDefault(); second().focus({ preventScroll: true }); return; }
    first(); if (loose) { e.preventDefault(); ask.focus({ preventScroll: true }); }
  });

  function paint() { if (!P) return; P.opt.act = [act.opt.v, act.opt.v]; P.tab.act = [act.t1.v, act.t2.v]; P.opt.dirty = P.tab.dirty = true; if (STILL) { P.opt.press(); P.tab.press(); } }
  let mx = 0, my = 0; addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  function look(n) { if (n < happy) return; for (const d of dougs) { const b = d.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue; const x = mx - (b.left + b.width / 2), f = x < -b.width * 1.2 ? 'left' : x > b.width * 1.2 ? 'right' : 'ahead'; if (d.dataset.f !== f) { d.dataset.f = f; d.src = `../_shared/doug/${f}.svg`; } } }
  return {
    tick(dt, n) {
      let live = false; for (const k in act) { const a = act[k]; if (a.to && n > a.off) a.to = 0; const f = (a.to - a.v) * 900 - a.s * 38; a.s += f * dt; a.v += a.s * dt; if (Math.abs(a.s) + Math.abs(a.to - a.v) > .004) live = true; else { a.v = a.to; a.s = 0; } }
      if (live) paint(); look(n); if (!pressed && P?.opt.shown && P.opt.p >= 1 && (invite -= dt) < 0) { invite = 2.8; ping(P.opt, opt, .5); }
    },
  };
}
